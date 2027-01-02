#!/usr/bin/env node
// test-file-checkpoints-page (fast, in-process — row B-437e U1, THE FILES SWITCH's PAGE; lane lg-rewind 2026-11-28, 主开发 r5719 /
// r5725: the ten lines accepted as written; the round's cure r5839 — «since» is THIS RUN's, a check that ended is said, each
// verdict and each «nothing will check it» by name, the restart door's icon, who clears the copies):
//   ① THE WORDS (src/lib/file-checkpoints-words.js, PURE) over every state: a conversation that is not a Claude chat — no box, one
//      sentence; a stopped row with no mode offered (its resume opens in chat); off; on before a start; on since {time}; on and
//      waiting for the check (this computer with / without its version; the paired machine); the hub's CURRENT check (checked SAME ⇒
//      the restart door; being checked; queued; could not run, its reason; the setting off; another system; unreadable); each
//      verdict not SAME its own sentence; on but this run started without it (the restart door); off while this run still keeps
//      copies (the restart door); what it costs, always
//   ② THE DICTIONARIES: every sentence of the words module, and the press's before-switch refusal, in zh and in ja
//   ③ THE CONFIRM (src/lib/chat-view.js's U3 block, lifted over stand-ins, its real press road): the hub's dry answer
//      «before-switch» ⇒ today's confirm, the conversation only, with the one sentence naming the start's time; a conversation-only
//      answer without it ⇒ today's confirm word for word
//   ④ THE PRESS's refusal `before-switch` in words (src/lib/rewind-files-words.js)
//   ⑤ THE SECTION (src/lib/session-props.js): the LAST of the conversation's settings, after «Agent steps»; the box writes on or
//      absent (never a stored false), nothing greyed, the restart door is the existing restart in place
//   ⑥ THE MERGE (r5967): the real live-facts table and the real _merge of src/lib/sidebar.js carry the hub's files fact into the row
//      Session Properties reads (a start with copies ⇒ «since this run»; an unmeasured start whose check ended SAME ⇒ «has been checked»)
//   RED CONTROLS (anchored copies): the off-while-running branch gone; the mode check gone; the confirm's sentence gone; the merge's row gone
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const W = await import(path.join(REPO, 'src/lib/file-checkpoints-words.js'));
const RW = await import(path.join(REPO, 'src/lib/rewind-files-words.js'));
const { t } = await import(path.join(REPO, 'src/lib/i18n.js'));
const { stampAt } = await import(path.join(REPO, 'src/lib/page-time.js'));
const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default;
const JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
const caps = (await import('node:module')).createRequire(import.meta.url)(path.join(REPO, 'src/backend-caps.js'));
const door = (await import('node:module')).createRequire(import.meta.url)(path.join(REPO, 'src/rewind-door.js'));
const { namedRow, rowTitle } = (await import('node:module')).createRequire(import.meta.url)(path.join(REPO, 'src/session-name.js'));
const WSRC = fs.readFileSync(path.join(REPO, 'src/lib/file-checkpoints-words.js'), 'utf8');
const VSRC = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
const PSRC = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
const RWSRC = fs.readFileSync(path.join(REPO, 'src/lib/rewind-files-words.js'), 'utf8');
const SCRATCH = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-fcpage-'));
process.on('exit', () => { try { fs.rmSync(SCRATCH, { recursive: true, force: true }); } catch { } });
let mutN = 0;
/** a copy of the words module with one line changed, imported as its own module (its imports pointed at the real ones) */
const wordsWith = async (from, to, name) => {
  let text = anchored(WSRC, from, to, name);
  text = anchored(text, "from './i18n.js'", `from ${JSON.stringify(path.join(REPO, 'src/lib/i18n.js'))}`, 'its i18n import');
  text = anchored(text, "from './page-time.js'", `from ${JSON.stringify(path.join(REPO, 'src/lib/page-time.js'))}`, 'its page-time import');
  const f = path.join(SCRATCH, `words-${++mutN}.mjs`); fs.writeFileSync(f, text);
  return import(f);
};
const fmt = (ms) => `T${ms}`;
/** the rewind door's DECLARED row of a harness (src/backend-caps.js, as the page's backendFeatureCaps answers it) */
const rowOf = (b) => caps.capsOf(b || 'claude').checkpoints;
const AT = 1795850000000;
const chatLive = (over = {}) => ({ backend: 'claude', status: 'live', webuiId: 'w1', mode: 'chat', host: null, fileCheckpoints: null, ...over });
const states = (M) => {
  const sm = (o) => M.switchModel({ fmt, ...o, rewind: rowOf(o.s && o.s.backend) });
  return {
  codex: sm({ s: chatLive({ backend: 'codex' }), want: true, fmt }),
  opencode: sm({ s: chatLive({ backend: 'opencode' }), want: true, fmt }),
  terminal: sm({ s: chatLive({ mode: 'terminal' }), want: true, fmt }),
  liveNoMode: sm({ s: chatLive({ mode: undefined }), want: true, fmt }),
  stoppedNoMode: sm({ s: { backend: 'claude', status: 'stopped' }, want: true, fmt }),
  off: sm({ s: chatLive(), want: false, fmt }),
  untouched: sm({ s: chatLive(), fmt }),
  offRunning: sm({ s: chatLive({ fileCheckpoints: { on: true, at: AT, why: null, verdict: 'SAME', version: '2.1.322' } }), want: false, fmt }),
  offStoppedHadIt: sm({ s: { backend: 'claude', status: 'stopped', fileCheckpoints: { on: true, at: AT } }, want: false, fmt }),
  beforeStart: sm({ s: { backend: 'claude', status: 'stopped' }, want: true, fmt }),
  since: sm({ s: chatLive({ fileCheckpoints: { on: true, at: AT, why: null, verdict: 'SAME', version: '2.1.322' } }), want: true, fmt }),
  unmeasured: sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'unmeasured', verdict: null, version: '2.1.330' } }), want: true, fmt }),
  unmeasuredNoVersion: sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'unmeasured', verdict: null, version: null } }), want: true, fmt }),
  paired: sm({ s: chatLive({ host: 'h1', fileCheckpoints: { on: false, at: AT, why: 'unmeasured', verdict: null, version: null } }), want: true, fmt }),
  notSame: sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'not-same', verdict: 'DIFFERENT', version: '2.1.331' } }), want: true, fmt }),
  runsWithout: sm({ s: chatLive({ fileCheckpoints: null }), want: true, fmt }),
  notOffered: sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'not-offered', verdict: null, version: null } }), want: true, fmt }),
  spansKeeps: sm({ s: chatLive({ fileCheckpoints: { on: true, at: AT, firstAt: AT - 5000, why: null, verdict: 'SAME', version: '2.1.360', resume: 'RESUME-KEEPS' } }), want: true, fmt }),
  spansU1: sm({ s: chatLive({ fileCheckpoints: { on: true, at: AT, firstAt: AT - 5000, why: null, verdict: 'SAME', version: '2.1.360', resume: null } }), want: true, fmt }),
  cutKeeps: sm({ s: chatLive({ fileCheckpoints: { on: true, at: AT, why: null, verdict: 'SAME', version: '2.1.360', resume: 'RESUME-KEEPS', cut: true } }), want: true, fmt }),
  offSpans: sm({ s: chatLive({ fileCheckpoints: { on: true, at: AT, firstAt: AT - 5000, why: null, verdict: 'SAME', version: '2.1.360', resume: 'RESUME-KEEPS' } }), want: false, fmt }),
  notSameAlready: sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'not-same', verdict: 'ALREADY-ON', version: '2.1.332' } }), want: true, fmt }),
  notSameNoEffect: sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'not-same', verdict: 'NO-EFFECT', version: '2.1.333' } }), want: true, fmt }),
  notSameOther: sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'not-same', verdict: 'ODD', version: '2.1.334' } }), want: true, fmt }),
  ...Object.fromEntries([['checkedSame', { state: 'measured', verdict: 'SAME' }], ['checkedDiff', { state: 'measured', verdict: 'DIFFERENT' }], ['checking', { state: 'checking' }], ['queued', { state: 'queued' }],
    ['cannotRun', { state: 'cannot-run', reason: 'void' }], ['settingOff', { state: 'setting-off' }], ['otherSystem', { state: 'other-system' }], ['unreadable', { state: 'unreadable' }], ['due', { state: 'due' }]]
    .map(([k, check]) => [k, sm({ s: chatLive({ fileCheckpoints: { on: false, at: AT, why: 'unmeasured', verdict: null, version: '2.1.340', check: { cli: '2.1.341', verdict: null, reason: null, ...check } } }), want: true, fmt })])),
};
};

