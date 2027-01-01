#!/usr/bin/env node
// B-882d (lane nl-mounts, 主开发 r7552) — AN ANTIGRAVITY CONVERSATION THAT STOPPED AFTER THE VENDOR's ERROR: the hub's half, in process.
// (The wrapper's half — the stand-in that prints NOT_FOUND, ends its turn in an ERROR and exits 3 — is test-agy-harness-wrappers ⑳.)
//  ① THE RECORD: a real boot-restore over scratch folders keeps `exited-after-error` with the vendor's words, the exit's code and
//     count 1; the wake road's reader (resume-line keptFacts) hands it on — RED: a copy that keeps nothing (the conversation is
//     «not known», as at the release)
//  ② THE COUNT across the live run: the session-list read made while the started conversation runs keeps the record (it is not
//     listed); its next exit after the same error counts 2 — RED: a copy that consumes it like any copy (the count back at 1: a
//     second start); a turn that ended WELL consumes it (the next such exit counts 1)
//  ③ A HUB START BETWEEN the two: a fresh boot-restore over the same folders reads count 1; the next exit counts 2
//  ④ THE WAKE ROAD's RULE (PURE src/delivery-wake.js): count 1 ⇒ ONE start (rule after-error-once); count 2 ⇒ none, said
//     «stopped again … resume it yourself»; a record that states no count is «not known», never guessed — RED: a rule that lets
//     count 2 through; THE GUARD: a spend probe that refuses ⇒ no start, its why; a restart's record and no record unchanged
//  ⑤ THE WORDS on three surfaces in en / zh / ja (the notice, the window's line, the wake row), the sender's why; the exit rule
//     unchanged for every harness (a Claude conversation's verdict; no widening)
//  THE FOLLOW (主开发 r7701): ① the MODULE's door the teardown calls — RED: no live binding · ⑥ the REAL teardown (session-stdout's onExit)
//     keeps the record — RED: no call · ⑦ the REAL start (src/server/delivery-wake.js) over the record: count 1 ⇒ the guard asked, ONE
//     reopen, the record MARKED; a hub that was down at its second end (no teardown) ⇒ «stopped again», nothing asked — REDS: the
//     pass-through cut (the record «not known»: the reported fault), no mark (it starts again) · ⑧ a restart's record never replaces it
//     (RED: the old rank); a DEAD run's own fact raises the count (RED: not carried) · ⑨ the restore lists it as it is; the stopped row's
//     sentence from its record; the chrome scene's premises, fast (the stand-in's notfound as a child; the notice through the manager)
//  r7934 (the small commit after the small follow): ⑦ the wiring's REAL seam (sessionStandsOver) over a remote conversation whose
//     session carries a host-labelled id, through the real start — RED: a seam that compares the ids exactly takes the mark back (a second
//     start); the take-back that could not be written says the row's present words · ⑨ «1 notice is waiting» · ⑩ the re-probe's read of a
//     dead run's facts has a BOUND (a FIFO nobody writes: that socket stays waiting, the pass ends — RED: no bound, the pass never ends); it
//     reads no meta on the loop for it (RED: the read back: two); the cause said once wherever the waiting words are drawn (RED: a planted
//     list that draws them alone); the boot's map of dead facts ends with its restore
//  ⑫ 主开发 r13621: A FORK WHOSE OWN ID NEVER CAME keeps a record of ITS OWN (its socket's), never its source's — read through the source's
//     key by every act: the row and the boot offer, the resume's account and folder, the wake held back and opened, the move, the source's
//     own next exit, the may-run mark and its refusal, the ended rows an agent reads, the next start; the fork's own exit counts its own —
//     REDS: the release's kept meta (no fork facts), the exit road's lookups by the id, the ended rows without the skip · r13680 (2b): a
//     TERMINAL Codex session under the fork word (no minter) keeps its end by the source's id (RED: the facts whoever mints) · r13676 (3): a
//     LANDED Codex fork and a landed Claude fork keep theirs by their own id and stand after the next start (RED: any fork fact as pending)
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { NONE_FAKE } from './lib/probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, counts } = checker();
const DIR = scratch('agy-exit-after-error');
fs.mkdirSync(DIR, { recursive: true });
const MUT = mutantCopies('agy-exit-after-error', REPO);
const BR_REL = 'src/server/boot-restore.js';
const BR_SRC = fs.readFileSync(path.join(REPO, BR_REL), 'utf8');
const D = require(path.join(REPO, 'src/delivery-wake.js'));
const RL = require(path.join(REPO, 'src/server/resume-line.js'));
const quietly = async (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return await fn(); } finally { console.log = l; console.warn = w; } };
let seq = 0;
const hub = (BRm, d) => {
  const META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), SOCK = path.join(d, 'sockets');
  for (const x of [META, BUF, SOCK]) fs.mkdirSync(x, { recursive: true });
  const activeSessions = new Map();
  const br = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { }, broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
  return { br, activeSessions, BRm };
};
const CID = 'a1b2c3d4-0000-4000-8000-0000000000b8';
const KEY = `antigravity:${CID}`;
const sessionOf = () => ({ backend: 'antigravity', backendSessionId: CID, mode: 'chat', cwd: '/w/proj', host: null, name: 'nf', sockName: `cw-${++seq}-1793600000000` });
const ERR = { error: 'NOT_FOUND (code 404): Requested entity was not found.', code: 3, at: 1 };
const exitOnce = (h, s, fact = ERR) => quietly(() => h.br.keepExitedAfterError(s.sockName, s, `sess-${seq}`, fact));   // THIS hub's instance (the teardown reaches it through the module's live one)
const countOf = async (h) => { const r = await h.br.keptRecordOf(KEY); return r && r.meta && r.meta.afterError ? r.meta.afterError.count : null; };

console.log('① the record');
{
  const BRm = require(path.join(REPO, BR_REL));
  const h = hub(BRm, path.join(DIR, 'one'));
  const kept = await exitOnce(h, sessionOf());
  const rec = await h.br.keptRecordOf(KEY);
  const viaModule = typeof BRm.keepExitedAfterError === 'function' && typeof BRm.keptMetaOfSession === 'function' && BRm.STOP_EXITED_AFTER_ERROR === 'exited-after-error';
  const F = RL.keptFacts(rec, null);
  ok(!!kept && !!rec && rec.meta.stopReason === 'exited-after-error' && rec.meta.afterError.count === 1 && /NOT_FOUND/.test(rec.meta.afterError.error) && rec.meta.afterError.code === '3'
    && F.kept === true && F.stopReason === 'exited-after-error' && F.afterError && F.afterError.count === 1 && viaModule, 'the module loads with its exports (the teardown\'s door, the one kept-meta builder); an exit after the vendor\'s error keeps a record of its own (its reason, the vendor\'s words, the exit\'s code, count 1); the wake road\'s reader hands it on', { meta: rec && rec.meta, F });
  const NOKEEP = MUT.load(BR_REL, anchored(BR_SRC, '  if (!fact && !prior) return null;   // the release\'s road: nothing to keep\n', '  return null;\n', 'the release: nothing kept'), 'nokeep');
  const hr = hub(NOKEEP, path.join(DIR, 'one-red'));
  await exitOnce(hr, sessionOf());
  const recR = await hr.br.keptRecordOf(KEY);
  const howR = D.endedHow(RL.keptFacts(recR, null).kept ? recR.meta : null);
  ok(!recR && howR.kind === 'unknown' && D.endedRule(howR).code === 'ended_unknown', 'RED (the release, a copy that keeps nothing): the conversation is «not known» to the wake road — the delivery waits', { howR });
  // r7701 (1)(b): THE MODULE's DOOR — the one session-stdout's teardown calls — reaches the instance create() made
  const doorOf = async (BRx, d) => { const hx = hub(BRx, d); const s0 = sessionOf(); const got = await quietly(() => BRx.keepExitedAfterError(s0.sockName, s0, `sess-${seq}`, ERR)); return { got: !!got, rec: await hx.br.keptRecordOf(KEY) }; };
  const viaDoor = await doorOf(BRm, path.join(DIR, 'one-door'));
  ok(viaDoor.got && !!viaDoor.rec && viaDoor.rec.meta.afterError.count === 1, 'THE MODULE\'s DOOR (the call the teardown makes) reaches the instance create() made: the record is kept', { got: viaDoor.got });
  const NOBIND = MUT.load(BR_REL, anchored(BR_SRC, '  liveKeepExitedAfterError = keepExitedAfterError;', '  void 0;', 'no live binding'), 'nobind');
  const viaRed = await doorOf(NOBIND, path.join(DIR, 'one-door-red'));
  ok(!viaRed.got && !viaRed.rec, 'RED (a copy without the instance\'s live binding): the module\'s door answers null and keeps nothing — the reported fault back', viaRed);
  // fresh read 4: the START MARK's module door (the one src/server/delivery-wake.js calls in production) reaches the instance too
  const markOf = async (BRx, d) => { const hx = hub(BRx, d); await quietly(() => hx.br.keepExitedAfterError(sessionOf().sockName, sessionOf(), `sess-${seq}`, ERR)); const okM = await quietly(() => BRx.markAfterErrorStart(KEY, true)); const r = await hx.br.keptRecordOf(KEY); return { okM: okM === true, marked: !!(r && r.meta.afterError && r.meta.afterError.startedAt) }; };
  const mk = await markOf(BRm, path.join(DIR, 'one-mark'));
  ok(mk.okM && mk.marked, 'THE START MARK\'s MODULE DOOR (the server\'s own road) marks THIS instance\'s record, on disk', mk);
  const NOBINDM = MUT.load(BR_REL, anchored(BR_SRC, '  liveMarkAfterErrorStart = markAfterErrorStart;', '  void 0;', 'no live mark binding'), 'nobindm');
  const mkr = await markOf(NOBINDM, path.join(DIR, 'one-mark-red'));
  ok(!mkr.okM && !mkr.marked, 'RED (a copy without the mark\'s live binding): the door answers false — every one start would end «unmarked», nothing would ever start', mkr);
}

console.log('② the count across the live run');
{
  const runOf = async (BRm, d) => {
    const h = hub(BRm, d);
    await exitOnce(h, sessionOf());
    const live = sessionOf(); h.activeSessions.set('live-1', live);          // the delivery started it: a live session addresses it
    await quietly(() => h.br.stoppedSessions());                              // a session-list read while it runs
    const listed = (await quietly(() => h.br.stoppedSessions())).some((r) => r.backendSessionId === CID);
    h.activeSessions.delete('live-1');
    await exitOnce(h, live);                                                  // it ended the same way again — no turn ended well
    return { h, second: await countOf(h), listed };
  };
  const g = await runOf(require(path.join(REPO, BR_REL)), path.join(DIR, 'two'));
  const ruled = D.endedRule(D.endedHow((await g.h.br.keptRecordOf(KEY)).meta));
  ok(g.second === 2 && g.listed === false && !ruled.ok && ruled.code === 'stopped_again', `the session-list read made while the started conversation ran KEPT its record (not listed); its next exit after the same error counts ${g.second} — and no delivery starts it again`, { second: g.second, listed: g.listed, ruled });
  const LISTED = MUT.load(BR_REL, anchored(BR_SRC, "    if (live.has(k) && e.meta && e.meta.stopReason === STOP_EXITED_AFTER_ERROR) continue;", '', 'consumed like any copy'), 'consumed');
  const r = await runOf(LISTED, path.join(DIR, 'two-red'));
  ok(r.second === 1, `RED (a copy that consumes it while live like any copy): the count is back at ${r.second} — a second start would go`, { second: r.second });
  // a turn of it that ended WELL consumes the record (B-a5a4's road): the next such exit counts 1 again
  const h = hub(require(path.join(REPO, BR_REL)), path.join(DIR, 'two-well'));
  await exitOnce(h, sessionOf());
  const live = sessionOf(); h.activeSessions.set('live-2', live);
  const gone = await quietly(() => h.br.consumeKeptOf(live, { type: 'acp', kind: 'prompt_end', stopReason: 'end_turn' }));
  h.activeSessions.delete('live-2');
  await exitOnce(h, live);
  ok(!!gone && (await countOf(h)) === 1, 'a turn that ended WELL consumes the record; a later exit after the vendor\'s error counts 1 again (one start again)', { gone: !!gone });

  // the reader's MUST 2: a run STARTED from the record that ends again with NO fact and no turn ended well (agy exited 3 before
  // any turn: the vendor's NOT_FOUND was the conversation itself) — it counts again: no second start. RED: a copy that counts only a fact
  const againOf = async (BRm, d) => {
    const h = hub(BRm, d);
    await exitOnce(h, sessionOf());
    const live = sessionOf(); h.activeSessions.set('live-3', live); await quietly(() => h.br.stoppedSessions()); h.activeSessions.delete('live-3');
    await exitOnce(h, live, null);                                            // its teardown: no `endedAfterError` in its wrapper's meta
    const r = await h.br.keptRecordOf(KEY);
    return { count: r && r.meta.afterError ? r.meta.afterError.count : null, again: r && r.meta.afterError ? r.meta.afterError.again : null, rule: D.endedRule(D.endedHow(r && r.meta)) };
  };
  const a2 = await againOf(require(path.join(REPO, BR_REL)), path.join(DIR, 'two-again'));
  ok(a2.count === 2 && a2.again === 'no-turn' && !a2.rule.ok && a2.rule.code === 'stopped_again', `a run started from the record that ends again with NO fact and no turn ended well counts ${a2.count} — no second start (the earlier words stand)`, a2);
  const FACTONLY = MUT.load(BR_REL, anchored(BR_SRC, '  if (!fact && !prior) return null;   // the release\'s road: nothing to keep\n', '  if (!fact) return null;\n', 'only a fact counts'), 'factonly');
  const a2r = await againOf(FACTONLY, path.join(DIR, 'two-again-red'));
  ok(a2r.count === 1 && a2r.rule.ok === true, 'RED (a copy that counts only an exit carrying the fact): the run that ended again before any turn leaves count 1 — a delivery would start it again, without end', a2r);
  // an earlier record whose count is NOT STATED: the next one states none — «not known», never a first time
  {
    const h = hub(require(path.join(REPO, BR_REL)), path.join(DIR, 'two-nocount'));
    const s0 = sessionOf();
    fs.writeFileSync(path.join(DIR, 'two-nocount', 'meta', s0.sockName + '.json.stopped'), JSON.stringify({ ...require(path.join(REPO, BR_REL)).keptMetaOfSession(s0, 'sess-x'), status: 'stopped', stoppedAt: 2, stopReason: 'exited-after-error', afterError: { error: 'x' } }));
    await exitOnce(h, sessionOf());
    const r = await h.br.keptRecordOf(KEY), how = D.endedHow(r && r.meta);
    ok(!!r && r.meta.afterError.count === null && how.kind === 'unknown' && D.endedRule(how).code === 'ended_unknown', 'an earlier record that states no count: the next states none — the wake road reads «not known», never «the first time»', { count: r && r.meta.afterError.count, how });
  }
  // an END ON PURPOSE before it outranks: the exit after the vendor's error keeps nothing new, said; the wake road reads the end
  {
    const h = hub(require(path.join(REPO, BR_REL)), path.join(DIR, 'two-ended'));
    const s0 = sessionOf();
    await quietly(() => h.br.keepEnded(s0.sockName, require(path.join(REPO, BR_REL)).keptMetaOfSession(s0, 'sess-e'), { kind: 'person', actorId: null, name: null }, null));
    const got = await exitOnce(h, sessionOf());
    const r = await h.br.keptRecordOf(KEY);
    ok(got === null && !!r && r.meta.stopReason === 'ended' && D.endedHow(r.meta).kind === 'person', 'an end on purpose kept before outranks it: nothing new is kept (said), the wake road reads the person\'s end', { got, reason: r && r.meta.stopReason });
  }
}

