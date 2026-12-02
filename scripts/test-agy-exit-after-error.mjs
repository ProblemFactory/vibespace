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
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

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
  ok(h1.kind === 'after_error' && r1.ok && r1.rule === 'after-error-once' && !r2.ok && r2.code === 'stopped_again' && /stopped again before any turn of it ended well/.test(r2.why) && /NOT_FOUND/.test(r2.why) && /resume it yourself/.test(r2.why)
    && hn.kind === 'unknown' && rn.code === 'ended_unknown',
    `count 1 ⇒ ONE start (${r1.rule}); count 2 ⇒ none, the sender reads «${r2.why}»; a record with no count is «not known», never guessed`, { r1, r2, rn });
  const DW_REL = 'src/delivery-wake.js', DW_SRC = fs.readFileSync(path.join(REPO, DW_REL), 'utf8');
  const LOOSE = MUT.load(DW_REL, anchored(DW_SRC, '    if (h.count === 1) return', '    if (h.count >= 1) return', 'every count starts it'), 'loose');
  ok(LOOSE.endedRule(LOOSE.endedHow(rec(2))).ok === true, 'RED (a rule that lets every count through, a copy): the second exit after the vendor\'s error is started again — a restart repeated on a vendor refusal');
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
  const KEYS = ["Antigravity stopped after the vendor's error: «{error}». Resume it to continue — a message waiting for it may start it once.",
    "Started {when} after the vendor's error to deliver: {what} — once; if it stops the same way again, only your Resume starts it",
    "it stopped again before any turn of it ended well, after the vendor's error had stopped it — resume it yourself"];
  const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const NW = src('src/lib/notice-words.js'), CI = src('src/lib/chat-input.js'), WG = src('src/lib/wake-grant-rows.js'), CR = src('src/lib/chat-renderers.js'), AM = src('src/acp-message-manager.js');
  const used = (k) => [NW, CI, WG].some((s) => s.includes(k.replace(/'/g, "\\'")));
  ok(KEYS.every((k) => zh[k] && ja[k] && used(k)) && zh[KEYS[0]].includes('{error}') && ja[KEYS[0]].includes('{error}'), 'the three sentences (the notice, the window\'s line, the wake row) stand in en, zh and ja, each used by its page door', KEYS.map((k) => [!!zh[k], !!ja[k], used(k)]));
  const tFill = (dict) => (k, p) => String(dict ? dict[k] || k : k).replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : `{${x}}`));
  const NWm = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const en = NWm.afterErrorWords({ error: ERR.error }, tFill(null)), zw = NWm.afterErrorWords({ error: ERR.error }, tFill(zh));
  ok(/NOT_FOUND \(code 404\)/.test(en) && /may start it once/.test(en) && /NOT_FOUND/.test(zw) && zw !== en, `the conversation's own notice, worded by the page: «${en}» / «${zw}»`);
  ok(CR.includes("msg.noticeKind === 'agent-exited-after-error' && msg.content?.[0]?.afterError") && CR.includes('escHtml(afterErrorWords(msg.content[0].afterError, t))') && AM.includes("rec.noticeKind === 'agent-exited-after-error' && rec.afterError"),
    'the page draws that notice from the wrapper\'s facts (escaped: the vendor\'s words are another party\'s text)');
  const EF = require(path.join(REPO, 'src/exit-facts.js'));
  const claude = EF.unexpectedExitVerdict({ mode: 'chat', backend: 'claude', midTurn: true, facts: { code: 3 }, conversationId: 'c-1' });
  const agy = EF.unexpectedExitVerdict({ mode: 'chat', backend: 'antigravity', midTurn: false, facts: { code: 3 }, conversationId: CID });
  ok(claude.action === 'respawn' && !agy.unexpected && agy.why === 'backend:antigravity', 'THE EXIT RULE UNCHANGED for every harness: a Claude conversation that dies mid-turn is started again as before; an Antigravity exit starts nothing by itself', { claude, agy });
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
