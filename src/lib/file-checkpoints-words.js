// file-checkpoints-words.js — row B-437e U1, THE FILES SWITCH's WORDS (the owner's A, 2026-11-28 — 主开发 r5719 / r5725: the ten lines
// accepted as written; lane lg-rewind). PURE (no DOM, no socket): what Session Properties' last section «Rewinding files» says — the
// switch, what it costs (always shown), the one state line of four, the door — and the confirm's / the press's before-switch
// sentences. src/lib/session-props.js draws exactly this; scripts/test-file-checkpoints-page.mjs reads every sentence without a browser.
//   A CONVERSATION THAT NEVER TOUCHED IT reads «Off» and behaves as at 2.369.423 (its config holds no `fileCheckpoints`).
//   NOTHING IS GREYED: where the switch cannot act (not a Claude chat) there is no checkbox, one sentence why; where it waits, the
//   state line says for what by name.
import { t } from './i18n.js';
import { stampAt } from './page-time.js';

/** the conversation's own facts → the section's model {offered, why?, label, cost, state, door}
 *  `s` = the row (backend, webuiMode/mode, status, host, webuiId, fileCheckpoints = the hub's fact {on, at, why, verdict, version} | null),
 *  `want` = its own switch (the session config's `fileCheckpoints === true`),
 *  `rewind` = the rewind door's DECLARED row for its harness (the caller's backendFeatureCaps(backend).checkpoints — every rewind
 *  surface gates on that row, never on a backend id) */
export function switchModel({ s = {}, want = false, rewind = null, fmt = (ms) => stampAt(ms) } = {}) {
  // the mode a row carries (a live row always; a stopped one may carry none — its resume opens in chat by default, and the hub
  // judges the start: a start that is not a chat records why, and the page then says this same sentence)
  // a harness with no in-place rewind has no files switch; the hub's start fact names one whose rewind has none (not-offered)
  const live = s.status === 'live' && !!s.webuiId, mode = s.webuiMode || s.mode || (live ? 'terminal' : null);
  const f = s.fileCheckpoints && typeof s.fileCheckpoints === 'object' ? s.fileCheckpoints : null;
  if (!(rewind && rewind.conversation === true) || (mode && mode !== 'chat') || (f && f.why === 'not-offered')) return { offered: false, why: t('Only Claude chat conversations can rewind files.') };
  const remote = !!s.host;
  const cost = remote
    ? t('Claude keeps a copy of each file it is about to edit, in its own folder on the paired machine. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.')
    : t('Claude keeps a copy of each file it is about to edit, in its own folder on this computer. The copies take disk space, about as much as the files edited, for as long as Claude keeps them. Turning it off stops new copies; copies already kept stay there.');
  // the folder itself is a path: it is said in the section's «Technical details» fold (src/lib/plain-words.js techFold), never in the face
  const base = { offered: true, label: t('Rewind files too — keep a copy of each file before the agent edits it'), cost, where: '~/.claude/file-history', door: null };
  if (want !== true) {
    // turned off while this run still keeps copies (it started with them on): the run keeps them until its next start
    if (live && f && f.on === true && Number(f.at) > 0) return { ...base, state: t('Off — it takes effect when the conversation next starts; until then, files can still be put back for messages sent since {time}.', { time: fmt(Number(f.at)) }), door: 'restart' };
    return { ...base, state: t('Off — «Rewind to here» puts back the conversation only.') };
  }
  if (!live) return { ...base, state: t('On — it takes effect when the conversation next starts.') };
  if (f && f.on === true && Number(f.at) > 0) return { ...base, state: t('On since {time} — files can be put back for messages sent from then on. Earlier messages rewind the conversation only.', { time: fmt(Number(f.at)) }) };
  if (f && f.why === 'unmeasured') {
    // the machine decides the sentence (a paired machine's Claude is never checked by this hub); a local build names its version
    return { ...base, state: remote
      ? t('On — waiting: the Claude on the paired machine has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.')
      : f.version
        ? t('On — waiting: this Claude version ({version}) has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.', { version: f.version })
        : t('On — waiting: this Claude version has not been checked with file copies yet, so the conversation starts without them. Nothing about your files changes.') };
  }
  if (f && f.why === 'not-same') return { ...base, state: t('On — waiting: this Claude version ({version}) was checked and sends something different with file copies on ({verdict}), so the conversation starts without them. Nothing about your files changes.', { version: f.version || '?', verdict: f.verdict || '?' }) };
  // on, but this run started without it (it was turned on after the start, or the start could not read it): its next start applies it
  return { ...base, state: t('On — it takes effect when the conversation next starts; it runs without it now.'), door: 'restart' };
}

/** the door's words (the existing restart in place — chat-view's restartConversationInPlace) */
export const restartDoorWords = () => t('Restart now to apply (Terminate + Resume)');

/** the confirm's sentence for a message sent before the switch took effect (`from` = the start's time) */
export function beforeSwitchConfirmWords(from, { fmt = (ms) => stampAt(ms) } = {}) {
  return Number(from) > 0
    ? t('Files can be put back only for messages sent after rewinding files took effect ({time}). This one rewinds the conversation only.', { time: fmt(Number(from)) })
    : null;
}