console.log('③ a hub start between the two');
{
  const d = path.join(DIR, 'three');
  const h1 = hub(require(path.join(REPO, BR_REL)), d);
  await exitOnce(h1, sessionOf());
  const FRESH = MUT.load(BR_REL, BR_SRC, 'fresh', { same: true });                            // a NEW hub process's boot-restore, over the same folders
  const h2 = hub(FRESH, d);
  const read = await countOf(h2);
  await exitOnce(h2, sessionOf());
  ok(read === 1 && (await countOf(h2)) === 2, `a hub start between the two keeps the count — the fresh hub reads ${read}, the next exit after the same error counts 2`, { read });
}

console.log('④ the wake road\'s rule');
{
  const rec = (count) => ({ stopReason: 'exited-after-error', stoppedAt: 5, afterError: { error: ERR.error, code: '3', count } });
  const h1 = D.endedHow(rec(1)), h2 = D.endedHow(rec(2)), hn = D.endedHow({ stopReason: 'exited-after-error', stoppedAt: 5, afterError: { error: ERR.error } });
  const r1 = D.endedRule(h1), r2 = D.endedRule(h2), rn = D.endedRule(hn);
  ok(h1.kind === 'after_error' && r1.ok && r1.rule === 'after-error-once' && !r2.ok && r2.code === 'stopped_again' && /stopped again before any turn of it ended well/.test(r2.why) && !/NOT_FOUND/.test(r2.why) && /resume it yourself/.test(r2.why)
    && hn.kind === 'unknown' && rn.code === 'ended_unknown',
    `count 1 ⇒ ONE start (${r1.rule}); count 2 ⇒ none, the sender reads «${r2.why}» — the code's sentence, never the vendor's words (r7701 (4): words toward an agent); a record with no count is «not known», never guessed`, { r1, r2, rn });
  const hm = D.endedHow({ ...rec(1), afterError: { ...rec(1).afterError, startedAt: 7 } }), rm = D.endedRule(hm);
  ok(hm.started === true && !rm.ok && rm.code === 'after_error_started' && /started once/.test(rm.why) && !/stopped again/.test(rm.why), 'r7701 (2): count 1 but MARKED started (the one start was made from it) ⇒ none — its own words («started once»: how that run ended is not known), never «stopped again»', { hm, rm });
  const DW_REL = 'src/delivery-wake.js', DW_SRC = fs.readFileSync(path.join(REPO, DW_REL), 'utf8');
  const LOOSE = MUT.load(DW_REL, anchored(DW_SRC, '    if (h.count === 1 && !h.started) return', '    if (h.count >= 1) return', 'every count starts it'), 'loose');
  ok(LOOSE.endedRule(LOOSE.endedHow(rec(2))).ok === true && LOOSE.endedRule(LOOSE.endedHow({ ...rec(1), afterError: { ...rec(1).afterError, startedAt: 7 } })).ok === true, 'RED (a rule that lets every count through and reads no mark, a copy): the second exit after the vendor\'s error is started again — a restart repeated on a vendor refusal');
  const g = D.gate({ verdict: { ok: true }, ended: r1, identity: { key: 'acct-1' }, limit: { usable: true }, probe: { ok: false, reason: 'the spend ceiling refused this turn' } });
  const go = D.gate({ verdict: { ok: true }, ended: r1, identity: { key: 'acct-1' }, limit: { usable: true }, probe: { ok: true } });
  ok(!g.go && g.code === 'spend' && /spend ceiling/.test(g.why) && go.go === true && go.rule === 'after-error-once', 'THE GUARD: the one start passes every gate a wake passes — a spend probe that refuses ⇒ no start, its why said; all gates pass ⇒ it goes (its rule named)', { g, go });
  ok(D.endedHow({ stopReason: 'dead-socket-at-boot', stoppedAt: 5 }).kind === 'restart' && D.endedHow(null).kind === 'unknown' && D.endedRule(D.endedHow(null)).code === 'ended_unknown',
    'a restart\'s record and no record read as at the release');
  const line = D.resumedLine(['a job'], 1000, { afterError: true });
  ok(!!line && line.afterError === true && /after the vendor's error/.test(line.key) && /only your Resume starts it/.test(line.key), 'the window\'s line of the one start says it, and what happens if it stops the same way again', line);
}

console.log('⑤ the words, three surfaces, three languages; the exit rule unchanged');
{
  const KEYS = ["Antigravity stopped after the vendor's error: «{error}». Resume it to continue.",
    "Started {when} after the vendor's error to deliver: {what} — once; if it stops the same way again, only your Resume starts it",
    "it stopped again before any turn of it ended well, after the vendor's error had stopped it — resume it yourself",
    "Stopped after the vendor's error: «{error}». A message waiting for it may start it once.",
    "Stopped again after the vendor's error before any turn of it ended well — only your Resume starts it.",
    "Stopped after the vendor's error: «{error}». Resume it to continue.",
    "May have started once after the vendor's error; how that run ended is not known — only your Resume starts it.",
    "it may have been started once after the vendor's error — nothing waiting starts it again; resume it yourself if it is not running",
    "{n} notices are waiting — they go when you resume it", "1 notice is waiting: it goes when you resume it",
    "1 notice is waiting for it", "1 notice is waiting — not resumed: its account is at its limit until {when}", "1 notice is waiting — not resumed: {why}",
    "1 notice is waiting — it goes by itself once VibeSpace has re-adopted the conversations left running on its paired machines",
    "1 notice is waiting — not woken yet: VibeSpace could not judge its spending limits just now; it asks again once that clears"];
  const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const NW = src('src/lib/notice-words.js'), CI = src('src/lib/chat-input.js') + src('src/lib/resumed-line.js'), WG = src('src/lib/wake-grant-rows.js'), CR = src('src/lib/chat-renderers.js'), AM = src('src/acp-message-manager.js');
  const SWsrc = src('src/lib/stopped-why.js');
  const used = (k) => [NW, CI, WG, SWsrc].some((s) => s.includes(k.replace(/'/g, "\\'")));
  ok(KEYS.every((k) => zh[k] && ja[k] && used(k)) && zh[KEYS[0]].includes('{error}') && ja[KEYS[0]].includes('{error}'), 'the sentences (the notice, the window\'s line, the wake row, the stopped row\'s three — r7701 (3)) stand in en, zh and ja, each used by its page door', KEYS.map((k) => [!!zh[k], !!ja[k], used(k)]));
  const tFill = (dict) => (k, p) => String(dict ? dict[k] || k : k).replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : `{${x}}`));
  const NWm = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const en = NWm.afterErrorWords({ error: ERR.error }, tFill(null)), zw = NWm.afterErrorWords({ error: ERR.error }, tFill(zh));
  ok(/NOT_FOUND \(code 404\)/.test(en) && !/start it once/.test(en) && /Resume it to continue\.$/.test(en) && /NOT_FOUND/.test(zw) && zw !== en, `r7701 (3): the conversation's own notice promises no start (the wrapper cannot know the count — the row says what happens next): «${en}» / «${zw}»`);
  ok(CR.includes("msg.noticeKind === 'agent-exited-after-error' && msg.content?.[0]?.afterError") && CR.includes('escHtml(afterErrorWords(msg.content[0].afterError, t))') && AM.includes("rec.noticeKind === 'agent-exited-after-error' && rec.afterError"),
    'the page draws that notice from the wrapper\'s facts (escaped: the vendor\'s words are another party\'s text)');
  const EF = require(path.join(REPO, 'src/exit-facts.js'));
  const claude = EF.unexpectedExitVerdict({ mode: 'chat', backend: 'claude', midTurn: true, facts: { code: 3 }, conversationId: 'c-1' });
  const agy = EF.unexpectedExitVerdict({ mode: 'chat', backend: 'antigravity', midTurn: false, facts: { code: 3 }, conversationId: CID });
  ok(claude.action === 'respawn' && !agy.unexpected && agy.why === 'backend:antigravity', 'THE EXIT RULE UNCHANGED for every harness: a Claude conversation that dies mid-turn is started again as before; an Antigravity exit starts nothing by itself', { claude, agy });
}

console.log('⑥ THE ROAD, END TO END (主开发 r7701 (1)): the REAL teardown keeps the record');
const SS_REL = 'src/server/session-stdout.js', SS_SRC = fs.readFileSync(path.join(REPO, SS_REL), 'utf8');
const engineOf = (SSm, root, active) => SSm.create({ rootDir: root, BUFFERS_DIR: path.join(root, 'buffers'), META_DIR: path.join(root, 'meta'),
  DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: active, engine: {}, checkClaudeGoalStatus: () => { },
  broadcastToSession: () => { }, broadcastActiveSessions: () => { }, noteModelSeen: () => { }, noteHarnessModels: () => { }, recordUsageAttribution: () => { },
  daemonPtyShim: (x) => x, agentEnv: () => process.env, sbSeenFirst: () => { }, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null,
  getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null });
const factWait = async (fn, ms) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v || Date.now() - t0 > ms) return v; await new Promise((r) => setTimeout(r, 20)); } };
{
  const teardownOf = async (SSm, d, ms) => {
    const h = hub(require(path.join(REPO, BR_REL)), d);   // the instance the module's door reaches (the last one create() made)
    const active = new Map(), eng = engineOf(SSm, d, active);
    const id = `sess-td-${++seq}`, wfile = path.join(d, 'buffers', id + '.json');
    fs.writeFileSync(wfile, JSON.stringify({ pid: process.pid, childExitCode: 3, endedAfterError: { ...ERR } }));   // a pid whose command line names no wrapper file: «not the wrapper» (never a foreign process's)   // the wrapper's own fact (data/bin/agy-wrapper.js)
    let exitCb = null;
    const duck = { pid: noProcessPid(1), onData() { }, onExit(cb) { exitCb = cb; }, write() { }, resize() { }, kill() { } };
    const session = { ...sessionOf(), clients: new Map(), buffer: '', socketPath: null };
    active.set(id, session);
    await quietly(async () => { eng.setupSessionPty(session, id, duck, { cleanupOnExit: true }); exitCb({ exitCode: 3 }); });
    const gone = await factWait(() => !fs.existsSync(wfile), 3000);   // the teardown ran (its wrapper files removed)
    const rec = await quietly(() => factWait(() => h.br.keptRecordOf(KEY), ms));   // the record lands through the store writer, off that turn
    return { gone: !!gone, rec: rec ? { reason: rec.meta.stopReason, count: rec.meta.afterError && rec.meta.afterError.count } : null };
  };
  const real = await teardownOf(require(path.join(REPO, SS_REL)), path.join(DIR, 'six'), 3000);
  ok(real.gone && !!real.rec && real.rec.reason === 'exited-after-error' && real.rec.count === 1, 'the REAL teardown (session-stdout\'s onExit) of a conversation whose wrapper says «ended after the vendor\'s error» keeps its record, count 1 — through the module\'s door, to this hub\'s instance', real);
  const NOCALL = MUT.load(SS_REL, anchored(SS_SRC, "require('./boot-restore.js').keepExitedAfterError(session.sockName, session, id, afterError, byItself)", 'Promise.resolve(null)', 'the teardown keeps nothing'), 'nocall');
  const red = await teardownOf(NOCALL, path.join(DIR, 'six-red'), 800);
  ok(red.gone && !red.rec, 'RED (a session-stdout copy without the call): the teardown ran and no record is kept — the reported fault back', red);
}

