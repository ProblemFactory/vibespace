// file-checkpoints-words.js — row B-437e U1, THE FILES SWITCH's WORDS (the owner's A, 2026-11-28 — 主开发 r5719 / r5725: the ten lines
// accepted as written; the round's cure r5839; lane lg-rewind). PURE (no DOM, no socket): what Session Properties' last section
// «Rewinding files» says — the switch, what it costs (always shown), the one state line, the door — and the confirm's / the press's
// before-switch sentences. src/lib/session-props.js draws exactly this; scripts/test-file-checkpoints-page.mjs reads every sentence
// without a browser.
//   A CONVERSATION THAT NEVER TOUCHED IT reads «Off» and behaves as at 2.369.423 (its config holds no `fileCheckpoints`).
//   NOTHING IS GREYED: where the switch cannot act (not a Claude chat) there is no checkbox, one sentence why; where it waits, the
//   state line says for what by name — and what is true NOW: a check that ended is said (r5839 (3), the hub's current check rides
//   the row's fact as `check`).
//   «SINCE» IS THIS RUN's (r5839 (4), the coordinator's ruling): every start of the CLI starts the copies again, so each sentence
//   that names the time says it is since THIS RUN of the conversation started with file copies, and that a restart starts it again.
import { t } from './i18n.js';
import { stampAt } from './page-time.js';

/** a verdict that is not SAME → its own true sentence (ALREADY-ON and NO-EFFECT do not mean the build sends anything different) */
function verdictWords(verdict, version) {
  const v = version || '?';
  if (verdict === 'DIFFERENT') return t('On — this Claude version ({version}) was checked: with file copies on it sends something different, so VibeSpace starts it without them. Nothing about your files changes.', { version: v });
  if (verdict === 'ALREADY-ON') return t('On — this Claude version ({version}) was checked: it keeps copies of files by itself, without this switch, so the switch is not used with it and files are not put back here. Nothing about your files changes.', { version: v });
  if (verdict === 'NO-EFFECT') return t('On — this Claude version ({version}) was checked: with this switch it keeps no copies, so files cannot be put back with it. Nothing about your files changes.', { version: v });
  return t('On — this Claude version ({version}) was checked, and the switch is not used with it ({verdict}). Nothing about your files changes.', { version: v, verdict: verdict || '?' });
}

/** a start that found its build unmeasured → the words of the hub's CURRENT check of the build a next start runs (`check`, one
 *  computation on the hub: accounts.ckptCaps) → {stateLine, door} */
function checkWords(f, check) {
  const c = check && typeof check === 'object' ? check : {};
  const version = c.cli || f.version || null, vp = { version: version || '?' };
  if (c.state === 'measured' && c.verdict === 'SAME') return { stateLine: t('On — this Claude version ({version}) has been checked: it takes effect when the conversation next starts; it runs without it now.', vp), door: 'restart' };
  if (c.state === 'measured' && c.verdict) return { stateLine: verdictWords(c.verdict, version), door: null };
  if (c.state === 'checking') return { stateLine: t('On — this Claude version ({version}) is being checked with file copies now; until it is checked the conversation runs without them. Nothing about your files changes.', vp), door: null };
  if (c.state === 'queued') return { stateLine: t('On — this Claude version ({version}) is checked with file copies once another check of it ends; until then the conversation runs without them. Nothing about your files changes.', vp), door: null };
  if (c.state === 'cannot-run') return { stateLine: t('On — the check of this Claude version ({version}) could not run on this computer; it is tried again at a later start. The conversation runs without file copies.', vp), door: null };   // no code in words a person reads (r5967 (b)): the reason stays the hub's record
  if (c.state === 'setting-off') return { stateLine: t('On — the setting «Check a new Claude Code version on this machine» is off, so this Claude version ({version}) is not checked here and the conversation runs without file copies.', vp), door: 'setting' };   // the setting that decides, one press away (src/ui-needs.js files-check-off)
  if (c.state === 'other-system') return { stateLine: t('On — VibeSpace’s own check of a Claude version does not run on this computer’s system, so this version ({version}) is not checked here and the conversation runs without file copies.', vp), door: null };
  if (c.state === 'unreadable') return { stateLine: t('On — VibeSpace cannot read its record of Claude version checks right now, so this version ({version}) is not checked yet; the conversation runs without file copies.', vp), door: null };
  return { stateLine: version
    ? t('On — waiting: this Claude version ({version}) has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.', { version })
    : t('On — waiting: this Claude version has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.'), door: null };
}

/** the conversation's own facts → the section's model {offered, why?, label, cost, where, stateLine, door} (stateLine: words, never a code)
 *  `s` = the row (backend, webuiMode/mode, status, host, webuiId, fileCheckpoints = the hub's fact {on, at, why, verdict, version,
 *  check?} | null), `want` = its own switch (the session config's `fileCheckpoints === true`),
 *  `rewind` = the rewind door's DECLARED row for its harness (the caller's backendFeatureCaps(backend).checkpoints — every rewind
 *  surface gates on that row, never on a backend id) */
