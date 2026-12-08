// THE WAIT's WORDS (B-f3d9 U2b, 主开发 r10243 (2) — the owner's report: a message the agent had seen was still shown as waiting, for hours,
// with no word of what it waited on). A message still «Queued» behind a running turn says THE WAIT AND ITS AGE: the running turn's age
// from its own start (its prompt_start `ts`, which the ACP normalizer puts on the bubble as `queueWait.since` — src/acp-message-manager.js
// `_sayWait`; never an item's own time: a put-back restarts that) in the product's own duration words (src/lib/page-time.js `span`:
// «2 h 14 min» — no new format), and «· N subagents started» ONLY when the stream showed N invoke_subagent starts in THIS turn
// (`queueWait.subs`). Nothing here says the agent is alive or working: only what the records gave. The queued chip's title and the
// strip's head say it; the view's one-second ticker rewrites both through `sayWait` (ONE selector: `[data-wait-since]`). A harness whose
// normalizer puts no `queueWait` (claude, codex) keeps its words of before. PURE but for `sayWait`, which writes one element's title or text.
import { t } from './i18n.js';
import { span } from './page-time.js';

/** «running 2 h 14 min» / «running 2 h 14 min · 3 subagents started» — the wait's facts at `now`. */
export function waitFacts(since, subs = 0, now = Date.now()) {
  const age = span(Math.max(0, Number(now) - Number(since)));
  const n = Math.max(0, Math.floor(Number(subs) || 0));
  return n === 0 ? t('running {age}', { age }) : n === 1 ? t('running {age} · 1 subagent started', { age }) : t('running {age} · {n} subagents started', { age, n });
}
/** The queued chip's title: the wait and its facts; `press` 'stop' = pressing the chip stops the running turn (the harness's fact). */
export function waitChipTitle(wait, { press = '' } = {}, now = Date.now()) {
  const facts = waitFacts(wait && wait.since, wait && wait.subs, now);
  return press === 'stop' ? t('Waiting for the running turn to end ({facts}) — pressing it stops that turn and sends this now', { facts }) : t('Waiting for the running turn to end ({facts})', { facts });
}
/** The strip's head: «1 queued — waiting for the running turn to end (running 2 h 14 min)». */
export function waitHeadWords(n, wait, now = Date.now()) {
  return t('{n} queued — waiting for the running turn to end ({facts})', { n, facts: waitFacts(wait && wait.since, wait && wait.subs, now) });
}
/** THE ONE WRITER the view's one-second ticker calls for every `[data-wait-since]` element: a chip's title (`data-wait-says="chip"`,
 *  `data-wait-press`), else the strip head's text (`data-wait-n`). An element with no start says nothing new. */
export function sayWait(el, now = Date.now()) {
  const d = (el && el.dataset) || {};
  const since = Number(d.waitSince);
  if (!(since > 0)) return;
  const wait = { since, subs: Number(d.waitSubs) || 0 };
  if (d.waitSays === 'chip') el.title = waitChipTitle(wait, { press: d.waitPress || '' }, now);
  else el.textContent = waitHeadWords(Number(d.waitN) || 0, wait, now);
}