console.log('⑦ the REAL start (src/server/delivery-wake.js) over the kept record — and a hub that was down at its second end');
const DWS_REL = 'src/server/delivery-wake.js', DWS_SRC = fs.readFileSync(path.join(REPO, DWS_REL), 'utf8');
const wakeOf = (DWm, h, { noSeam = false, answer = null, stands = null, standsFn = null, failBack = false } = {}) => {
  const R = { probes: 0, reopens: 0, lines: [], marks: [], logs: [] };
  const orch = DWm.create({
    resumeLine: { submit: ({ payload }) => ({ ok: true, result: Promise.resolve().then(() => payload.run()) }) },
    getStashHandover: () => ({ heldWhyOfWake: () => null, claimForWake: () => ({ ok: true, claim: 'c-1' }), releaseWake: () => { }, handOverWake: async () => ({ ok: true, delivered: 1 }) }),
    seams: {
      keyOf: () => ({ sessionKey: KEY }), isArchived: () => false,
      factsOf: async (key) => ({ ...RL.keptFacts(await h.br.keptRecordOf(key), null), goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w/proj' }),   // piece 4's REAL reader over the REAL record
      rowOf: () => ({ headless: true, resumeContinues: 'goal' }),
      reopen: async () => { R.reopens++; const r = await h.br.keptRecordOf(KEY); R.markedAtReopen = !!(r && r.meta.afterError && r.meta.afterError.startedAt); return answer || { ok: true, sessionId: 'w-1' }; },
      ...(standsFn ? { sessionStands: standsFn } : stands === null ? {} : { sessionStands: () => stands }),   // standsFn: the wiring's REAL seam (r7934 (3))
      inboxOf: () => ({ open: true }),
      noteResumed: (sid, line) => { R.lines.push(line); },
      ...(noSeam ? {} : { markAfterErrorStart: (k, on) => { R.marks.push(on); return on === false && failBack ? false : h.br.markAfterErrorStart(k, on); } }),   // failBack: a take-back that is not written   // the wiring's seam over THIS instance — none: the module's own door (production)
    },
    spendGuard: { authorize: () => { R.probes++; return { ok: true }; } },
    identityOf: () => ({ key: 'slot-1', name: 'Personal' }),
    quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1',
    sleep: () => Promise.resolve(), log: (m) => { R.logs.push(String(m)); },
  });
  const wake = () => quietly(() => orch.onEndedWake(CID, { metas: [{ kind: 'peer' }], producers: ['groups'], fromName: 'lane-a', spendReason: 'peer-wake' }));
  return { R, wake };
};
{
  const scene = async (DWm, d, BRfresh = null, opts = {}) => {
    const h1 = hub(require(path.join(REPO, BR_REL)), d);
    await exitOnce(h1, sessionOf());
    const w1 = wakeOf(DWm, h1, opts);
    const first = await w1.wake();
    const rec1 = await h1.br.keptRecordOf(KEY);
    // the started run ENDS while the hub is DOWN: no teardown runs — a NEW hub process over the same folders reads what is on disk
    const h2 = hub(BRfresh || MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), d);
    const w2 = wakeOf(DWm, h2, opts);
    const second = await w2.wake();
    return { first: { outcome: first && first.outcome, rule: first && first.rule, probes: w1.R.probes, reopens: w1.R.reopens, marks: w1.R.marks, line: w1.R.lines[0] || null, marked: !!(rec1 && rec1.meta.afterError && rec1.meta.afterError.startedAt) },
      second: { outcome: second && second.outcome, code: second && second.code, probes: w2.R.probes, reopens: w2.R.reopens }, markedAtReopen: w1.R.markedAtReopen === true };
  };
  const g = await scene(require(path.join(REPO, DWS_REL)), path.join(DIR, 'seven'));
  ok(g.first.outcome === 'delivered' && g.first.rule === 'after-error-once' && g.first.probes === 1 && g.first.reopens === 1 && g.first.marked && g.markedAtReopen && g.first.marks.join() === 'true' && !!g.first.line && g.first.line.afterError === true,
    'count 1: the REAL start asks the guard once, MARKS the record (on disk) before it, reopens ONCE and hands the words over — the window\'s line «Started … after the vendor\'s error … once»', g.first);
  ok(g.second.outcome === 'refused' && g.second.code === 'after_error_started' && g.second.probes === 0 && g.second.reopens === 0,
    'AT MOST ONCE ACROSS A HUB THAT WAS DOWN (r7701 (2)): the started run ended while the hub was down (no teardown, no count raised) — the new hub reads the MARK: «started once», no guard asked, nothing reopened', g.second);
  const gp = await scene(require(path.join(REPO, DWS_REL)), path.join(DIR, 'seven-prod'), null, { noSeam: true });
  ok(gp.first.outcome === 'delivered' && gp.first.marked && gp.markedAtReopen && gp.second.code === 'after_error_started' && gp.second.reopens === 0, 'the same through the PRODUCTION road (no seam: the server calls boot-restore\'s module door) — marked on disk before the reopen; the next hub refuses', { first: gp.first, second: gp.second });
  const NOPASS = MUT.load(DWS_REL, anchored(DWS_SRC, ', afterError: facts.afterError || null, deadFacts:', ', deadFacts:', 'the pass-through cut'), 'nopass');
  const p = await scene(NOPASS, path.join(DIR, 'seven-red-pass'));
  ok(p.first.outcome === 'refused' && p.first.reopens === 0 && p.first.probes === 0, 'RED (a server copy without the record\'s afterError passed on): the count-1 record reads «not known» and nothing starts it — the reported fault back', p.first);
  const NOMARK = MUT.load(DWS_REL, anchored(DWS_SRC, "    const once = g.rule === 'after-error-once';", '    const once = false;', 'no start mark'), 'nomark');
  const m = await scene(NOMARK, path.join(DIR, 'seven-red-mark'));
  ok(m.first.outcome === 'delivered' && m.second.outcome === 'delivered' && m.second.reopens === 1, 'RED (a server copy that marks nothing): after the hub that was down, the SAME record starts it again — a second billed start', { first: m.first.outcome, second: m.second });
  // r7847 (a): THE MARK IS TAKEN BACK ONLY WHEN NOTHING STARTED — a reopen that failed AFTER its create answered («created» seen), or with a
  // session standing for the conversation, keeps it; a failure with neither takes it back (the one start not spent)
  const backOf = async (DWm, tag, answer, stands, standsFn = null) => {
    const d = path.join(DIR, tag); const h1 = hub(require(path.join(REPO, BR_REL)), d);
    await exitOnce(h1, sessionOf());
    const w1 = wakeOf(DWm, h1, { answer, stands, standsFn }), first = await w1.wake();
    const rec = await h1.br.keptRecordOf(KEY);
    const h2 = hub(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), d);   // the hub that was down when that run ended
    const w2 = wakeOf(DWm, h2), second = await w2.wake();
    return { first: first && first.outcome, marked: !!(rec && rec.meta.afterError && rec.meta.afterError.startedAt), second: second && (second.code || second.outcome), reopens2: w2.R.reopens };
  };
  const CREATED = { ok: false, why: 'the conversation did not start: a throw after the spawn', created: true };   // the create answered before the throw (inbox-reopen's catch says so)
  const kc = await backOf(require(path.join(REPO, DWS_REL)), 'seven-back-created', CREATED, false);
  const ks = await backOf(require(path.join(REPO, DWS_REL)), 'seven-back-stands', { ok: false, why: 'no' }, true);
  const kn = await backOf(require(path.join(REPO, DWS_REL)), 'seven-back-none', { ok: false, why: 'no' }, false);
  ok(kc.marked && kc.second === 'after_error_started' && kc.reopens2 === 0 && ks.marked && ks.second === 'after_error_started' && !kn.marked && kn.second === 'delivered' && kn.reopens2 === 1,
    'r7847 (a): the mark is taken back ONLY when nothing started — a failure after «created», or with a session standing, keeps it (the next hub starts nothing); a failure with neither takes it back (the one start not spent)', { kc, ks, kn });
  const ANYBACK = MUT.load(DWS_REL, anchored(DWS_SRC, '    const nothingStarted = (r) => standsWhy(r) === null;', '    const nothingStarted = () => true;', 'take back on any failure'), 'anyback');
  const kr = await backOf(ANYBACK, 'seven-back-red', CREATED, false);
  ok(!kr.marked && kr.second === 'delivered' && kr.reopens2 === 1, 'RED (a copy that takes the mark back on any failure): a run whose create answered has no mark — the hub that was down starts it a second time', kr);
  // r7934 (3): THE WIRING's REAL SEAM — src/server/mounts-plugins-wiring.js's sessionStands IS src/server/delivery-wake.js sessionStandsOver over
  // its live sessions — over a REMOTE conversation whose live session carries a host-labelled id, through the REAL start: a failed reopen
  // while it stands keeps the mark (the next hub starts nothing); none standing takes it back — RED: a seam that compares the ids exactly
  // reads «none stands», the mark is taken back: a second start by itself
  const WIRE = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const DWreal = require(path.join(REPO, DWS_REL));
  const LABELLED = `h200:${CID}`;
  const remoteOf = (id) => new Map([['s-remote', { backend: 'antigravity', backendSessionId: id, host: 'h200', mode: 'chat', socketPath: '/nope' }]]);
  const seamOf = (DWx, m) => DWx.sessionStandsOver({ activeSessions: m });
  const sa = { plain: seamOf(DWreal, remoteOf(CID))(KEY), keyLabelled: seamOf(DWreal, remoteOf(CID))(`antigravity:${LABELLED}`), idLabelled: seamOf(DWreal, remoteOf(LABELLED))(KEY),
    none: seamOf(DWreal, new Map())(KEY), otherHarness: seamOf(DWreal, new Map([['s-c', { backend: 'claude', claudeSessionId: CID }]]))(KEY), unreadKey: seamOf(DWreal, new Map())('nokey') };
  ok(WIRE.split('sessionStands:').length === 2 && WIRE.includes("  sessionStands: require('./delivery-wake.js').sessionStandsOver({ activeSessions }),") && sa.plain && sa.keyLabelled && sa.idLabelled && !sa.none && !sa.otherHarness && sa.unreadKey,
    'r7934 (3): the wiring\'s sessionStands IS the one body (sessionStandsOver over its live sessions) — a remote conversation\'s session stands under its plain key, a host-labelled key, and a host-labelled id of its own; none stands with no session or another harness\'s; a key it cannot read keeps the mark', sa);
  const kl = await backOf(DWreal, 'seven-back-seam', { ok: false, why: 'no' }, null, seamOf(DWreal, remoteOf(LABELLED)));
  const k0 = await backOf(DWreal, 'seven-back-seam-none', { ok: false, why: 'no' }, null, seamOf(DWreal, new Map()));
  ok(kl.marked && kl.second === 'after_error_started' && kl.reopens2 === 0 && !k0.marked && k0.second === 'delivered',
    'through the REAL start with the REAL seam: a failed reopen while the remote conversation\'s session stands (its id host-labelled) keeps the mark — the next hub starts nothing; with none standing the mark is taken back', { kl, k0 });
  const EXACT = MUT.load(DWS_REL, anchored(anchored(DWS_SRC, '    const b = k.slice(0, i), id = bare(k.slice(i + 1));', '    const b = k.slice(0, i), id = k.slice(i + 1);', 'the id read whole'), '      if (a && bare(a) === id) return true;', '      if (a === id) return true;', 'the ids compared exactly'), 'exactseam');
  const kx = await backOf(DWreal, 'seven-back-seam-red', { ok: false, why: 'no' }, null, seamOf(EXACT, remoteOf(LABELLED)));
  ok(!kx.marked && kx.second === 'delivered' && kx.reopens2 === 1, 'RED (a seam that compares the ids exactly — the small follow\'s): the host-labelled session reads «none stands», the mark is taken back and the hub that was down starts it a SECOND time by itself', kx);
  // r7934 (6): a take-back that could not be written says the row's PRESENT words (that record reads unmarked on this hub, marked after a restart)
  const dl = path.join(DIR, 'seven-back-log'), hl = hub(require(path.join(REPO, BR_REL)), dl);
  await exitOnce(hl, sessionOf());
  const wl = wakeOf(DWreal, hl, { answer: { ok: false, why: 'no' }, standsFn: seamOf(DWreal, new Map()), failBack: true });
  await wl.wake();
  const tl = wl.R.logs.find((l) => l.includes('start mark was not written back')) || null;
  const SWsrc7 = fs.readFileSync(path.join(REPO, 'src/lib/stopped-why.js'), 'utf8');
  ok(!!tl && tl.includes('«May have started once after the vendor\'s error»') && !tl.includes('«started once»') && SWsrc7.includes("May have started once after the vendor\\'s error; how that run ended is not known"),
    'r7934 (6): the take-back that was not written back says what the row says after a restart — «May have started once after the vendor\'s error» (the row\'s own sentence), never the old «started once»', { tl });
  // the follow's own MUST: «NOT KNOWN» REACHES THE WAKE ROAD — a dead run's record whose facts could not be read, through piece 4's REAL
  // reader (keptFacts) and the REAL start: refused «not known», nothing reopened — RED: the start's meta without the field (a restart's rule)
  const unreadOf = async (DWm, tag) => {
    const d = path.join(DIR, tag); const h0 = hub(require(path.join(REPO, BR_REL)), d); void h0;
    const s0 = sessionOf();
    fs.writeFileSync(path.join(d, 'meta', s0.sockName + '.json.stopped'), JSON.stringify({ ...require(path.join(REPO, BR_REL)).keptMetaOfSession(s0, 'sess-u'), status: 'stopped', stoppedAt: Date.now(), stopReason: 'dead-socket-at-boot', deadFacts: 'unread' }));
    const h = hub(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), d);
    const w = wakeOf(DWm, h), r = await w.wake();
    return { outcome: r && r.outcome, code: r && r.code, reopens: w.R.reopens, probes: w.R.probes };
  };
  const un = await unreadOf(require(path.join(REPO, DWS_REL)), 'seven-unread');
  const NODEAD = MUT.load(DWS_REL, anchored(DWS_SRC, ', deadFacts: facts.deadFacts || null } : null;', ' } : null;', 'the start\'s meta without the field'), 'nodead');
  const unR = await unreadOf(NODEAD, 'seven-unread-red');
  ok(un.outcome === 'refused' && un.code === 'ended_unknown' && un.reopens === 0 && un.probes === 0 && unR.reopens === 1,
    'a dead run whose own facts could not be read reaches the wake road «not known» (piece 4\'s real reader, the real start): refused, nothing asked, nothing reopened — RED (the field not passed on): the restart\'s rule reopens it', { un, unR });
  // a record that already counts 2 (or is marked): nothing is asked, nothing starts
  const h = hub(require(path.join(REPO, BR_REL)), path.join(DIR, 'seven-two'));
  await exitOnce(h, sessionOf()); const live = sessionOf(); h.activeSessions.set('l-7', live); await quietly(() => h.br.stoppedSessions()); h.activeSessions.delete('l-7'); await exitOnce(h, live);
  const w = wakeOf(require(path.join(REPO, DWS_REL)), h), r2 = await w.wake();
  ok(r2 && r2.outcome === 'refused' && r2.code === 'stopped_again' && w.R.probes === 0 && w.R.reopens === 0 && w.R.marks.length === 0, 'count 2: refused «stopped again» — no guard asked, no mark, nothing reopened', { r2, R: w.R });
}