export function switchModel({ s = {}, want = false, rewind = null, fmt = (ms) => stampAt(ms) } = {}) {
  // the mode a row carries (a live row always; a stopped one may carry none — its resume opens in chat by default, and the hub
  // judges the start: a start that is not a chat records why, and the page then says this same sentence)
  // a harness with no in-place rewind has no files switch; the hub's start fact names one whose rewind has none (not-offered)
  const live = s.status === 'live' && !!s.webuiId, mode = s.webuiMode || s.mode || (live ? 'terminal' : null);
  const f = s.fileCheckpoints && typeof s.fileCheckpoints === 'object' ? s.fileCheckpoints : null;
  // …and so has one that goes back by TURN: the files road names a message by the id its CLI knows (src/rewind-files.js: not-offered there)
  if (!(rewind && rewind.conversation === true && rewind.granularity === 'message') || (mode && mode !== 'chat') || (f && f.why === 'not-offered')) return { offered: false, why: t('Only Claude chat conversations can rewind files.') };
  const remote = !!s.host;
  const cost = remote
    ? t('Claude keeps a copy of each file it is about to edit, in its own folder on the paired machine. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.')
    : t('Claude keeps a copy of each file it is about to edit, in its own folder on this computer. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.');
  // the folder itself is a path: it is said in the section's «Technical details» fold (src/lib/plain-words.js techFold), never in the face
  const base = { offered: true, label: t('Rewind files too — keep a copy of each file before the agent edits it'), cost, where: '~/.claude/file-history', door: null };
  // row B-437e U1b: the span the files door judges (spansOf below — pinned against src/rewind-files.js spansRestarts, r6228 (e)): the
  // chain's first start when it spans restarts on a build measured RESUME-KEEPS; every other build reads U1's words byte for byte (r6144 (e))
  const spans = spansOf(f);
  if (want !== true) {
    if (live && spans) return { ...base, stateLine: t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since {time}, across its restarts while file copies stayed on.', { time: fmt(Number(f.firstAt)) }), door: 'restart' };
    // turned off while this run still keeps copies (it started with them on): the run keeps them until its next start
    if (live && f && f.on === true && Number(f.at) > 0) return { ...base, stateLine: t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since this run of the conversation started with file copies ({time}).', { time: fmt(Number(f.at)) }), door: 'restart' };
    return { ...base, stateLine: t('Off — «Rewind to here» puts back the conversation only.') };
  }
  if (!live) return { ...base, stateLine: t('On — it takes effect when the conversation next starts.') };
  if (spans) return { ...base, stateLine: t('On — files can be put back for messages sent since {time}, across the conversation\'s restarts while file copies stayed on. Earlier messages rewind the conversation only.', { time: fmt(Number(f.firstAt)) }) };   // U1b: since the chain's first start — r6144 (d)
  if (f && f.on === true && Number(f.at) > 0 && f.resume === 'RESUME-KEEPS' && f.cut === true) return { ...base, stateLine: t('On — files can be put back for messages sent since this run of the conversation started with file copies ({time}). An earlier start of it did not keep its copies across restarts, so earlier messages rewind the conversation only.', { time: fmt(Number(f.at)) }) };   // U1b: a stretch ended at this start — said where it ends
  if (f && f.on === true && Number(f.at) > 0) return { ...base, stateLine: t('On — files can be put back for messages sent since this run of the conversation started with file copies ({time}). A restart of the conversation starts it again; earlier messages rewind the conversation only.', { time: fmt(Number(f.at)) }) };
  if (f && f.why === 'unmeasured') {
    // a paired machine's Claude is never checked by this hub: its own sentence; a local build is told the hub's CURRENT check
    if (remote) return { ...base, stateLine: t('On — waiting: the Claude on the paired machine has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.') };
    return { ...base, ...checkWords(f, f.check) };
  }
  if (f && f.why === 'not-same') return { ...base, stateLine: verdictWords(f.verdict, f.version) };
  // on, but this run started without it (it was turned on after the start, or the start could not read it): its next start applies it
  return { ...base, stateLine: t('On — it takes effect when the conversation next starts; it runs without it now.'), door: 'restart' };
}

/** row B-437e U1b (r6228 (e)): the page's copy of the door's one judge (src/rewind-files.js spansRestarts / filesFrom) — the same three
 *  facts; a leg compares the two over every shape of fact (scripts/test-file-checkpoints-page.mjs) */
export function spansOf(f) { return !!f && f.on === true && f.resume === 'RESUME-KEEPS' && Number(f.firstAt) > 0 && Number(f.firstAt) < Number(f.at); }
/** the door's words (the existing restart in place — chat-view's restartConversationInPlace) */
export const restartDoorWords = () => t('Restart now to apply (Terminate + Resume)');

/** row B-437e U1b: the confirm's sentence for a message sent before the chain's first start (`from` = the door's filesFrom) */
export function beforeChainConfirmWords(from, { fmt = (ms) => stampAt(ms) } = {}) {
  return Number(from) > 0 ? t('Files can be put back only for messages sent since {time}, across the conversation\'s restarts while file copies stayed on. This one rewinds the conversation only.', { time: fmt(Number(from)) }) : null;
}
/** the confirm's sentence for a message sent before THIS RUN started with file copies (`from` = this run's start) */
export function beforeSwitchConfirmWords(from, { fmt = (ms) => stampAt(ms) } = {}) {
  return Number(from) > 0
    ? t('Files can be put back only for messages sent since this run of the conversation started with file copies ({time}). This one rewinds the conversation only.', { time: fmt(Number(from)) })
    : null;
}
