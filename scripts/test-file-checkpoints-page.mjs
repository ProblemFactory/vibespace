#!/usr/bin/env node
// test-file-checkpoints-page (fast, in-process — row B-437e U1, THE FILES SWITCH's PAGE; lane lg-rewind 2026-11-28, 主开发 r5719 /
// r5725: the ten lines accepted as written):
//   ① THE WORDS (src/lib/file-checkpoints-words.js, PURE) over every state: a conversation that is not a Claude chat — no box, one
//      sentence; a stopped row with no mode offered (its resume opens in chat); off; on before a start; on since {time}; on and
//      waiting for the check (this computer with / without its version; the paired machine); a verdict not SAME named; on but this
//      run started without it (the restart door); off while this run still keeps copies (the restart door); what it costs, always
//   ② THE DICTIONARIES: every sentence of the words module, and the press's before-switch refusal, in zh and in ja
//   ③ THE CONFIRM (src/lib/chat-view.js's U3 block, lifted over stand-ins, its real press road): the hub's dry answer
//      «before-switch» ⇒ today's confirm, the conversation only, with the one sentence naming the start's time; a conversation-only
//      answer without it ⇒ today's confirm word for word
//   ④ THE PRESS's refusal `before-switch` in words (src/lib/rewind-files-words.js)
//   ⑤ THE SECTION (src/lib/session-props.js): the LAST of the conversation's settings, after «Agent steps»; the box writes on or
//      absent (never a stored false), nothing greyed, the restart door is the existing restart in place
//   RED CONTROLS (anchored copies): the off-while-running branch gone; the mode check gone; the confirm's sentence gone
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
};
};

// ① THE WORDS
{
  const S = states(W);
  const none = ['codex', 'opencode', 'terminal', 'liveNoMode', 'notOffered'];
  ok(none.every((k) => S[k].offered === false && S[k].why === t('Only Claude chat conversations can rewind files.') && !('label' in S[k]) && !('door' in S[k])),
    '① where it cannot act — a harness whose DECLARED rewind row has no in-place rewind (codex, opencode), a terminal (a live row is one unless it says chat), a start the hub found without a files switch (not-offered) — NO box, one sentence why, nothing greyed', Object.fromEntries(none.map((k) => [k, S[k]])));
  ok(S.stoppedNoMode.offered === true && S.beforeStart.state === t('On — it takes effect when the conversation next starts.') && S.beforeStart.door === null,
    '① a stopped Claude row that carries no mode is offered (its resume opens in chat; the hub judges the start) — on before a start: «takes effect when it next starts», no door', S.beforeStart);
  const offWords = t('Off — «Rewind to here» puts back the conversation only.');
  ok(S.off.state === offWords && S.untouched.state === offWords && S.off.door === null && S.offStoppedHadIt.state === offWords,
    '① off — and a conversation that never touched the switch reads the same «Off» (no stored value changes its meaning)', { off: S.off.state, untouched: S.untouched.state });
  ok(S.offRunning.state === t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since {time}.', { time: fmt(AT) }) && S.offRunning.door === 'restart',
    '① turned off while THIS run still keeps copies (it started with them on): says the run keeps them until its next start, since its time, with the restart door', S.offRunning);
  ok(S.since.state === t('On since {time} — files can be put back for messages sent from then on. Earlier messages rewind the conversation only.', { time: fmt(AT) }) && S.since.door === null,
    '① on and in effect: «On since {time}», no promise about any earlier message', S.since);
  ok(S.unmeasured.state.includes('2.1.330') && S.unmeasured.state === t('On — waiting: this Claude version ({version}) has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.', { version: '2.1.330' })
    && S.unmeasuredNoVersion.state === t('On — waiting: this Claude version has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.')
    && S.paired.state === t('On — waiting: the Claude on the paired machine has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.')
    && [S.unmeasured, S.unmeasuredNoVersion, S.paired].every((m) => m.door === null),
    '① on and WAITING for the check, by name: this computer\'s version named (or not yet read), the paired machine\'s Claude — chosen by the machine, never by a missing version', { a: S.unmeasured.state, b: S.unmeasuredNoVersion.state, c: S.paired.state });
  ok(S.notSame.state.includes('2.1.331') && S.notSame.state.includes('DIFFERENT') && S.notSame.door === null,
    '① a verdict not SAME: still waiting, the version and the verdict named', S.notSame);
  ok(S.runsWithout.state === t('On — it takes effect when the conversation next starts; it runs without it now.') && S.runsWithout.door === 'restart' && W.restartDoorWords() === t('Restart now to apply (Terminate + Resume)'),
    '① on, but this run started without it: «takes effect when it next starts; runs without it now» with the existing restart door\'s words', S.runsWithout);
  const offered = Object.values(S).filter((m) => m.offered);
  const local = t('Claude keeps a copy of each file it is about to edit, in its own folder on this computer. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.');
  const remote = t('Claude keeps a copy of each file it is about to edit, in its own folder on the paired machine. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.');
  ok(offered.length === 12 && offered.every((m) => m.label === t('Rewind files too — keep a copy of each file before the agent edits it') && m.cost === (m === S.paired ? remote : local) && m.where === '~/.claude/file-history' && !/[~/]\.claude/.test(m.cost)),
    '① WHAT IT COSTS is shown under the switch in every offered state, off included — this computer, or the paired machine; the folder\'s path rides the model for the fold, never the face', { n: offered.length });
  ok(W.beforeSwitchConfirmWords(AT, { fmt }) === t('Files can be put back only for messages sent after rewinding files took effect ({time}). This one rewinds the conversation only.', { time: fmt(AT) })
    && W.beforeSwitchConfirmWords(0, { fmt }) === null && W.beforeSwitchConfirmWords(AT).includes(stampAt(AT)),
    '① the confirm\'s sentence names the start\'s time (the page\'s own stamp); no time ⇒ no sentence', W.beforeSwitchConfirmWords(AT, { fmt }));
}