console.log('⑧ a restart\'s record never replaces it; a DEAD run\'s own fact raises the count');
{
  const restartOver = async (BRm, d) => {
    const h1 = hub(require(path.join(REPO, BR_REL)), d);
    await exitOnce(h1, sessionOf());
    const s2 = sessionOf();   // a later boot's retire of a run of it that died while the hub was down, its wrapper saying nothing of the vendor
    fs.writeFileSync(path.join(d, 'meta', s2.sockName + '.json.stopped'), JSON.stringify({ ...require(path.join(REPO, BR_REL)).keptMetaOfSession(s2, 'sess-r'), status: 'stopped', stoppedAt: Date.now() + 60000, stopReason: 'dead-socket-at-boot' }));
    const h2 = hub(BRm, d);
    const r = await quietly(() => h2.br.keptRecordOf(KEY));
    return { reason: r && r.meta.stopReason, rule: D.endedRule(D.endedHow(r && r.meta)) };
  };
  const a = await restartOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), path.join(DIR, 'eight'));
  ok(a.reason === 'exited-after-error' && a.rule.ok === true && a.rule.rule === 'after-error-once', 'a NEWER restart\'s record of the same conversation never replaces the record of the vendor\'s error: it stands (its count, its mark)', a);
  const OLDRANK = MUT.load(BR_REL, anchored(BR_SRC, " : m && m.stopReason === STOP_EXITED_AFTER_ERROR ? 1 : 0);", ' : 0);', 'the old rank'), 'oldrank');
  const ar = await restartOver(OLDRANK, path.join(DIR, 'eight-red'));
  ok(ar.reason === 'dead-socket-at-boot', 'RED (the old rank, a copy): the restart\'s record replaces it — the wake road reads «restart» and would start it again', ar);
  const deadOver = async (BRm, d) => {
    const h1 = hub(require(path.join(REPO, BR_REL)), d);
    await exitOnce(h1, sessionOf());
    const s2 = sessionOf();   // the boot's retire of a dead run whose OWN wrapper said «ended after the vendor's error» (its first such record: count 1, dead)
    const dead = require(path.join(REPO, BR_REL)).exitedAfterErrorRecordOf(require(path.join(REPO, BR_REL)).keptMetaOfSession(s2, 'sess-d'), ERR, 1, Date.now() + 60000);
    dead.afterError.dead = true;
    fs.writeFileSync(path.join(d, 'meta', s2.sockName + '.json.stopped'), JSON.stringify(dead));
    const h2 = hub(BRm, d);
    const r = await quietly(() => h2.br.keptRecordOf(KEY));
    return { count: r && r.meta.afterError && r.meta.afterError.count, rule: D.endedRule(D.endedHow(r && r.meta)).code || 'go' };
  };
  const c = await deadOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), path.join(DIR, 'eight-dead'));
  ok(c.count === 2 && c.rule === 'stopped_again', 'a DEAD run whose own wrapper said the same end, met by the earlier record: the count CARRIED and RAISED (2) — «stopped again»', c);
  const NOCARRY = MUT.load(BR_REL, anchored(BR_SRC, 'otherMeta.stopReason === STOP_EXITED_AFTER_ERROR) carried = afterErrorCarried(winner.meta, otherMeta);', 'otherMeta.stopReason === STOP_EXITED_AFTER_ERROR) carried = null;', 'not carried'), 'nocarry');
  const cr = await deadOver(NOCARRY, path.join(DIR, 'eight-dead-red'));
  ok(cr.count === 1 && cr.rule === 'go', 'RED (a copy that carries no count): the dead run\'s record reads count 1 — a delivery would start it again', cr);
  // fresh read 3: THE BOOT's OWN ROAD — a dead socket (fake fuser / pgrep: dead) of a run whose wrapper file says «endedAfterError», retired by
  // the REAL restoreSessions over the earlier record: the kept record is one of THAT end, the count carried and raised; RED: the read cut
  const bootOver = async (BRm, tag, { earlier = true, wfile = JSON.stringify({ childExitCode: 3, endedAfterError: { ...ERR } }), wdir = false } = {}) => {
    const d = path.join(DIR, tag), bin = path.join(d, 'bin');
    const h1 = hub(require(path.join(REPO, BR_REL)), d);
    if (earlier) await exitOnce(h1, sessionOf());
    fs.mkdirSync(bin, { recursive: true });
    for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), NONE_FAKE, { mode: 0o755 });
    const sock = `cw-90${++seq}-1793900000000`, wid = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(d, 'sockets', sock), '');
    fs.writeFileSync(path.join(d, 'meta', sock + '.json'), JSON.stringify({ webuiSessionId: wid, createdAt: 1793900000000, name: 'nf', cwd: '/w/proj', backend: 'antigravity', mode: 'chat', backendSessionId: CID }));
    if (wdir) fs.mkdirSync(path.join(d, 'buffers', wid + '.json'), { recursive: true });   // a read that FAILS (EISDIR) — not a missing file
    else if (wfile !== null) fs.writeFileSync(path.join(d, 'buffers', wid + '.json'), wfile);
    const metaOf = (s0) => { try { return JSON.parse(fs.readFileSync(path.join(d, 'meta', s0 + '.json'), 'utf8')); } catch { return {}; } };
    const A = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: path.join(d, 'buffers'), META_DIR: path.join(d, 'meta'), SOCKETS_DIR: path.join(d, 'sockets'), DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
      activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { }, readSessionMeta: metaOf,
      writeSessionMeta: (s0, m) => fs.writeFileSync(path.join(d, 'meta', s0 + '.json'), JSON.stringify(m)), deleteSessionMeta: (s0) => { try { fs.unlinkSync(path.join(d, 'meta', s0 + '.json')); } catch { } },
      broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
    const p0 = process.env.PATH; process.env.PATH = bin + ':' + p0;
    try { await quietly(async () => { await A.probeSockets(); A.restoreSessions(); await A.stoppedSettled(); }); } finally { process.env.PATH = p0; }
    const r = await quietly(() => A.keptRecordOf(KEY));
    return { reason: r && r.meta.stopReason, count: r && r.meta.afterError ? r.meta.afterError.count : null, dead: !!(r && r.meta.afterError && r.meta.afterError.dead), facts: (r && r.meta.deadFacts) || null, rule: D.endedRule(D.endedHow(r && r.meta)).code || 'go' };
  };
  const bo = await bootOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'eight-boot');
  ok(bo.reason === 'exited-after-error' && bo.count === 2 && bo.dead && bo.rule === 'stopped_again', 'THE BOOT\'s OWN ROAD (restoreSessions over a dead socket): the dead run\'s wrapper said «ended after the vendor\'s error» — its record is one of that end, the earlier count carried and RAISED: «stopped again»', bo);
  const NOREAD = MUT.load(BR_REL, anchored(BR_SRC, "wm.endedAfterError && typeof wm.endedAfterError === 'object' ? { fact: wm.endedAfterError } : { missing: true };", "wm.endedAfterError && typeof wm.endedAfterError === 'object' ? { missing: true } : { missing: true };", 'the dead run\'s file unread'), 'noread');
  const br = await bootOver(NOREAD, 'eight-boot-red');
  ok(br.count === 1 && br.rule === 'go', 'RED (a copy that never reads the dead run\'s file): the earlier count-1 record stands unraised — a delivery would start it again', br);
  // r7847 (b): AN UNREAD WRAPPER FILE IS «NOT READ», NEVER «NO FACT» — only a MISSING file means no fact (and no earlier record to stand over it)
  const torn = await bootOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'eight-boot-torn', { earlier: false, wfile: '{"childExitCode":3,"endedAfterErr' });
  const none = await bootOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'eight-boot-none', { earlier: false, wfile: null });
  ok(torn.reason === 'dead-socket-at-boot' && torn.facts === 'unread' && torn.rule === 'ended_unknown' && none.reason === 'dead-socket-at-boot' && none.facts === null && none.rule === 'go',
    'r7847 (b), off the boot\'s loop (d): a TORN wrapper file reads «not known» — nothing starts it by itself; only a MISSING file means no fact (the restart\'s rule, as before)', { torn, none });
  const TORNFACT = MUT.load(BR_REL, anchored(BR_SRC, "  try { wm = JSON.parse(raw); } catch { return { unread: 'its bytes do not parse' }; }", '  try { wm = JSON.parse(raw); } catch { return { missing: true }; }', 'a torn file read as no fact'), 'tornfact');
  const tr = await bootOver(TORNFACT, 'eight-boot-torn-red', { earlier: false, wfile: '{"childExitCode":3,"endedAfterErr' });
  ok(tr.facts === null && tr.rule === 'go', 'RED (a copy that reads torn bytes as «no fact»): the restart\'s rule would start it — two unattended starts where the law says one', tr);
  // fresh read (the follow's own): a read that FAILS (not a missing file) is not known too — RED: a copy that reads every failure as «no fact»
  const eis = await bootOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'eight-boot-eisdir', { earlier: false, wdir: true });
  const ANYFAIL = MUT.load(BR_REL, anchored(BR_SRC, "  catch (e) { return e && e.code === 'ENOENT' ? { missing: true } : { unread: String((e && e.code) || 'it could not be read').slice(0, 60) }; }", '  catch (e) { return { missing: true }; }', 'every failure read as no fact'), 'anyfail');
  const eisR = await bootOver(ANYFAIL, 'eight-boot-eisdir-red', { earlier: false, wdir: true });
  ok(eis.facts === 'unread' && eis.rule === 'ended_unknown' && eisR.facts === null && eisR.rule === 'go', 'a read that FAILS (a folder where the file is: EISDIR) reads «not known» — RED (every failure read as «no fact»): the restart\'s rule would start it', { eis, eisR });
  // the follow's own MUST: AN EARLIER RECORD OF THIS END MET BY A DEAD RUN WHOSE FACTS COULD NOT BE READ — its count is not known either
  const te = await bootOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'eight-boot-torn-earlier', { earlier: true, wfile: '{"childExitCode":3,"endedAfterErr' });
  const NOUNREAD = MUT.load(BR_REL, anchored(BR_SRC, "  else if (a && winner.meta.stopReason === STOP_EXITED_AFTER_ERROR && a.count === 1 && otherMeta && otherMeta.deadFacts === 'unread'", "  else if (false && a && winner.meta.stopReason === STOP_EXITED_AFTER_ERROR && a.count === 1 && otherMeta && otherMeta.deadFacts === 'unread'", 'the earlier count stands'), 'nounread');
  const teR = await bootOver(NOUNREAD, 'eight-boot-torn-earlier-red', { earlier: true, wfile: '{"childExitCode":3,"endedAfterErr' });
  ok(te.reason === 'exited-after-error' && te.count === null && te.rule === 'ended_unknown' && teR.count === 1 && teR.rule === 'go',
    'an earlier record of this end (count 1) met by a NEWER dead run whose own file could not be read: its count becomes not known — nothing starts it by itself; RED (the earlier count stands): a delivery would start it a second time', { te, teR });
  // r7701 (5): the outrank is asked BEFORE the write — an end on purpose on the SAME socket is never written over
  const h = hub(require(path.join(REPO, BR_REL)), path.join(DIR, 'eight-same'));
  const s0 = sessionOf();
  await quietly(() => h.br.keepEnded(s0.sockName, require(path.join(REPO, BR_REL)).keptMetaOfSession(s0, 'sess-e'), { kind: 'person', actorId: null, name: null }, null));
  const got = await exitOnce(h, s0);
  let onDisk = null; try { onDisk = JSON.parse(fs.readFileSync(path.join(DIR, 'eight-same', 'meta', s0.sockName + '.json.stopped'), 'utf8')).stopReason; } catch { onDisk = null; }
  ok(got === null && onDisk === 'ended', 'the outrank is asked before the write: an end on purpose on the SAME socket stays on disk, nothing written over it', { got, onDisk });
}

console.log('⑨ the restore lists it as it is; the row\'s sentence; the chrome scene\'s premises, fast');
{
  const d = path.join(DIR, 'nine');
  const h1 = hub(require(path.join(REPO, BR_REL)), d);
  await exitOnce(h1, sessionOf());
  const h2 = hub(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), d);   // a hub start
  const row = (await quietly(() => h2.br.stoppedSessions())).find((r) => r.backendSessionId === CID) || null;
  ok(!!row && row.status === 'stopped' && row.stopReason === 'exited-after-error' && !!row.afterError && row.afterError.count === 1 && row.afterError.started === false && /NOT_FOUND/.test(row.afterError.error),
    'after a hub start the conversation is LISTED as it is: stopped, after the vendor\'s error, count 1, not started — the row carries what its sentence needs', row);
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() { }, removeItem() { } };
  const SW = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href);
  const base = { backend: 'antigravity', backendSessionId: CID, status: 'stopped', stopReason: 'exited-after-error' };
  const one = SW.stoppedWhyOf({ ...base, afterError: { count: 1, started: false, error: ERR.error } }), marked = SW.stoppedWhyOf({ ...base, afterError: { count: 1, started: true, error: ERR.error } });
  const two = SW.stoppedWhyOf({ ...base, afterError: { count: 2, started: false, error: ERR.error } }), none = SW.stoppedWhyOf({ ...base, afterError: { count: null, started: false, error: ERR.error } });
  ok(/may start it once/.test(one) && /NOT_FOUND/.test(one) && /^May have started once/.test(marked) && /how that run ended is not known/.test(marked) && /only your Resume starts it/.test(marked) && /Stopped again/.test(two) && marked !== two && !/start it once/.test(none) && /Resume it to continue/.test(none),
    'r7701 (3) / r7847 (c): the stopped row and the resume bar say ONE sentence for this reason, from the record — a first stop: a waiting message may start it once; marked (its start may never have run, its end not seen): «may have started once», only your Resume; stopped again: only your Resume; no count: no promise', { one, marked, two, none });
  const WGm = await import(pathToFileURL(path.join(REPO, 'src/lib/wake-grant-rows.js')).href);
  const w2 = WGm.waitingWords({ n: 1, code: 'stopped_again' }, null), wm = WGm.waitingWords({ n: 2, code: 'after_error_started' }, null), wo = WGm.waitingWords({ n: 1, code: 'spend' }, null);
  ok(w2 === '1 notice is waiting: it goes when you resume it' && wm === '2 notices are waiting — they go when you resume it' && !/vendor|stopped again/.test(w2 + wm) && /not resumed/.test(wo),
    'r7847 (f) / r7934 (4): at the second end the waiting row says only what waits and who sends it — one notice is ONE («1 notice is waiting: it goes when you resume it»); the bar\'s own sentence says the cause once (another refusal keeps its «not resumed: …»)', { w2, wm, wo });
  const ones = [{ n: 1 }, { n: 1, code: 'readopt-pending' }, { n: 1, code: 'spend-held' }, { n: 1, code: 'spend' }, { n: 1, stashUnread: true }, { n: 1, code: 'limit', until: 1 }].map((w) => WGm.waitingWords(w, () => 'soon'));
  ok(ones.every((x) => /^1 notice is waiting\b/.test(x)) && WGm.waitingWords({ n: 2 }, null) === '2 notices are waiting for it' && WGm.waitingWords({ n: 3, code: 'spend' }, null).startsWith('3 notices are waiting — not resumed'),
    'r7934 (4), on every waiting line (its fresh read\'s find): one notice is said as one — no code, a limit, the re-adoption, the spend hold, a refusal, a held list; two or more stay plural', ones);
  // the chrome scene's premises (r7403 (2)): the stand-in's `notfound` as a short child — its stderr line, its result, its own exit 3
  const FX = path.join(REPO, 'scripts/fixtures/antigravity-agy');
  const kid = await new Promise((res) => {
    const c = spawn(process.execPath, [FX, '--input-format', 'stream-json', '--output-format', 'stream-json'], { cwd: DIR, env: { ...process.env, HOME: DIR, AGY_STUB_LOG: path.join(DIR, 'nine-stub.log') }, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    c.stdout.on('data', (b) => { out += b; }); c.stderr.on('data', (b) => { err += b; });
    const bound = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 10000);   // a stand-in that never ends is killed: the leg reads red, the suite goes on
    c.on('close', (code) => { clearTimeout(bound); res({ code, out, err }); });
    c.stdin.write(JSON.stringify({ event: 'user', message: { content: [{ type: 'text', text: 'notfound please' }] } }) + '\n');   // stdin stays OPEN: it ends by itself
  });
  const result = kid.out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).find((o) => o && o.event === 'result') || null;
  ok(kid.code === 3 && /AGY_ERROR: .*NOT_FOUND/.test(kid.err) && !!result && result.result.status === 'ERROR' && /NOT_FOUND/.test(result.result.error),
    'the chrome scene\'s stand-in, fast: «notfound» answers the AGY_ERROR NOT_FOUND line, a result ERROR, and ends BY ITSELF with exit 3 (stdin still open)', { code: kid.code, status: result && result.result.status });
  const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
  const msgs = new AcpMessageManager('x').convertHistory([{ ts: 1, type: 'acp', kind: 'notice', level: 'error', text: 'Antigravity stopped after the vendor\'s error («x»). Resume it to continue.', noticeKind: 'agent-exited-after-error', afterError: { error: ERR.error, code: 3 } }]);
  const nm = msgs.find((x) => x && x.noticeKind === 'agent-exited-after-error') || null;
  ok(!!nm && !!nm.content[0].afterError && /NOT_FOUND/.test(nm.content[0].afterError.error) && nm.content[0].afterError.code === '3', 'the wrapper\'s notice record, through the hub\'s own message manager: the kind and the afterError facts the page draws (the field the chrome scene reads)', nm && nm.content[0]);
}