// ① THE WORDS
{
  const S = states(W);
  const none = ['codex', 'opencode', 'terminal', 'liveNoMode', 'notOffered'];
  ok(none.every((k) => S[k].offered === false && S[k].why === t('Only Claude chat conversations can rewind files.') && !('label' in S[k]) && !('door' in S[k])),
    '① where it cannot act — a harness whose DECLARED rewind row has no in-place rewind (codex, opencode), a terminal (a live row is one unless it says chat), a start the hub found without a files switch (not-offered) — NO box, one sentence why, nothing greyed', Object.fromEntries(none.map((k) => [k, S[k]])));
  ok(S.stoppedNoMode.offered === true && S.beforeStart.stateLine === t('On — it takes effect when the conversation next starts.') && S.beforeStart.door === null,
    '① a stopped Claude row that carries no mode is offered (its resume opens in chat; the hub judges the start) — on before a start: «takes effect when it next starts», no door', S.beforeStart);
  const offWords = t('Off — «Rewind to here» puts back the conversation only.');
  ok(S.off.stateLine === offWords && S.untouched.stateLine === offWords && S.off.door === null && S.offStoppedHadIt.stateLine === offWords,
    '① off — and a conversation that never touched the switch reads the same «Off» (no stored value changes its meaning)', { off: S.off.stateLine, untouched: S.untouched.stateLine });
  ok(S.offRunning.stateLine === t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since this run of the conversation started with file copies ({time}).', { time: fmt(AT) }) && S.offRunning.door === 'restart',
    '① turned off while THIS run still keeps copies (it started with them on): says the run keeps them until its next start, since THIS RUN started with copies, with the restart door', S.offRunning);
  ok(S.since.stateLine === t('On — files can be put back for messages sent since this run of the conversation started with file copies ({time}). A restart of the conversation starts it again; earlier messages rewind the conversation only.', { time: fmt(AT) }) && S.since.door === null && /this run/.test(S.since.stateLine) && /restart/.test(S.since.stateLine),
    '① on and in effect (r5839 (4), the ruling): since THIS RUN of the conversation started with file copies, and a restart starts it again — no promise about any earlier message', S.since);
  ok(S.unmeasured.stateLine.includes('2.1.330') && S.unmeasured.stateLine === t('On — waiting: this Claude version ({version}) has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.', { version: '2.1.330' })
    && S.unmeasuredNoVersion.stateLine === t('On — waiting: this Claude version has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.')
    && S.paired.stateLine === t('On — waiting: the Claude on the paired machine has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.')
    && [S.unmeasured, S.unmeasuredNoVersion, S.paired].every((m) => m.door === null),
    '① on and WAITING for the check, by name: this computer\'s version named (or not yet read), the paired machine\'s Claude — chosen by the machine, never by a missing version', { a: S.unmeasured.stateLine, b: S.unmeasuredNoVersion.stateLine, c: S.paired.stateLine });
  ok(S.notSame.stateLine === t('On — this Claude version ({version}) was checked: with file copies on it sends something different, so VibeSpace starts it without them. Nothing about your files changes.', { version: '2.1.331' })
    && S.notSameAlready.stateLine === t('On — this Claude version ({version}) was checked: it keeps copies of files by itself, without this switch, so the switch is not used with it and files are not put back here. Nothing about your files changes.', { version: '2.1.332' })
    && S.notSameNoEffect.stateLine === t('On — this Claude version ({version}) was checked: with this switch it keeps no copies, so files cannot be put back with it. Nothing about your files changes.', { version: '2.1.333' })
    && S.notSameOther.stateLine === t('On — this Claude version ({version}) was checked, and the switch is not used with it ({verdict}). Nothing about your files changes.', { version: '2.1.334', verdict: 'ODD' })
    && !/something different/.test(S.notSameAlready.stateLine + S.notSameNoEffect.stateLine) && [S.notSame, S.notSameAlready, S.notSameNoEffect, S.notSameOther].every((m) => m.door === null),
    '① each verdict not SAME has its own true sentence (r5839 (3)): DIFFERENT sends something different; ALREADY-ON keeps copies by itself; NO-EFFECT keeps none — the last two never «sends something different»', { a: S.notSameAlready.stateLine, n: S.notSameNoEffect.stateLine });
  ok(S.spansKeeps.stateLine === t('On — files can be put back for messages sent since {time}, across the conversation\'s restarts while file copies stayed on. Earlier messages rewind the conversation only.', { time: fmt(AT - 5000) }) && S.spansKeeps.door === null
    && S.cutKeeps.stateLine === t('On — files can be put back for messages sent since this run of the conversation started with file copies ({time}). An earlier start of it did not keep its copies across restarts, so earlier messages rewind the conversation only.', { time: fmt(AT) })
    && S.offSpans.stateLine === t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since {time}, across its restarts while file copies stayed on.', { time: fmt(AT - 5000) }) && S.offSpans.door === 'restart',
    '① U1b: on a build measured RESUME-KEEPS the row names the chain\'s first start — across the conversation\'s restarts while copies stayed on; a stretch that ended at this start is said where it ends (r6144 (d)); turned off while running, the same span', { a: S.spansKeeps.stateLine, c: S.cutKeeps.stateLine });
  ok(S.spansU1.stateLine === S.since.stateLine && S.spansU1.stateLine === t('On — files can be put back for messages sent since this run of the conversation started with file copies ({time}). A restart of the conversation starts it again; earlier messages rewind the conversation only.', { time: fmt(AT) }),
    '① U1b (r6144 (e)): a build NOT measured RESUME-KEEPS reads U1\'s words byte for byte, whatever its chain says', S.spansU1.stateLine);
  const vp = { version: '2.1.341' };
  ok(S.checkedSame.stateLine === t('On — this Claude version ({version}) has been checked: it takes effect when the conversation next starts; it runs without it now.', vp) && S.checkedSame.door === 'restart'
    && S.checkedDiff.stateLine === t('On — this Claude version ({version}) was checked: with file copies on it sends something different, so VibeSpace starts it without them. Nothing about your files changes.', vp) && S.checkedDiff.door === null,
    '① A CHECK THAT ENDED IS SAID (r5839 (3)): the hub\'s current check of the build a next start runs reads SAME ⇒ «checked: it takes effect when the conversation next starts» WITH the restart door; another verdict ⇒ its own sentence, no door', { same: S.checkedSame, diff: S.checkedDiff.stateLine });
  ok(S.checking.stateLine === t('On — this Claude version ({version}) is being checked with file copies now; until it is checked the conversation runs without them. Nothing about your files changes.', vp)
    && S.queued.stateLine === t('On — this Claude version ({version}) is checked with file copies once another check of it ends; until then the conversation runs without them. Nothing about your files changes.', vp)
    && S.cannotRun.stateLine === t('On — the check of this Claude version ({version}) could not run on this computer; it is tried again at a later start. The conversation runs without file copies.', vp) && !/void/.test(S.cannotRun.stateLine)
    && S.settingOff.stateLine === t('On — the setting «Check a new Claude Code version on this machine» is off, so this Claude version ({version}) is not checked here and the conversation runs without file copies.', vp)
    && S.otherSystem.stateLine === t('On — VibeSpace’s own check of a Claude version does not run on this computer’s system, so this version ({version}) is not checked here and the conversation runs without file copies.', vp)
    && S.unreadable.stateLine === t('On — VibeSpace cannot read its record of Claude version checks right now, so this version ({version}) is not checked yet; the conversation runs without file copies.', vp)
    && S.due.stateLine === t('On — waiting: this Claude version ({version}) has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.', vp)
    && [S.checking, S.queued, S.cannotRun, S.otherSystem, S.unreadable, S.due].every((m) => m.door === null) && S.settingOff.door === 'setting',
    '① what is TRUE NOW, by name: being checked; queued behind another check; a run that could not run (retried at a later start — no code in the words); NOTHING will check it here — the setting off (its door: the setting), a hub of another system; the record unreadable; not checked yet', { cannot: S.cannotRun.stateLine });
  ok(S.runsWithout.stateLine === t('On — it takes effect when the conversation next starts; it runs without it now.') && S.runsWithout.door === 'restart' && W.restartDoorWords() === t('Restart now to apply (Terminate + Resume)'),
    '① on, but this run started without it: «takes effect when it next starts; runs without it now» with the existing restart door\'s words', S.runsWithout);
  const offered = Object.values(S).filter((m) => m.offered);
  const local = t('Claude keeps a copy of each file it is about to edit, in its own folder on this computer. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.');
  const remote = t('Claude keeps a copy of each file it is about to edit, in its own folder on the paired machine. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.');
  ok(offered.length === 28 && offered.every((m) => m.label === t('Rewind files too — keep a copy of each file before the agent edits it') && m.cost === (m === S.paired ? remote : local) && m.where === '~/.claude/file-history' && !/[~/]\.claude/.test(m.cost)),
    '① WHAT IT COSTS is shown under the switch in every offered state, off included — this computer, or the paired machine; the folder\'s path rides the model for the fold, never the face', { n: offered.length });
  ok(W.beforeSwitchConfirmWords(AT, { fmt }) === t('Files can be put back only for messages sent since this run of the conversation started with file copies ({time}). This one rewinds the conversation only.', { time: fmt(AT) })
    && W.beforeSwitchConfirmWords(0, { fmt }) === null && W.beforeSwitchConfirmWords(AT).includes(stampAt(AT)),
    '① the confirm\'s sentence names THIS RUN\'s start (the page\'s own stamp); no time ⇒ no sentence', W.beforeSwitchConfirmWords(AT, { fmt }));
}