// ② THE DICTIONARIES
{
  const lits = [...WSRC.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const press = 'This message was sent before rewinding files took effect — nothing was put back. Only the conversation can be rewound here.';
  const fold = 'Where Claude keeps them: {path}';
  const all = [...new Set([...lits, press, fold])];
  const missing = all.flatMap((k) => [ZH[k] ? null : 'zh: ' + k, JA[k] ? null : 'ja: ' + k]).filter(Boolean);
  const holes = all.flatMap((k) => [...(k.match(/\{\w+\}/g) || [])].flatMap((p) => [String(ZH[k] || '').includes(p) ? null : 'zh ' + p + ': ' + k, String(JA[k] || '').includes(p) ? null : 'ja ' + p + ': ' + k])).filter(Boolean);
  ok(all.length === 17 && !missing.length && !holes.length, `② every sentence of the switch (${all.length}) and the press's refusal stands in zh and in ja, with its {params}`, { missing, holes });
}

// ③ THE CONFIRM through the view's real road (the U3 block, lifted)
const said = [];
const FROM = "  // ── B-437e U3: THE FILES TIER's PAGE", TO = '  // Fork a new session from a specific assistant message (the chat fork button).';
const liftView = (src) => {
  const a = src.indexOf(FROM), b = src.indexOf(TO, a + 1);
  if (a < 0 || b < 0) throw new Error('lift: the U3 block … the fork comment not found in src/lib/chat-view.js');
  const deps = { backendFeatureCaps: (b2) => ({ checkpoints: caps.capsOf(b2).checkpoints }), rewindPointOf: door.rewindPointOf, rewindPlanOf: door.rewindPlanOf, t,
    REWIND_LIFE_MS: door.REWIND_LIFE_MS, REWIND_REQUEST_PREFIX: door.REWIND_REQUEST_PREFIX, setTimeout: () => 0, clearTimeout: () => { }, openClock: () => 0, REWIND_FILES_ASK_MS: 20000,
    showToast: (m, o) => { said.push([m, o && o.type]); return { remove() { } }; },
    showConfirmDialog: (o) => { said.push(['confirm', o]); return Promise.resolve(false); },
    confirmModel: RW.confirmModel, beforeSwitchConfirmWords: W.beforeSwitchConfirmWords };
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
const today = t('This message and everything after it are taken back — {n} turns. The agent will no longer remember them. Files on disk are not rolled back: whatever the agent changed stays as it is now.', { n: 2 });
{
  const V = liftView(VSRC);
  const a = await confirmWith(V, { ...plain, said: 'before-switch', from: AT });
  ok(!!a.conf && !a.conf.extra && a.conf.message === today + ' ' + W.beforeSwitchConfirmWords(AT) && a.conf.title === t('Rewind to before this message?'),
    '③ the hub\'s dry answer «before-switch»: today\'s confirm, the conversation only, with ONE sentence naming the start\'s time — what changes on disk is said (nothing)', a.conf && a.conf.message);
  const b = await confirmWith(V, plain);
  ok(!!b.conf && !b.conf.extra && b.conf.message === today, '③ a conversation-only answer without it: today\'s confirm word for word', b.conf && b.conf.message);
}

// ④ THE PRESS's refusal
ok(RW.pressRefusalWords('before-switch') === t('This message was sent before rewinding files took effect — nothing was put back. Only the conversation can be rewound here.'),
  '④ a files press on a message from before the switch: refused by name `before-switch`, in words', RW.pressRefusalWords('before-switch'));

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
  ok(block.includes("if (!fm.offered) line(fm.why);") && block.includes("line(fm.cost);") && block.includes("techFold([t('Where Claude keeps them: {path}', { path: fm.where })], { mono: true })") && block.includes("line(fm.state, 'session-props-files-state');")
    && block.includes("if (fm.door === 'restart' && typeof app.restartConversationInPlace === 'function') fcSec.appendChild(textBtn('⟳ ' + restartDoorWords(), () => app.restartConversationInPlace(s)));"),
    '⑤ not offered ⇒ the one sentence; offered ⇒ the box, what it costs, the state line, and the restart door = the existing restart in place', block.length);
  ok(PSRC.includes("import { switchModel as filesSwitchModel, restartDoorWords } from './file-checkpoints-words.js';") && RWSRC.includes("  'before-switch': t("),
    '⑤ the section draws the words module\'s model; the press words carry before-switch');
}

// RED CONTROLS
{
  const M1 = await wordsWith("    if (live && f && f.on === true && Number(f.at) > 0) return { ...base, state: t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since {time}.', { time: fmt(Number(f.at)) }), door: 'restart' };\n", '', 'the off-while-running branch');
  const r1 = states(M1).offRunning;
  ok(r1.state === t('Off — «Rewind to here» puts back the conversation only.') && r1.door === null, 'RED CONTROL: the off-while-running branch gone ⇒ a run that still keeps copies reads «conversation only» (① catches it)', r1);
  const M2 = await wordsWith("(mode && mode !== 'chat')", 'false', 'the mode check');
  const r2 = states(M2).terminal;
  ok(r2.offered === true, 'RED CONTROL: the mode check gone ⇒ a terminal conversation is offered the box (① catches it)', r2);
  const V3 = liftView(anchored(VSRC, "message: beforeSwitch ? body + ' ' + beforeSwitch : body,", 'message: body,', 'the confirm\'s sentence'));
  const r3 = await confirmWith(V3, { ...plain, said: 'before-switch', from: AT });
  ok(!!r3.conf && r3.conf.message === today, 'RED CONTROL: the confirm\'s sentence gone ⇒ a before-switch message reads today\'s words alone (③ catches it)', r3.conf && r3.conf.message);
}

report();