console.log('⑩ r7934: the re-probe\'s read has a bound and reads no meta on the loop; the cause said once where the waiting words are drawn; the map ends');
{
  // (1) + (2): a socket the boot's probe could not answer (pgrep's own fault, 3) is adopted WAITING; at the re-probe it is DEAD (fuser 1, pgrep
  // 1). Its run's own wrapper file: a FIFO nobody writes (a read that never settles — a hung data/ filesystem), or the file of that end
  const BIN_U = path.join(DIR, 'ten-bin-u'), BIN_D = path.join(DIR, 'ten-bin-d');
  for (const [dir, pg] of [[BIN_U, 3], [BIN_D, 1]]) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'fuser'), NONE_FAKE, { mode: 0o755 }); fs.writeFileSync(path.join(dir, 'pgrep'), `#!/bin/sh\nexit ${pg}\n`, { mode: 0o755 }); }
  const BOUND = 300;   // the hub's bound is 2 s; create's deadFactsBoundMs (a suite's seam, as retireWaitMs) — the same road, a shorter wait
  const waitingOver = async (BRm, tag, { fifo = true } = {}) => {
    const d = path.join(DIR, tag);
    for (const x of ['meta', 'buffers', 'sockets']) fs.mkdirSync(path.join(d, x), { recursive: true });
    const sock = `cw-97${++seq}-1793900000000`, wid = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(d, 'sockets', sock), '');
    fs.writeFileSync(path.join(d, 'meta', sock + '.json'), JSON.stringify({ webuiSessionId: wid, createdAt: 1793900000000, name: 'nf', cwd: '/w/proj', backend: 'antigravity', mode: 'chat', backendSessionId: CID }));
    fs.writeFileSync(path.join(d, 'buffers', wid + '.json'), JSON.stringify({ mode: 'chat' }));   // its wrapper's side file, as a live run's (the restore reads it)
    let reads = 0;
    const metaOf = (s0) => { if (s0 === sock) reads++; try { return JSON.parse(fs.readFileSync(path.join(d, 'meta', s0 + '.json'), 'utf8')); } catch { return {}; } };
    const A = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: path.join(d, 'buffers'), META_DIR: path.join(d, 'meta'), SOCKETS_DIR: path.join(d, 'sockets'), DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
      activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { }, readSessionMeta: metaOf,
      writeSessionMeta: (s0, m) => fs.writeFileSync(path.join(d, 'meta', s0 + '.json'), JSON.stringify(m)), deleteSessionMeta: (s0) => { try { fs.unlinkSync(path.join(d, 'meta', s0 + '.json')); } catch { } },
      broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { }, deadFactsBoundMs: BOUND, turnAsksMs: [] });   // (turnAsksMs: whether its turn runs is asked of that file again and again, row B-5418; here it would stand in the FIFO once more, and this process could not end)
    const p0 = process.env.PATH; process.env.PATH = BIN_U + ':' + p0;
    try { await quietly(async () => { await A.probeSockets(); await A.restoreSessions(); }); } finally { process.env.PATH = p0; }
    const waiting = (A.probePending().get(sock) || []).includes('alive');
    const wf = path.join(d, 'buffers', wid + '.json');   // planted AFTER the restore (its own read of the side file ran then)
    let planted = false;
    fs.unlinkSync(wf);
    if (fifo) { const mk = spawnSync('mkfifo', [wf]); planted = mk.status === 0 && fs.statSync(wf).isFIFO(); }
    else { fs.writeFileSync(wf, JSON.stringify({ childExitCode: 3, endedAfterError: { ...ERR } })); planted = true; }
    // a writer opens and closes: every read blocked in its open ends (EOF); asked until no reader is left (a read still queued for a
    // pool thread reaches its open later), bounded — → how many times a reader was there
    const release = async () => { let n = 0, none = 0; const t0 = Date.now(); while (Date.now() - t0 < 3000 && (n === 0 || none < 4)) { try { fs.closeSync(fs.openSync(wf, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK)); n++; none = 0; } catch { none++; } await new Promise((res) => setTimeout(res, 25)); } return n; };
    return { A, sock, waiting, planted, reads: () => reads, release, metaThere: () => fs.existsSync(path.join(d, 'meta', sock + '.json')) };
  };
  const lg = async (fn) => { const lines = [], l = console.log, w = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return { r: await fn(), lines }; } finally { console.log = l; console.warn = w; } };
  const g = await waitingOver(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'ten-bound');
  const NOBOUND = MUT.load(BR_REL, anchored(BR_SRC, 'const f = await deadFactsWithin(p.wid);', 'const f = await deadFactsOf(p.wid);', 'the read with no bound'), 'nobound');
  const r = await waitingOver(NOBOUND, 'ten-bound-red');
  ok(g.waiting && g.planted && r.waiting && r.planted, 'the scene formed: each socket adopted WAITING by the boot (its probe unanswered), then its run\'s own wrapper file a FIFO nobody writes', { g: [g.waiting, g.planted], r: [r.waiting, r.planted] });
  const p0 = process.env.PATH; process.env.PATH = BIN_D + ':' + p0;
  let run = null;
  try {
    run = await lg(async () => {
      const t0 = Date.now(), gp = g.A.reprobePending(), rp = r.A.reprobePending();
      let rDone = false; rp.then(() => { rDone = true; }, () => { rDone = true; });
      const gT = await Promise.race([gp, new Promise((res) => setTimeout(() => res(null), 10000))]);
      const gMs = Date.now() - t0;
      await new Promise((res) => setTimeout(res, 2 * BOUND));   // the red has had the green's whole wait and two bounds more
      const redHung = !rDone;
      const relG = await g.release(), relR = await r.release();
      const rT = await Promise.race([rp, new Promise((res) => setTimeout(() => res(null), 10000))]);
      return { gT, gMs, redHung, rT, relG, relR };
    });
  } finally { process.env.PATH = p0; }
  const { gT, gMs, redHung, rT, relG, relR } = run.r;
  ok(relG >= 1 && relR >= 1, 'the scene ended: each hung read was released (a writer opened its FIFO)', { relG, relR });
  const cutLine = run.lines.find((l) => l.includes(`${g.sock}: its run's own wrapper file did not answer within`)) || null;
  ok(!!gT && gT.open.includes(g.sock) && !gT.dead.includes(g.sock) && (g.A.probePending().get(g.sock) || []).includes('alive') && g.metaThere() && !!cutLine,
    'r7934 (1): the re-probe found it dead and its run\'s own file did not answer — the read is CUT at its bound: the pass ENDS, that socket stays waiting (alive asked again, nothing retired), said once', { gMs, open: gT && gT.open, dead: gT && gT.dead, cutLine });
  ok(redHung && !!rT && rT.dead.includes(r.sock), 'RED (a copy whose read has no bound): the pass did not end while the read hung — every other waiting socket waits with it; it ended only once the FIFO was written', { redHung, dead: rT && rT.dead });
  // its reader's MUST: ONE READ IN FLIGHT PER RUN — a read its bound cut still holds a pool thread while the file hangs; the NEXT pass
  // waits on that read again, never starts one more (a hung data/ never takes one more thread a pass) — RED: a new read each pass
  const twoPasses = async (BRm, tag) => {
    const o = await waitingOver(BRm, tag);
    const RF = fs.promises.readFile; let reads = 0;
    fs.promises.readFile = function (f, ...a) { if (String(f).endsWith(`${'sess-' + o.sock.slice(3)}.json`)) reads++; return RF.call(this, f, ...a); };
    const q0 = process.env.PATH; process.env.PATH = BIN_D + ':' + q0;
    let t1 = null, t2 = null, rel = 0;
    try { t1 = await quietly(() => o.A.reprobePending()); t2 = await quietly(() => o.A.reprobePending()); }
    finally { fs.promises.readFile = RF; process.env.PATH = q0; rel = await o.release(); }
    return { formed: o.waiting && o.planted, reads, open: !!t1 && !!t2 && t1.open.includes(o.sock) && t2.open.includes(o.sock), rel };
  };
  const p1 = await twoPasses(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'ten-flight');
  const NOFLIGHT = MUT.load(BR_REL, anchored(BR_SRC, '  let read = factsInFlight.get(wid);', '  let read = null;', 'a new read each pass'), 'noflight');
  const p2 = await twoPasses(NOFLIGHT, 'ten-flight-red');
  ok(p1.formed && p1.open && p1.reads === 1 && p1.rel >= 1, 'r7934 (1), its reader\'s MUST: two passes over the same hung file start ONE read — the second waits on the first (cut again at its bound; the socket still waiting)', p1);
  ok(p2.open && p2.reads === 2, 'RED (a copy that starts a new read each pass): two reads of one hung file — one more pool thread held a pass, until the hub\'s pool is gone', p2);
  const readsOf = async (BRm, tag) => {
    const o = await waitingOver(BRm, tag, { fifo: false });
    const q0 = process.env.PATH; process.env.PATH = BIN_D + ':' + q0;
    let t = null; const r0 = o.reads();
    try { t = await quietly(() => o.A.reprobePending()); await quietly(() => o.A.stoppedSettled()); } finally { process.env.PATH = q0; }
    const rec = await quietly(() => o.A.keptRecordOf(KEY));
    return { formed: o.waiting, dead: !!t && t.dead.includes(o.sock), reads: o.reads() - r0, reason: rec && rec.meta.stopReason, count: rec && rec.meta.afterError ? rec.meta.afterError.count : null };
  };
  const m1 = await readsOf(MUT.load(BR_REL, BR_SRC, `fresh-${++seq}`, { same: true }), 'ten-reads');
  const READBACK = MUT.load(BR_REL, anchored(BR_SRC, 'const f = await deadFactsWithin(p.wid);', 'let dm0 = null; try { dm0 = readSessionMeta(sockFile); } catch { dm0 = null; } const f = await deadFactsWithin(widOf(dm0));', 'the meta read again on the loop'), 'readback');
  const m2 = await readsOf(READBACK, 'ten-reads-red');
  ok(m1.formed && m1.dead && m1.reads === 1 && m1.reason === 'exited-after-error' && m1.count === 1,
    'r7934 (2): the re-probe\'s dead road reads the run\'s facts by the id the restore already held — ONE synchronous meta read for the dead socket (the retire\'s own, as in the release); its record is one of that end', m1);
  ok(m2.dead && m2.reads === 2, 'RED (the small follow\'s form: the meta read again before the facts): two synchronous reads on the loop for one dead socket', m2);
  // (5) THE CAUSE IS SAID ONCE WHERE THE WAITING WORDS ARE DRAWN: every page module that draws them (src/lib — waitingWords / endedWaitLine of
  // wake-grant-rows.js) draws the row's own sentence beside them (stoppedWhyOf / stoppedWhyFor, within the six lines above); the job's journal
  // and the sender's refusal carry the hub's why, which names the cause
  const LIBDIR = path.join(REPO, 'src/lib');
  const libFiles = fs.readdirSync(LIBDIR).filter((f) => f.endsWith('.js') && f !== 'wake-grant-rows.js').map((f) => [f, fs.readFileSync(path.join(LIBDIR, f), 'utf8')]);
  const drawers = (files) => {
    const out = [];
    for (const [f, txt] of files) {
      if (!txt.includes("from './wake-grant-rows.js'")) continue;
      const L = txt.split('\n');
      L.forEach((line, i) => { if (/\b(waitingWords|endedWaitLine)\(/.test(line) && !/^\s*import\b/.test(line)) out.push({ f, line: i + 1, paired: L.slice(Math.max(0, i - 6), i + 1).some((x) => /\bstoppedWhy(Of|For)\(/.test(x)) }); });
    }
    return out;
  };
  const dr = drawers(libFiles);
  const pl = drawers([...libFiles, ['planted-list.js', "import { waitingWords } from './wake-grant-rows.js';\nexport const rowLine = (s) => waitingWords(s.waiting, null);\n"]]);
  const twoWhy = D.endedRule(D.endedHow({ stopReason: 'exited-after-error', afterError: { count: 2, error: ERR.error } })).why;
  const startedWhy = D.endedRule(D.endedHow({ stopReason: 'exited-after-error', afterError: { count: 1, startedAt: 1, error: ERR.error } })).why;
  const JOBS = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
  ok(dr.length === 3 && dr.every((x) => x.paired) && [...new Set(dr.map((x) => x.f))].sort().join() === 'chat-view.js,session-card.js' && pl.length === 4 && pl.filter((x) => !x.paired).map((x) => x.f).join() === 'planted-list.js'
    && /vendor's error/.test(twoWhy) && /vendor's error/.test(startedWhy) && JOBS.includes('its owner is ended and was not resumed: ${extra.why'),
    'r7934 (5): the waiting words are drawn in THREE places, each beside the row\'s own sentence (the sidebar card; the ended window\'s bar, drawn and refreshed) — the cause said there once; the job\'s journal and the sender\'s refusal carry the hub\'s why, which names it — RED: a planted list drawing the words alone is named', { dr, twoWhy, startedWhy });
  // (6) the boot's map of the dead runs' facts: set by the restore, cleared at its end
  ok(BR_SRC.split('deadFactsNow = ').length - 1 === 3 && BR_SRC.includes('the said lines, the timers\n  deadFactsNow = null;'), 'r7934 (6), hygiene: the boot\'s map of the dead runs\' facts is set by its restore and cleared at the restore\'s end (finish) — no retire reads it after its boot (today none would: the re-probe hands its own facts)');
}

console.log('⑪ 主开发 r8294: an OLDER may-run mark and a NEWER exit after the vendor\'s error — the newer stands; a NEWER mark over an older exit — the mark stands');
{
  const BRM = require(path.join(REPO, BR_REL));
  // the union's rank (a3ee0421e): the mark at 2 over the exit at 1, no exception — the defect, a copy
  const UNION = MUT.load(BR_REL, anchored(anchored(BR_SRC, ' && !mayRunSettled(a, b);\n', ';\n', 'the union\'s outrank'), ' || mayRunSettled(meta, was.meta) || ', ' || ', 'the union\'s meeting'), 'union-rank');
  // too wide (a copy): the exit after the error over ANY mark, older or newer
  const WIDE = MUT.load(BR_REL, anchored(BR_SRC, "const mayRunSettled = (mark, exit) => !!(mark && exit && mark.stopReason === STOP_MAY_RUN && exit.stopReason === STOP_EXITED_AFTER_ERROR && msOf(exit.createdAt) > 0 && msOf(mark.stoppedAt) > 0 && msOf(exit.createdAt) > msOf(mark.stoppedAt));", "const mayRunSettled = (mark, exit) => !!(mark && exit && mark.stopReason === STOP_MAY_RUN && exit.stopReason === STOP_EXITED_AFTER_ERROR);", 'any mark'), 'wide-rank');
  const markRec = (s, at) => ({ ...BRM.keptMetaOfSession(s, 'sess-m'), status: 'stopped', stoppedAt: at, stopReason: 'may-run', mayRun: { pid: 4242, why: 'no-birth', at, host: 'pc-2', machine: 'pc-2' } });
  const exitRec = (s, at, began = null) => ({ ...BRM.keptMetaOfSession({ ...s, createdAt: began }, 'sess-x'), status: 'stopped', stoppedAt: at, stopReason: 'exited-after-error', afterError: { error: ERR.error, code: '3', count: 1 } });
  // (a) an OLDER mark on disk, then THIS hub keeps a NEWER exit after the vendor's error: the exit stands — count 1, the ONE start owed
  const olderMark = async (BRx, tag, began = Date.now()) => {   // began: the exit's RUN start (its session's createdAt)
    const d = path.join(DIR, tag), h = hub(BRx, d), s0 = sessionOf();
    fs.writeFileSync(path.join(d, 'meta', s0.sockName + '.json.stopped'), JSON.stringify(markRec(s0, 2)));
    const warned = []; const w0 = console.warn; console.warn = (...a) => warned.push(a.join(' '));
    const s1 = { ...sessionOf(), createdAt: began }; let got; try { got = await h.br.keepExitedAfterError(s1.sockName, s1, `sess-${seq}`, ERR); } finally { console.warn = w0; }
    const r = await h.br.keptRecordOf(KEY), rule = r && D.endedRule(D.endedHow(r.meta));
    return { got: !!got, reason: r && r.meta.stopReason, count: r && r.meta.afterError ? r.meta.afterError.count : null, rule: rule && rule.rule, start: !!(rule && rule.ok), said: warned.find((l) => /outranks its exit after the vendor/.test(l)) || '' };
  };
  const a = await olderMark(BRM, 'mark-older'), ar = await olderMark(UNION, 'mark-older-red');
  ok(a.got && a.reason === 'exited-after-error' && a.count === 1 && a.start && a.rule === 'after-error-once' && !a.said
    && !ar.got && ar.reason === 'may-run' && !ar.start && /a mark that its program may still run on its machine/.test(ar.said) && !/an end on purpose/.test(ar.said),
    `r8294 (a): an OLDER may-run mark, a NEWER exit after the vendor's error — the newer stands (count ${a.count}: the ONE start by a waiting delivery still owed, «${a.rule}») — RED (the union's rank, a copy): the mark stands, nothing written, the journal naming it as what it is («${ar.said.slice(0, 160)}»)`, { a, ar });
  // (b) the other way round: an OLDER exit after the error on disk, then a NEWER mark kept: the mark stands
  const newerMark = async (BRx, tag) => {
    const d = path.join(DIR, tag), h = hub(BRx, d), s0 = sessionOf();
    fs.writeFileSync(path.join(d, 'meta', s0.sockName + '.json.stopped'), JSON.stringify(exitRec(s0, 2)));
    const s1 = sessionOf(); const got = await quietly(() => h.br.keepMayRun(s1.sockName, BRM.keptMetaOfSession(s1, `sess-${seq}`), { pid: 4243, why: 'no-birth' }));
    const r = await h.br.keptRecordOf(KEY);
    return { got: !!got, reason: r && r.meta.stopReason, start: !!(r && D.endedRule(D.endedHow(r.meta)).ok) };
  };
  const b = await newerMark(BRM, 'mark-newer'), br = await newerMark(WIDE, 'mark-newer-red');
  ok(b.got && b.reason === 'may-run' && !b.start && br.reason === 'exited-after-error',
    `r8294 (b): an OLDER exit after the vendor's error, a NEWER may-run mark — the mark stands (no start) — RED (too wide, a copy: the exit over any mark): «${br.reason}» stands`, { b, br });
  // (c) THE BOOT's MEETING (two copies on disk, one load) in BOTH READING ORDERS, each SET: the directory's listing handed back in the
  // order the leg names (a wrapper around fs.promises.readdir for the meta folder only, its own, restored) — the mark read first asks
  // outranks; the exit read first asks the meeting's own clause (a newer exit already kept stays over an older mark read after it)
  const boot = async (BRx, tag, first) => {
    const d = path.join(DIR, tag), META = path.join(d, 'meta'); fs.mkdirSync(META, { recursive: true });
    const sm = sessionOf(), sx = sessionOf();
    fs.writeFileSync(path.join(META, sm.sockName + '.json.stopped'), JSON.stringify(markRec(sm, 2)));
    fs.writeFileSync(path.join(META, sx.sockName + '.json.stopped'), JSON.stringify(exitRec(sx, 5, 3)));   // its run began (3) after the mark's stop (2)
    const order = (first === 'exit' ? [sx, sm] : [sm, sx]).map((x) => x.sockName + '.json.stopped');
    const rd0 = fs.promises.readdir, seen = [];
    fs.promises.readdir = async (p, ...rest) => {
      const n = await rd0.call(fs.promises, p, ...rest);
      if (String(p) !== META) return n;
      const k = (x) => { const at = order.indexOf(String(x)); return at < 0 ? order.length : at; };
      const sorted = [...n].sort((a, b) => k(a) - k(b)); seen.push(sorted.filter((x) => order.includes(String(x))).map((x) => (String(x).startsWith(sm.sockName) ? 'mark' : 'exit')).join('>'));
      return sorted;
    };
    try { const h = hub(BRx, d); const r = await quietly(() => h.br.keptRecordOf(KEY)); return { reason: r && r.meta.stopReason, read: seen[0] || '' }; }
    finally { fs.promises.readdir = rd0; }
  };
  // the meeting without its new clause (a copy): the exit read first, the older mark after it, would replace it
  const ONECLAUSE = MUT.load(BR_REL, anchored(BR_SRC, ' || mayRunSettled(meta, was.meta) || ', ' || ', 'the meeting\'s clause'), 'one-clause');
  const c1 = await boot(BRM, 'meet-1', 'mark'), c2 = await boot(BRM, 'meet-2', 'exit');
  const c1r = await boot(UNION, 'meet-1-red', 'mark'), c2r = await boot(UNION, 'meet-2-red', 'exit'), c2o = await boot(ONECLAUSE, 'meet-2-oneclause', 'exit');
  ok(c1.read === 'mark>exit' && c2.read === 'exit>mark' && c1.reason === 'exited-after-error' && c2.reason === 'exited-after-error'
    && c1r.reason === 'may-run' && c2r.reason === 'may-run' && c2o.read === 'exit>mark' && c2o.reason === 'may-run',
    `r8294 (c): the boot's meeting of the two copies, BOTH reading orders set (${c1.read} / ${c2.read}) — the newer exit stands (${c1.reason} / ${c2.reason}) — RED (the union's rank, a copy): ${c1r.reason} / ${c2r.reason}; RED (the meeting without its new clause, the exit read first): ${c2o.reason}`, { c1, c2, c1r, c2r, c2o });
  // 主开发 r8304: THE RUN's START decides, never the record's time. (d) a run that began BEFORE the mark, its exit kept LATER by a start
  // of the hub (the boot's meeting, both orders set: the mark kept at 5, the exit's record at 9, its run begun at 3) — the mark stands;
  // (e) the exit's run start NOT READ (its session states none) — the mark stands, nothing written. RED (the stop-time rule, a copy): the exit
  const STOPTIME = MUT.load(BR_REL, anchored(BR_SRC, "const mayRunSettled = (mark, exit) => !!(mark && exit && mark.stopReason === STOP_MAY_RUN && exit.stopReason === STOP_EXITED_AFTER_ERROR && msOf(exit.createdAt) > 0 && msOf(mark.stoppedAt) > 0 && msOf(exit.createdAt) > msOf(mark.stoppedAt));", "const mayRunSettled = (mark, exit) => !!(mark && exit && mark.stopReason === STOP_MAY_RUN && exit.stopReason === STOP_EXITED_AFTER_ERROR && newerStop(exit, mark));", 'the stop time decides'), 'stop-time');   // stale-pins: kept (the red rebuilds b4330a0f5's line)
  const before = async (BRx, tag, first) => {
    const d = path.join(DIR, tag), META = path.join(d, 'meta'); fs.mkdirSync(META, { recursive: true });
    const sm = sessionOf(), sx = sessionOf();
    fs.writeFileSync(path.join(META, sm.sockName + '.json.stopped'), JSON.stringify(markRec(sm, 5)));
    fs.writeFileSync(path.join(META, sx.sockName + '.json.stopped'), JSON.stringify(exitRec(sx, 9, 3)));
    const order = (first === 'exit' ? [sx, sm] : [sm, sx]).map((x) => x.sockName + '.json.stopped');
    const rd0 = fs.promises.readdir;
    fs.promises.readdir = async (p, ...rest) => { const n = await rd0.call(fs.promises, p, ...rest); if (String(p) !== META) return n; const k = (x) => { const at = order.indexOf(String(x)); return at < 0 ? order.length : at; }; return [...n].sort((a, b) => k(a) - k(b)); };
    try { const h = hub(BRx, d); const r = await quietly(() => h.br.keptRecordOf(KEY)); return r && r.meta.stopReason; }
    finally { fs.promises.readdir = rd0; }
  };
  const d1 = await before(BRM, 'began-before-1', 'mark'), d2 = await before(BRM, 'began-before-2', 'exit'), d1r = await before(STOPTIME, 'began-before-1-red', 'mark'), d2r = await before(STOPTIME, 'began-before-2-red', 'exit');
  ok(d1 === 'may-run' && d2 === 'may-run' && d1r === 'exited-after-error' && d2r === 'exited-after-error',
    `r8304 (d): an exit whose RUN BEGAN BEFORE the mark, its record kept later by a start of the hub — the mark stands, both reading orders (${d1} / ${d2}) — RED (the record's stop time decides, a copy): ${d1r} / ${d2r}`, { d1, d2, d1r, d2r });
  const e = await olderMark(BRM, 'start-unread', null), er = await olderMark(STOPTIME, 'start-unread-red', null);
  ok(!e.got && e.reason === 'may-run' && !e.start && /a mark that its program may still run on its machine/.test(e.said) && er.got && er.reason === 'exited-after-error',
    `r8304 (e): the exit's run start NOT READ — no exception: the mark stands, nothing written, the journal naming the mark — RED (the stop time decides, a copy): «${er.reason}»`, { e, er });
  // the journal's words for an earlier record that stands, one per kind (an end, a mark, a newer exit after the error, any other stop)
  const BRW = fs.readFileSync(path.join(REPO, BR_REL), 'utf8');
  ok(/'a mark that its program may still run on its machine'/.test(BRW) && /'an end on purpose'/.test(BRW) && /'a newer record of an exit after the vendor\\'s error'/.test(BRW) && BRW.split('(${standsAs(').length - 1 === 3,
    'r8294: the journal lines name the earlier record that stands as what it is — an end on purpose, a may-run mark, a newer exit after the error, a newer stop — never «an end on purpose» for what is not one (three since B-882d\'s wider gap: the record of how a process ended by itself names it too)', null);
}

console.log('⑫ 主开发 r13621: a fork whose own id never came — its kept record is ITS OWN, never the record of the conversation it was made from');
{
  // A Codex conversation (the SOURCE) and a fork of it that ended before its own id came: thread/fork was asked, the fork still holds the
  // source's id (ws-create's _forkRequested and _forkSourceId on the live session, as the product sets them). Every act below reads the
  // SOURCE's key (codex:<its id>), as the product's readers do. Each leg runs on the REAL boot-restore over scratch folders; its RED is a copy.
  const SRC = 'c0d3c0d3-0000-4000-8000-00000000f0c1', SKEY = `codex:${SRC}`, PERSON = { kind: 'person', actorId: null, name: null };
  const SA = require(path.join(REPO, 'src/sessions-assemble.js'));
  const CF_REL = 'src/server/conversation-facts.js', CF_SRC = fs.readFileSync(path.join(REPO, CF_REL), 'utf8');
  const BRK = require(path.join(REPO, BR_REL));
  // RED (the release): the kept meta WITHOUT the fork's facts — keptKey files the fork under its source's id
  const NOFACTS = MUT.load(BR_REL, anchored(BR_SRC, '    ...forkFactsOf(s) };\n', '    };\n', 'r13621: the release, no fork facts on the kept record'), 'nofacts');
  // RED (the exit's own key): the facts kept, but the exit road's two lookups by the conversation's id, as the release reads them
  const BYID = MUT.load(BR_REL, anchored(BR_SRC, 'keptStopped.get(keptKey(sockFile, meta, rid))', 'keptStopped.get(`${meta.backend || \'claude\'}:${rid}`)', 'r13621: the exit road\'s lookups by the id', { count: 2 }), 'byid');
  let n = 0;
  const srcOf = (over = {}) => ({ backend: 'codex', backendSessionId: SRC, mode: 'chat', cwd: '/w/source', host: null, name: 'the source', _nameExplicit: true, _accountId: 'acct-source', createdAt: 1793600000000, sockName: `cw-${++seq}-1793600000000`, ...over });
  const forkOf = () => srcOf({ cwd: '/w/fork', name: 'the source (forked)', _accountId: 'acct-fork', _forkRequested: true, _forkSourceId: SRC });
  const metaOf = (h, s) => h.BRm.keptMetaOfSession(s, `sess-${seq}`);   // THE builder of the hub's own module copy (conversation-ops' end reads it)
  const fileOf = (d, s) => path.join(d, 'meta', s.sockName + '.json.stopped');
  const recOn = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  const dirOf = (tag) => path.join(DIR, `fork-${tag}-${++n}`);
  // the hub's kept records READ ONCE at its start, over an empty folder (as a running hub's are): no later read meets a file a meeting is removing
  const fresh = async (BRx, tag) => { const d = dirOf(tag), h = hub(BRx, d); await h.br.keptRecordOf(SKEY); return { d, h }; };
  // THE BOOT OFFER, THE ROW, THE RESUME's ACCOUNT AND FOLDER, THE WAKE, THE MOVE: the source keeps the pool's restart record (a restart's —
  // Resume all offers it, a waiting delivery may wake it); then the fork is ended by a person
  const endScene = async (BRx) => {
    const { d, h } = await fresh(BRx, 'end'), s = srcOf(), f = forkOf();
    await quietly(() => h.br.keepEnded(s.sockName, metaOf(h, s), { kind: 'restart' }, null));
    await quietly(() => h.br.keepEnded(f.sockName, metaOf(h, f), PERSON, null));
    const rows = await quietly(() => h.br.stoppedSessions());
    const sidebar = SA.mergeKeptStopped([{ backend: 'codex', backendSessionId: SRC, sessionId: SRC, status: 'stopped', name: 'its first message', accountId: null, startedAt: 1 }], rows);
    const row = sidebar.find((r) => r.backendSessionId === SRC) || {};
    const held = SA.heldRowsOf(rows).find((r) => r.backendSessionId === SRC) || null;   // routes/sessions heldAccountOf: the account a Resume of it takes
    const rec = await h.br.keptRecordOf(SKEY), F = RL.keptFacts(rec, null);
    const wake = D.endedRule(D.endedHow(rec && rec.meta), []);
    const own = rows.some((r) => r.kept === s.sockName && !r.forkPending), forkRow = rows.find((r) => r.kept === f.sockName) || null;
    const moved = await quietly(() => h.br.followHolder(SKEY, 'acct-moved'));   // B-4373 1a: the source moved to another account — its record follows
    return { row: { reason: row.stopReason || null, by: row.endedBy ? row.endedBy.kind : null, name: row.name || null, acct: row.accountId || null }, held: held && held.accountId, F: { acct: F.accountId, cwd: F.cwd, reason: F.stopReason },
      wake: wake.ok ? wake.rule : wake.code, own, forkRow: forkRow ? { pending: forkRow.forkPending === true, reason: forkRow.stopReason } : null, moved, srcAcct: (recOn(fileOf(d, s)) || {}).accountId || null, forkAcct: (recOn(fileOf(d, f)) || {}).accountId || null, d, h };
  };
  const a = await endScene(BRK), ar = await endScene(NOFACTS);
  ok(!!(a.row.reason === 'dead-socket-at-boot' && a.row.by === 'restart' && a.row.name === 'the source' && a.row.acct === 'acct-source' && a.own && a.forkRow && a.forkRow.pending && a.forkRow.reason === 'ended'),
    `THE ROW and THE BOOT OFFER: the source's row says ITS OWN stop — the pool's restart (the reason Resume all counts), its own name and account; the fork's record is kept under its own socket, marked pending (no row) — RED (the release): the source's row says «${ar.row.reason}» by ${ar.row.by}, named «${ar.row.name}» on ${ar.row.acct} (Resume all leaves it out), its own record ${ar.own ? 'kept' : 'GONE'}`, { a: a.row, ar: ar.row, own: ar.own });
  ok(!!(ar.row.reason === 'ended' && ar.row.acct === 'acct-fork' && !ar.own && ar.forkRow && !ar.forkRow.pending), 'RED (the release) as the defect reads: the fork\'s end stands as the SOURCE\'s row (not pending), the source\'s own record gone', { row: ar.row, forkRow: ar.forkRow });
  ok(!!(a.held === 'acct-source' && a.F.acct === 'acct-source' && a.F.cwd === '/w/source' && a.F.reason === 'dead-socket-at-boot' && ar.held === 'acct-fork' && ar.F.acct === 'acct-fork' && ar.F.cwd === '/w/fork'),
    `THE RESUME's ACCOUNT AND FOLDER (the payer): a Resume of the source takes its own account and folder (${a.F.acct}, ${a.F.cwd}) — RED (the release): the fork's (${ar.F.acct}, ${ar.F.cwd})`, { a: a.F, ar: ar.F });
  ok(a.wake === 'restart' && ar.wake === 'ended_on_purpose', `THE WAKE HELD BACK: a delivery waiting for the source reads its own restart («${a.wake}») — RED (the release): «${ar.wake}», held back by the fork's end`, { a: a.wake, ar: ar.wake });
  ok(!!(a.moved === true && a.srcAcct === 'acct-moved' && a.forkAcct === 'acct-fork' && ar.forkAcct === 'acct-moved'),
    `THE MOVE: the source moved to another account — ITS record follows, the fork's stays on ${a.forkAcct} — RED (the release): the move is written onto the fork's record (${ar.forkAcct})`, { a: [a.srcAcct, a.forkAcct], ar: ar.forkAcct });
  // THE ENDED ROWS an agent reads (conversations.list): a pending fork's record names no ended conversation — RED: a copy without the skip
  const CFr = MUT.load(CF_REL, anchored(CF_SRC, '.filter((r) => r && !r.forkPending && (r.backendSessionId', '.filter((r) => r && (r.backendSessionId', 'r13621: the ended rows without the skip'), 'cfskip');
  const CFm = require(path.join(REPO, CF_REL));
  const endedOf = async (CFx) => (await CFx.sourcesFrom({ stoppedSessions: () => a.h.br.stoppedSessions() }).endedRows()).filter((r) => r.key === SKEY).map((r) => (r.ended && typeof r.ended.by === 'object' ? r.ended.by.kind : r.ended && r.ended.by) || null);
  const eg = await quietly(() => endedOf(CFm)), er = await quietly(() => endedOf(CFr));
  ok(!!(eg.join() === 'restart' && er.length === 2 && er.includes('person')),`THE ENDED ROWS (conversations.list): the source ended once, by its restart (${eg.join()}) — RED (no skip): the fork's record listed as the source's end too (${er.join(' + ')})`, { eg, er });
  // THE WAKE OPENED: the fork exits after the vendor's error (the source keeps no record) — nothing starts the SOURCE once
  const exitScene = async (BRx) => {
    const { d, h } = await fresh(BRx, 'exit'), f = forkOf();
    await quietly(() => h.br.keepExitedAfterError(f.sockName, f, `sess-${seq}`, ERR));
    const rec = await h.br.keptRecordOf(SKEY), mine = (await quietly(() => h.br.stoppedSessions())).find((r) => r.kept === f.sockName) || null;
    const w = D.endedRule(D.endedHow(rec && rec.meta), []);
    return { d, rec: !!rec, wake: w.ok ? w.rule : w.code, mine: mine ? { pending: mine.forkPending === true, count: mine.afterError ? mine.afterError.count : null } : null };
  };
  const b = await exitScene(BRK), br = await exitScene(NOFACTS);
  ok(!!(!b.rec && b.wake === 'ended_unknown' && b.mine && b.mine.pending && b.mine.count === 1 && br.rec && br.wake === 'after-error-once'),
    `THE WAKE OPENED: the fork's exit after the vendor's error is its own record (pending, count ${b.mine && b.mine.count}); the source's key reads none («${b.wake}», nothing starts it) — RED (the release): «${br.wake}» — a waiting delivery would START THE SOURCE once`, { b, br });
  // THE SOURCE's OWN NEXT EXIT: the fork was ended by a person; then the source exits after the vendor's error — its record is kept
  const nextExit = async (BRx) => {
    const { d, h } = await fresh(BRx, 'next'), f = forkOf(), s = srcOf();
    await quietly(() => h.br.keepEnded(f.sockName, metaOf(h, f), PERSON, null));
    const got = await quietly(() => h.br.keepExitedAfterError(s.sockName, s, `sess-${seq}`, ERR));
    const rec = await h.br.keptRecordOf(SKEY);
    return { got: !!got, reason: rec ? rec.meta.stopReason : null, mine: !!(rec && rec.sockFile === s.sockName), count: rec && rec.meta.afterError ? rec.meta.afterError.count : null };
  };
  const c = await nextExit(BRK), cr = await nextExit(NOFACTS);
  ok(!!(c.got && c.mine && c.reason === 'exited-after-error' && c.count === 1 && !cr.got && cr.reason === 'ended' && !cr.mine),
    `THE SOURCE's OWN NEXT EXIT is recorded (${c.reason}, count ${c.count}) — RED (the release): nothing kept, «an end on purpose» (the fork's) stands over it`, { c, cr });
  // THE MAY-RUN MARK AND ITS REFUSAL: the source's wrapper ended on the keeper's mark (its program may still run); then the fork is ended
  const markScene = async (BRx) => {
    const { d, h } = await fresh(BRx, 'mark'), s = srcOf(), f = forkOf();
    await quietly(() => h.br.keepMayRun(s.sockName, metaOf(h, s), { pid: 4244, why: 'no-birth' }));   // a record's number: nothing is signalled
    await quietly(() => h.br.keepEnded(f.sockName, metaOf(h, f), PERSON, null));
    const rec = await h.br.keptRecordOf(SKEY), w = D.endedRule(D.endedHow(rec && rec.meta), [{ jobId: 'job-granted', granted: true }]);
    return { reason: rec ? rec.meta.stopReason : null, granted: w.ok ? `start (${w.rule})` : w.code };
  };
  const m = await markScene(BRK), mr = await markScene(NOFACTS);
  ok(!!(m.reason === 'may-run' && m.granted === 'may_run' && mr.reason === 'ended' && mr.granted === 'start (granted)'),
    `THE MAY-RUN MARK stands and REFUSES even a granted job («${m.granted}») — RED (the release): the mark is gone under the fork's end and a granted job would ${mr.granted} the source beside a program that may still run`, { m, mr });
  // THE FORK's OWN EXIT, BY ITS OWN KEY (the exit road's two lookups): its count is its own, and an end of its source never outranks it
  const forkCount = async (BRx) => {
    const { d, h } = await fresh(BRx, 'count'), s = srcOf(), f = forkOf();
    await quietly(() => h.br.keepExitedAfterError(s.sockName, s, `sess-${seq}`, ERR));
    const got = await quietly(() => h.br.keepExitedAfterError(f.sockName, f, `sess-${seq}`, ERR));
    const rows = await quietly(() => h.br.stoppedSessions()), cnt = (r) => (r && r.afterError ? r.afterError.count : null);
    return { got: !!got, mine: cnt(rows.find((r) => r.kept === f.sockName)), theirs: cnt(rows.find((r) => r.kept === s.sockName)) };
  };
  const forkOutranked = async (BRx) => {
    const { d, h } = await fresh(BRx, 'over'), s = srcOf(), f = forkOf();
    await quietly(() => h.br.keepEnded(s.sockName, metaOf(h, s), PERSON, null));
    const got = await quietly(() => h.br.keepExitedAfterError(f.sockName, f, `sess-${seq}`, ERR));
    const rows = await quietly(() => h.br.stoppedSessions());
    return { got: !!got, mine: rows.some((r) => r.kept === f.sockName && r.forkPending), src: (rows.find((r) => r.kept === s.sockName) || {}).stopReason || null };
  };
  const k1 = await forkCount(BRK), k1r = await forkCount(BYID), k2 = await forkOutranked(BRK), k2r = await forkOutranked(BYID);
  ok(!!(k1.got && k1.mine === 1 && k1.theirs === 1 && k1r.mine === 2 && k1r.theirs === 1),
    `THE FORK's OWN COUNT: its exit after the vendor's error counts ${k1.mine}, the source's record still ${k1.theirs} — RED (the lookups by the id): the fork took its source's count (${k1r.mine})`, { k1, k1r });
  ok(!!(k2.got && k2.mine && k2.src === 'ended' && !k2r.got && !k2r.mine && k2r.src === 'ended'),
    'THE FORK\'s OWN EXIT beside its source\'s end on purpose: kept (its own, pending), the source\'s end untouched — RED (the lookups by the id): outranked by the source\'s end, the fork\'s exit kept nothing', { k2, k2r });
  // THE NEXT START over the wake leg's folders (an exit's record: no transcript is asked at a start, only an ended one's): the fork's copy is
  // swept (nothing can resume it) and the source's key reads none — RED (the release): the fork's exit read as the SOURCE's at every start
  const bootOf = async (BRx, scene) => { const h2 = hub(BRx, scene.d), rec = await quietly(() => h2.br.keptRecordOf(SKEY)), rows = await quietly(() => h2.br.stoppedSessions()); const w = D.endedRule(D.endedHow(rec && rec.meta), []); return { rec: !!rec, wake: w.ok ? w.rule : w.code, pending: rows.filter((r) => r.forkPending).length }; };
  const g = await bootOf(BRK, b), gr = await bootOf(NOFACTS, br);
  ok(!!(!g.rec && g.pending === 0 && g.wake === 'ended_unknown' && gr.rec && gr.wake === 'after-error-once'),
    `THE NEXT START: the fork's copy swept, the source's key reads none («${g.wake}») — RED (the release): «${gr.wake}», the fork's exit read as the source's at every start`, { g, gr });
  // 主开发 r13680 (2b): WHO MINTS, NEVER THE FLAG — a TERMINAL Codex session made under the fork word (a release before the fork door: its
  // terminal spawn is the vendor's resume of the source, so it IS the source's conversation) keeps its end by the SOURCE's id, as the release
  // files it; the CHAT fork that never landed keeps its own (THE ROW above). RED: the fork facts spread whoever mints — the source's own run
  // filed by its socket and swept
  const MINTANY = MUT.load(BR_REL, anchored(BR_SRC, "  if (!require('../backend-caps.js').forkMinterOfSession(s.backend || 'claude', s.mode || 'terminal', !s.host)) return {};\n", '', 'r13680 (2b): the facts whoever mints'), 'mintany');
  const termScene = async (BRx) => {
    const { h } = await fresh(BRx, 'term'), t = srcOf({ mode: 'terminal', name: 'a terminal «fork» (the source resumed)', _forkRequested: true, _forkSourceId: SRC });
    await quietly(() => h.br.keepEnded(t.sockName, metaOf(h, t), PERSON, null));
    const rec = await h.br.keptRecordOf(SKEY), row = (await quietly(() => h.br.stoppedSessions())).find((r) => r.kept === t.sockName) || null;
    return { bySource: !!(rec && rec.sockFile === t.sockName), pending: !!(row && row.forkPending) };
  };
  const tm = await termScene(BRK), tmr = await termScene(MINTANY);
  ok(!!(tm.bySource && !tm.pending && !tmr.bySource && tmr.pending),
    'r13680 (2b): a TERMINAL Codex session under the fork word (no minter: its spawn resumes the source) keeps its end BY THE SOURCE\'s id, no pending mark — the chat fork that never landed keeps its own (THE ROW) — RED (the facts whoever mints): filed by its socket, the source\'s own run swept', { tm, tmr });
  // 主开发 r13676 (3): THE OTHER DIRECTION — a fork that LANDED keeps its record by its OWN id, listed with no pending mark, and it stands after
  // the next start: a Codex fork (its flag true for life, its source recorded, its chain holding the source, its own thread current) and a
  // Claude fork (its flag cleared at its adoption). An exit after the vendor's error (no transcript is asked at a start). RED: a key that files
  // every record with a fork fact by its socket
  const KEYANY = MUT.load(BR_REL, anchored(BR_SRC, 'const keptKey = (sockFile, meta, id) => (restoredForkPending(meta) ?', 'const keptKey = (sockFile, meta, id) => ((meta.forkRequested === true || !!meta.forkSourceId) ?', 'r13676 (3): any fork fact read as pending'), 'keyany');
  const OWNX = 'c0d3c0d3-0000-4000-8000-00000000f0c2', OWNC = 'c0d3c0d3-0000-4000-8000-00000000f0c3', SRCC = 'c0d3c0d3-0000-4000-8000-00000000f0c4';
  const landedCodex = () => srcOf({ backendSessionId: OWNX, cwd: '/w/fork', name: 'a landed Codex fork', _accountId: 'acct-fork', _forkRequested: true, _forkSourceId: SRC, forkedFrom: [SRC] });
  const landedClaude = () => ({ backend: 'claude', claudeSessionId: OWNC, backendSessionId: OWNC, mode: 'chat', cwd: '/w/fork', host: null, name: 'a landed Claude fork', _accountId: 'acct-fork', createdAt: 1793600000000, sockName: `cw-${++seq}-1793600000000`, _forkRequested: false, _forkSourceId: SRCC, forkedFrom: [SRCC] });
  const landedScene = async (BRx, mk, key) => {
    const { d, h } = await fresh(BRx, 'landed'), f = mk();
    await quietly(() => h.br.keepExitedAfterError(f.sockName, f, `sess-${seq}`, ERR));
    const row = (await quietly(() => h.br.stoppedSessions())).find((r) => r.kept === f.sockName) || null;
    const h2 = hub(BRx, d), rec = await quietly(() => h2.br.keptRecordOf(key));
    return { key: row ? `${row.backend}:${row.backendSessionId}` : null, pending: !!(row && row.forkPending), stands: !!(rec && rec.sockFile === f.sockName) };
  };
  for (const [what, mk, key] of [['Codex', landedCodex, `codex:${OWNX}`], ['Claude', landedClaude, `claude:${OWNC}`]]) {
    const l = await landedScene(BRK, mk, key), lr = await landedScene(KEYANY, mk, key);
    ok(!!(l.key === key && !l.pending && l.stands && lr.pending && !lr.stands),
      `r13676 (3): a LANDED ${what} fork keeps its record by its OWN id (${l.key}), no pending mark, and it stands after the next start — RED (any fork fact read as pending): filed by its socket and swept`, { l, lr });
  }
  // 主开发 r13787 (1) (2) (3): ONE ANSWER to who mints (src/backend-caps.js forkMinterOfSession) — the run-time builder, the boot's copy of a
  // dead socket's live meta and the create all ask it
  const BCk = require(path.join(REPO, 'src/backend-caps.js')), ocWas = BCk.capsOf('opencode').fork;
  const ONE = "require('../backend-caps.js').forkMinterOfSession(s.backend || 'claude', s.mode || 'terminal', !s.host)";
  // (3) A FORK ON A PAIRED MACHINE: Claude's adapter mints there too — the facts are kept (the record under its own socket while its id
  // has not come); OpenCode's store fork is made only on this machine — none. RED: a builder that keeps the facts on this machine only
  const HERE = MUT.load(BR_REL, anchored(BR_SRC, ONE + ') return {};', ONE + ' || s.host) return {};', 'r13787 (3): the facts on this machine only'), 'hereonly');
  const SRCP = 'c0d3c0d3-0000-4000-8000-00000000f0c5';
  const pairedClaude = { backend: 'claude', claudeSessionId: SRCP, backendSessionId: SRCP, mode: 'chat', cwd: '/w/fork', host: 'h-lab', name: 'a Claude fork on a paired machine', _forkRequested: true, _forkSourceId: SRCP };
  const pairedOc = { backend: 'opencode', backendSessionId: 'ses_own_1', mode: 'chat', cwd: '/w/fork', host: 'h-lab', name: 'an OpenCode fork asked for a paired machine', _forkRequested: true, _forkSourceId: 'ses_src_1' };
  const pc = BRK.keptMetaOfSession(pairedClaude, 'sess-pc'), pcr = HERE.keptMetaOfSession(pairedClaude, 'sess-pc'), po = BRK.keptMetaOfSession(pairedOc, 'sess-po');
  ok(!!(pc.forkRequested === true && pc.forkSourceId === SRCP && pc.host === 'h-lab' && require(path.join(REPO, 'src/claude-lock-capture.js')).restoredForkPending(pc) && !('forkSourceId' in po) && !('forkRequested' in po) && !pcr.forkSourceId),
    'r13787 (3): forkFactsOf with a machine set — a Claude fork on a paired machine (the adapter mints there) keeps its flag and source, pending under its own socket; an OpenCode fork asked for a paired machine keeps none (the store mints only here) — RED (the facts on this machine only): the Claude fork\'s record names no source', { pc, po, pcr });
  // (2) AN OpenCode FORK MADE RIGHT AFTER A HUB START (the serve's lazy probe has not verified the cap): its run-time record keeps its source
  // as one made later does; its key is unchanged — its own id, minted before the spawn (no pending mark). RED (the release's builder: the raw
  // row asked): no source fact in its kept record
  const RAW = MUT.load(BR_REL, anchored(BR_SRC, ONE, "require('../backend-caps.js').forkMinterOf(capsOf(s.backend || 'claude'), s.mode || 'terminal', !s.host)", 'r13787 (2): the release\'s builder, the raw row'), 'rawrow');
  const OCOWN = 'ses_oc_fork_own', OCSRC = 'ses_oc_fork_src';
  const ocScene = async (BRx) => {
    BCk.setVerifiedCap('opencode', 'fork', false);
    const { h } = await fresh(BRx, 'oc'), f = { backend: 'opencode', backendSessionId: OCOWN, mode: 'chat', cwd: '/w/oc', host: null, name: 'an OpenCode fork', _accountId: null, createdAt: 1793600000000, sockName: `cw-${++seq}-1793600000000`, _forkRequested: true, _forkSourceId: OCSRC };
    await quietly(() => h.br.keepEnded(f.sockName, h.BRm.keptMetaOfSession(f, `sess-${seq}`), PERSON, null));
    const rec = await h.br.keptRecordOf(`opencode:${OCOWN}`), row = (await quietly(() => h.br.stoppedSessions())).find((r) => r.kept === f.sockName) || null;
    return { source: rec && rec.meta ? rec.meta.forkSourceId || null : null, byOwnId: !!(rec && rec.sockFile === f.sockName), pending: !!(row && row.forkPending) };
  };
  const oc = await ocScene(BRK), ocr = await ocScene(RAW);
  BCk.setVerifiedCap('opencode', 'fork', ocWas);
  ok(!!(oc.source === OCSRC && oc.byOwnId && !oc.pending && ocr.source === null && ocr.byOwnId),
    `r13787 (2): an OpenCode fork made before the serve's probe verified its cap keeps its source («${oc.source}») in its kept record, filed by its own id, no pending mark — RED (the raw row): ${ocr.source}`, { oc, ocr });
  // (1) THE BOOT's COPY OF A DEAD SOCKET's LIVE META (forkFactsKeptOf, PURE): a terminal Codex session an older release made under the fork
  // word keeps no fork word and no source — its end is filed by its id, as its run-time end (termScene above) — its chain and everything
  // else as the meta has them; a chat fork that never landed, a Claude fork on a paired machine and an OpenCode fork on this machine keep theirs
  BCk.setVerifiedCap('opencode', 'fork', false);
  const K = BRK.forkFactsKeptOf, LCK = require(path.join(REPO, 'src/claude-lock-capture.js'));
  const termM = { backend: 'codex', backendSessionId: SRC, mode: 'terminal', name: 'a terminal «fork»', cwd: '/w', forkRequested: true, forkSourceId: SRC, forkedFrom: ['thr-older'], accountId: 'acct-t' };
  const kt = K(termM), chatM = { ...termM, mode: 'chat' }, claudeM = { backend: 'claude', claudeSessionId: SRCP, mode: 'chat', host: 'h-lab', forkRequested: true, forkSourceId: SRCP };
  const ocHere = { backend: 'opencode', backendSessionId: OCOWN, mode: 'chat', forkRequested: true, forkSourceId: OCSRC }, ocThere = { ...ocHere, host: 'h-lab' }, plainM = { backend: 'codex', backendSessionId: SRC, mode: 'terminal', name: 'x' };
  const ktOk = !('forkRequested' in kt) && !('forkSourceId' in kt) && JSON.stringify(kt.forkedFrom) === JSON.stringify(['thr-older']) && kt.name === termM.name && kt.accountId === 'acct-t' && !LCK.restoredForkPending(kt) && LCK.restoredForkPending(termM);
  const keep = K(chatM) === chatM && K(claudeM) === claudeM && K(ocHere) === ocHere && K(plainM) === plainM;
  const there = K(ocThere);
  BCk.setVerifiedCap('opencode', 'fork', ocWas);
  ok(!!(ktOk && keep && !('forkSourceId' in there) && termM.forkRequested === true),
    'r13787 (1): the boot\'s copy takes the builder\'s answer — a terminal Codex session under the fork word keeps no fork word nor source (not pending: filed by its id), its chain, name and account as they were; a chat fork, a Claude fork on a paired machine and an OpenCode fork here keep theirs; the meta itself is never changed', { kt, there });
  // THE COPIES' CENSUS: every whole copy of a live meta into a stopped record (the boot's dead socket, its after-error record, the ladder's
  // process-gone, and — 主开发 r13942, round 311's must — the may-run record mayRunRecordOf builds for keepOrphanMarks and the live
  // teardown) goes through forkFactsKeptOf — CONTROL: the release's four copies read red
  const MAYNOW = "  const m = forkFactsKeptOf(meta && typeof meta === 'object' ? meta : {}), k = mark && typeof mark === 'object' ? mark : {};";
  const MAYRAW = "  const m = meta && typeof meta === 'object' ? meta : {}, k = mark && typeof mark === 'object' ? mark : {};";
  const census = (t) => ({ spread: (t.match(/\{ \.\.\.forkFactsKeptOf\(dm\), status: 'stopped'/g) || []).length, err: (t.match(/exitedAfterErrorRecordOf\(forkFactsKeptOf\(dm\), /g) || []).length,
    may: t.split(MAYNOW).length - 1, raw: (t.match(/\{ \.\.\.dm, status: 'stopped'|exitedAfterErrorRecordOf\(dm, /g) || []).length + t.split(MAYRAW).length - 1 });
  const relT = BR_SRC.split('{ ...forkFactsKeptOf(dm), status').join('{ ...dm, status').split('exitedAfterErrorRecordOf(forkFactsKeptOf(dm), ').join('exitedAfterErrorRecordOf(dm, ').split(MAYNOW).join(MAYRAW);
  const cc = census(BR_SRC), ccr = census(relT);
  ok(!!(cc.spread === 2 && cc.err === 1 && cc.may === 1 && cc.raw === 0 && ccr.raw === 4 && ccr.spread === 0 && ccr.may === 0),
    `r13787 (1) / r13942: THE COPIES' CENSUS — the boot's dead-socket record, its after-error record, the ladder's process-gone record and the may-run record each take forkFactsKeptOf (${cc.spread + cc.err + cc.may} of 4, none raw) — CONTROL (the release's text): ${ccr.raw} raw copies`, { cc, ccr });
  // r13942: THE MAY-RUN RECORD of a terminal Codex session under the fork word on a PAIRED machine (no minter: a release before the fork
  // door made it) keeps no fork word nor source — filed by its id, as its other ends — and the mark's machine fields are the meta's, as
  // before; a chat fork's keeps its facts. RED (the raw spread, in a copy): the fork word kept, filed under its socket
  const MAYR = MUT.load(BR_REL, anchored(BR_SRC, MAYNOW, MAYRAW, 'r13942: the may-run record\'s raw spread'), 'mayraw');
  const mayM = { backend: 'codex', backendSessionId: SRC, mode: 'terminal', host: 'h-lab', hostName: 'Lab box', name: 'a terminal «fork» on a paired machine', forkRequested: true, forkSourceId: SRC, forkedFrom: ['thr-older'] };
  const mayRec = BRK.mayRunRecordOf(mayM, { pid: 4321, why: 'no-birth', at: 1793600000000 }, 1793600000500), mayRec0 = MAYR.mayRunRecordOf(mayM, { pid: 4321, why: 'no-birth', at: 1793600000000 }, 1793600000500);
  const mayChat = BRK.mayRunRecordOf({ ...mayM, mode: 'chat' }, { pid: 4321 }, 1793600000500);
  ok(!!(!('forkRequested' in mayRec) && !('forkSourceId' in mayRec) && !LCK.restoredForkPending(mayRec) && mayRec.mayRun.host === 'h-lab' && mayRec.mayRun.machine === 'Lab box' && mayRec.mayRun.pid === 4321 && mayRec.stopReason === 'may-run'
      && JSON.stringify(mayRec.forkedFrom) === JSON.stringify(['thr-older']) && mayChat.forkRequested === true && mayChat.forkSourceId === SRC && LCK.restoredForkPending(mayRec0) && mayRec0.forkRequested === true),
    `r13942: the MAY-RUN record of a terminal Codex session under the fork word on a paired machine keeps no fork word nor source (filed by its id), its mark's machine «${mayRec.mayRun.machine}» (${mayRec.mayRun.host}) and pid as before; a chat fork's keeps its facts — RED (the raw spread): pending, under its socket`, { mayRec, mayRec0 });
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