// ② THE DICTIONARIES
{
  const lits = [...WSRC.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const press = 'This message was sent before this run of the conversation started with file copies — nothing was put back. Only the conversation can be rewound here.';
  const fold = ['Where Claude keeps them: {path}', 'VibeSpace never removes these copies; Claude itself decides how long they stay.'];
  const chainPress = 'This message was sent before the stretch of runs that kept its file copies — nothing was put back. Only the conversation can be rewound here.';
  const all = [...new Set([...lits, press, chainPress, ...fold])];
  const missing = all.flatMap((k) => [ZH[k] ? null : 'zh: ' + k, JA[k] ? null : 'ja: ' + k]).filter(Boolean);
  const holes = all.flatMap((k) => [...(k.match(/\{\w+\}/g) || [])].flatMap((p) => [String(ZH[k] || '').includes(p) ? null : 'zh ' + p + ': ' + k, String(JA[k] || '').includes(p) ? null : 'ja ' + p + ': ' + k])).filter(Boolean);
  ok(all.length === 33 && !missing.length && !holes.length, `② every sentence of the switch (${all.length}) and the press's refusal stands in zh and in ja, with its {params}`, { missing, holes });
}

// ③ THE CONFIRM through the view's real road (the U3 block, lifted)
const said = [];
const FROM = "  // ── B-437e U3: THE FILES TIER's PAGE", TO = '  // Fork a new session from a specific assistant message (the chat fork button).';
const liftView = (src) => {
  const a = src.indexOf(FROM), b = src.indexOf(TO, a + 1);
  if (a < 0 || b < 0) throw new Error('lift: the U3 block … the fork comment not found in src/lib/chat-view.js');
  const deps = { backendFeatureCaps: (b2) => ({ checkpoints: caps.capsOf(b2).checkpoints }), rewindPointOf: door.rewindPointOf, newestSeenOf: door.newestSeenOf, inSaidOrder: door.inSaidOrder, isSummary: door.isSummary, rewindPlanOf: door.rewindPlanOf, t,
    REWIND_LIFE_MS: door.REWIND_LIFE_MS, REWIND_REQUEST_PREFIX: door.REWIND_REQUEST_PREFIX, setTimeout: () => 0, clearTimeout: () => { }, openClock: () => 0, REWIND_FILES_ASK_MS: 20000,
    showToast: (m, o) => { said.push([m, o && o.type]); return { remove() { } }; },
    showConfirmDialog: (o) => { said.push(['confirm', o]); return Promise.resolve(false); },
    confirmModel: RW.confirmModel, beforeSwitchConfirmWords: W.beforeSwitchConfirmWords, beforeChainConfirmWords: W.beforeChainConfirmWords };
  const names = Object.keys(deps);
  return new Function(...names, `return class { ${src.slice(a, b)} }`)(...names.map((k) => deps[k]));
};
const U = (n) => `e2e00000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const person = { id: 'p1', role: 'user', uuid: U(31), content: [{ type: 'text', text: 'ask' }] };
const convo = [person, { id: 'a1', role: 'assistant', uuid: U(33), content: [] }, { id: 'p2', role: 'user', uuid: U(34), content: [{ type: 'text', text: 'two' }] }];
const tick = () => new Promise((res) => setTimeout(res, 0));
const confirmWith = async (V, filesAnswer) => {
  const reqs = []; said.length = 0;
  const v = new V();
  Object.assign(v, { sessionId: 'sess-1', _readOnly: false, _disposed: false, _messages: convo, _fileCheckpoints: true,
    _chatInput: { isStreaming: false }, _getSessionIds: () => ({ backend: 'claude' }), _sayRewindRefusal: (r) => said.push(['refusal', r]),
    ws: { connected: true, request: (msg, match, opts) => { reqs.push({ msg, match, opts }); return () => { }; } } });
  v._rewindFromMessage(person); await tick();
  const one = reqs.find((q) => q.msg.type === 'rewind' && q.msg.dryRun === true), fq = reqs.find((q) => q.msg.type === 'rewind-files');
  if (!one || !fq) return { reqs, conf: null };
  one.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: one.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false });
  fq.match({ type: 'rewind-files-result', sessionId: 'sess-1', reqId: fq.msg.reqId, ...filesAnswer }); await tick(); await tick(); await tick();
  const c = said.find((x) => x[0] === 'confirm');
  return { reqs, conf: c ? c[1] : null };
};
const plain = { ok: true, choices: ['conversation'], default: 'conversation', files: [], plus: 0, minus: 0 };
const today = t('This message and everything after it are taken back — {n} turns. This cannot be undone, and the agent will no longer remember them. Files on disk are not rolled back: whatever the agent changed stays as it is now.', { n: 2 });
{
  const V = liftView(VSRC);
  const a = await confirmWith(V, { ...plain, said: 'before-switch', from: AT });
  ok(!!a.conf && !a.conf.extra && a.conf.message === today + ' ' + W.beforeSwitchConfirmWords(AT) && a.conf.title === t('Rewind to before this message?'),
    '③ the hub\'s dry answer «before-switch»: today\'s confirm, the conversation only, with ONE sentence naming the start\'s time — what changes on disk is said (nothing)', a.conf && a.conf.message);
  const ch = await confirmWith(V, { ...plain, said: 'before-chain', from: AT - 5000 });
  ok(!!ch.conf && !ch.conf.extra && ch.conf.message === today + ' ' + W.beforeChainConfirmWords(AT - 5000) && W.beforeChainConfirmWords(AT - 5000, { fmt }) === t('Files can be put back only for messages sent since {time}, across the conversation\'s restarts while file copies stayed on. This one rewinds the conversation only.', { time: fmt(AT - 5000) }),
    '③ U1b: the hub\'s dry answer «before-chain»: the conversation only, with ONE sentence naming the chain\'s first start — exactly the span the door judged (r6144 (c))', ch.conf && ch.conf.message);
  const b = await confirmWith(V, plain);
  ok(!!b.conf && !b.conf.extra && b.conf.message === today, '③ a conversation-only answer without it: today\'s confirm word for word', b.conf && b.conf.message);
}

// ④ THE PRESS's refusal
ok(RW.pressRefusalWords('before-chain') === t('This message was sent before the stretch of runs that kept its file copies — nothing was put back. Only the conversation can be rewound here.'), '④ U1b: a press on a message from before the chain\'s first start: refused by name `before-chain`, in words', RW.pressRefusalWords('before-chain'));
ok(RW.pressRefusalWords('before-switch') === t('This message was sent before this run of the conversation started with file copies — nothing was put back. Only the conversation can be rewound here.'),
  '④ a files press on a message from before THIS RUN started with copies: refused by name `before-switch`, in words', RW.pressRefusalWords('before-switch'));

// ⑤ THE SECTION
{
  const sec = PSRC.indexOf("section(t('Rewinding files'))"), steps = PSRC.indexOf("section(t('Agent steps'))"), end = PSRC.indexOf('    body.scrollTop = keepTop;\n  };\n\n  render();');
  const block = sec > 0 && end > sec ? PSRC.slice(sec, end) : '';
  const after = steps > 0 ? PSRC.slice(steps + 1, end) : '';
  ok(steps > 0 && sec > steps && end > sec && (after.match(/section\(t\(/g) || []).length === 1,
    '⑤ «Rewinding files» is the LAST section of the conversation\'s settings, after «Agent steps» (no section after it)', { sec, steps, end });
  ok(block.includes("filesSwitchModel({ s, want: cfgNow().fileCheckpoints === true, rewind: backendFeatureCaps(s.backend || 'claude').checkpoints })") && block.includes("fileCheckpoints: cb.checked || undefined")
    && block.includes("sidebar.setSessionConfig?.(s, { ...(sidebar.getSessionConfig?.(s) || {}), fileCheckpoints: cb.checked || undefined })") && !/disabled/.test(block),
    '⑤ the box is the session config\'s own `fileCheckpoints`: written on or absent (never a stored false); the harness judged by the rewind door\'s declared row; nothing greyed', block.length);
  ok(block.includes("if (!fm.offered) line(fm.why);") && block.includes("line(fm.cost);") && block.includes("techFold([t('Where Claude keeps them: {path}', { path: fm.where }), t('VibeSpace never removes these copies; Claude itself decides how long they stay.')])") && block.includes("where.querySelector('.tech-fold-line')?.classList.add('tech-fold-path')") && block.includes("line(fm.stateLine, 'session-props-files-state');")
    && block.includes("const rb = textBtn(restartDoorWords(), () => app.restartConversationInPlace(s)); rb.prepend(uiIcon('refresh', 12)); fcSec.appendChild(rb);") && !/⟳/.test(block)
    && block.includes("if (fm.door === 'setting') fcSec.appendChild(needLine({ words: fm.stateLine, tone: 'off', doors: [settingsDoor(app, 'accounts.cliSelfMeasure', { label: t('Turn on…') })] }));"),
    '⑤ not offered ⇒ the one sentence; offered ⇒ the box, what it costs (who clears the copies in the fold), the state line, and the restart door = the existing restart in place, with the tree\'s own icon (no glyph)', block.length);
  ok(PSRC.includes("import { switchModel as filesSwitchModel, restartDoorWords } from './file-checkpoints-words.js';") && RWSRC.includes("  'before-switch': t("),
    '⑤ the section draws the words module\'s model; the press words carry before-switch');
}

// ⑥ THE MERGE (r5967's must): Session Properties reads its row from the side bar's merged list (session-props findSession ⇒
// sidebar._allSessions), and the merge carries from the hub's rows only the facts of LIVE_SESSION_FACTS — the REAL table and the
// REAL _merge, lifted out of src/lib/sidebar.js, over hub rows as server.js publishes them; then the page's model reads that row
{
  const SB = fs.readFileSync(path.join(REPO, 'src/lib/sidebar.js'), 'utf8');
  const liftMerge = (src) => {
    const tA = src.indexOf('const LIVE_SESSION_FACTS = Object.freeze({'), tB = src.indexOf('/** The render-gate projection of one row', tA);
    const mA = src.indexOf('\n  _merge() {'), END = '\n    this._allSessions = unified;\n  }', mB = src.indexOf(END, mA);
    if (tA < 0 || tB < 0 || mA < 0 || mB < 0) throw new Error('lift: the live-facts table or _merge not found in src/lib/sidebar.js');
    return new Function('getSessionKey', 'isSignInRow', 'namedRow', 'rowTitle', `${src.slice(tA, tB)}\nreturn class { ${src.slice(mA, mB + END.length)} }`)((s) => `${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`, () => false, namedRow, rowTitle);
  };
  const merged = (Lifted) => {
    const sb = new Lifted();
    // a conversation the discovery lists (stopped on disk, live on the hub) and one only the hub knows yet (the unmatched branch)
    sb._systemSessions = [{ backend: 'claude', backendSessionId: U(41), sessionId: U(41), status: 'stopped', cwd: '/w/a' }];
    sb._webuiSessions = [
      { id: 'w41', backend: 'claude', backendSessionId: U(41), mode: 'chat', fileCheckpoints: { on: true, at: AT, why: null, verdict: 'SAME', version: '2.1.322' } },
      { id: 'w42', backend: 'claude', backendSessionId: U(42), mode: 'chat', cwd: '/w/b', fileCheckpoints: { on: false, at: AT, why: 'unmeasured', verdict: null, version: '2.1.350', check: { state: 'measured', verdict: 'SAME', reason: null, cli: '2.1.350' } } },
    ];
    sb._merge();
    const row = (id) => sb._allSessions.find((r) => r.webuiId === id) || null;
    return { on: row('w41'), checked: row('w42') };
  };
  const m = merged(liftMerge(SB));
  const onM = m.on ? W.switchModel({ s: m.on, want: true, rewind: rowOf('claude'), fmt }) : null, chM = m.checked ? W.switchModel({ s: m.checked, want: true, rewind: rowOf('claude'), fmt }) : null;
  ok(!!m.on && !!m.on.fileCheckpoints && m.on.fileCheckpoints.on === true && m.on.fileCheckpoints.at === AT && m.on.status === 'live'
    && onM.stateLine === t('On — files can be put back for messages sent since this run of the conversation started with file copies ({time}). A restart of the conversation starts it again; earlier messages rewind the conversation only.', { time: fmt(AT) }) && onM.door === null,
    '⑥ THE MERGE: a hub row whose start had file copies reaches the row Session Properties reads — «since this run …», no restart door (the real live-facts table, the real _merge)', { fact: m.on && m.on.fileCheckpoints, line: onM && onM.stateLine });
  ok(!!m.checked && !!m.checked.fileCheckpoints && m.checked.fileCheckpoints.check && m.checked.fileCheckpoints.check.verdict === 'SAME'
    && chM.stateLine === t('On — this Claude version ({version}) has been checked: it takes effect when the conversation next starts; it runs without it now.', { version: '2.1.350' }) && chM.door === 'restart',
    '⑥ THE MERGE: a hub row of a start that was not measured, whose check ended SAME, reaches it too — «has been checked», the restart door', { fact: m.checked && m.checked.fileCheckpoints, line: chM && chM.stateLine });
  const ROW = "  fileCheckpoints: { digest: null },   // B-437e U1 (r5967): the files fact — CARRIED-ONLY: Session Properties reads the merged row and redraws on every active-sessions frame; no card draws it\n";
  const r = merged(liftMerge(anchored(SB, ROW, '', 'the live-facts table\'s files row')));
  const rM = r.on ? W.switchModel({ s: r.on, want: true, rewind: rowOf('claude'), fmt }) : null;
  ok(!!r.on && (r.on.fileCheckpoints === undefined || r.on.fileCheckpoints === null) && rM && rM.door === 'restart' && !/this run/.test(rM.stateLine),
    'RED CONTROL: the table without that row — the merged row holds no files fact, and Properties says «it takes effect when the conversation next starts» with its door over a run that has copies (the legs above are red on it)', { fact: r.on && r.on.fileCheckpoints, line: rM && rM.stateLine });
}

// RED CONTROLS
{
  const M1 = await wordsWith("    if (live && f && f.on === true && Number(f.at) > 0) return { ...base, stateLine: t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since this run of the conversation started with file copies ({time}).', { time: fmt(Number(f.at)) }), door: 'restart' };\n", '', 'the off-while-running branch');
  const r1 = states(M1).offRunning;
  ok(r1.stateLine === t('Off — «Rewind to here» puts back the conversation only.') && r1.door === null, 'RED CONTROL: the off-while-running branch gone ⇒ a run that still keeps copies reads «conversation only» (① catches it)', r1);
  const M2 = await wordsWith("(mode && mode !== 'chat')", 'false', 'the mode check');
  const r2 = states(M2).terminal;
  ok(r2.offered === true, 'RED CONTROL: the mode check gone ⇒ a terminal conversation is offered the box (① catches it)', r2);
  const M4 = await wordsWith("  if (c.state === 'measured' && c.verdict === 'SAME') return", "  if (false) return", 'the checked branch');
  const r4 = states(M4).checkedSame;
  ok(r4.door === null && !/has been checked/.test(r4.stateLine), 'RED CONTROL: the checked branch gone ⇒ a build the hub has checked SAME loses its sentence and its restart door (① catches it)', r4);
  const V3 = liftView(anchored(VSRC, "message: this._confirmText(beforeSwitch ? body + ' ' + beforeSwitch : body, said),", 'message: this._confirmText(body, said),', 'the confirm\'s sentence'));
  const r3 = await confirmWith(V3, { ...plain, said: 'before-switch', from: AT });
  ok(!!r3.conf && r3.conf.message === today, 'RED CONTROL: the confirm\'s sentence gone ⇒ a before-switch message reads today\'s words alone (③ catches it)', r3.conf && r3.conf.message);
}

console.log('U1b (主开发 r6228 (e)): the page\'s copy of the span judge is the door\'s own, over every shape of fact');
{
  const RFJ = (await import('node:module')).createRequire(import.meta.url)(path.join(REPO, 'src/rewind-files.js'));
  const A = 1795900000000, base = { on: true, at: A, resume: 'RESUME-KEEPS', firstAt: A - 5000 };
  const facts = [base, { ...base, on: false }, { ...base, resume: null }, { ...base, resume: 'RESUME-LOSES' }, { ...base, firstAt: A }, { ...base, firstAt: A + 1 }, { ...base, firstAt: null }, { ...base, firstAt: 'x' }, { ...base, firstAt: 0 }, { ...base, at: null }, { ...base, at: 'y' }, { ...base, firstAt: String(A - 5000) }, null, {}];
  const differ = facts.filter((f) => W.spansOf(f) !== RFJ.spansRestarts(f) || (W.spansOf(f) && Number(f.firstAt) !== RFJ.filesFrom(f)));
  ok(differ.length === 0 && W.spansOf(base) === true, 'the page\'s spansOf and the door\'s spansRestarts / filesFrom agree on every fact (the chain spans, U1, LOSES, off, at the start, after it, none, malformed, empty) — one judge, two copies held together', differ);
}

report();
