/** B-5a4d root unit 3 (r4664; its cure r4682 M2 / M3) — WHAT A «NOT DELIVERED» / «NOT CONFIRMED» BUBBLE OFFERS IN ONE VIEW. PURE:
 *  imports nothing; the view (src/lib/chat-view.js _undeliveredActsOf) asks it with its own facts and hands the answer to the renderer
 *  (src/lib/chat-renderers.js applyQueueChip, through the ChatRenderers constructor's `undeliveredActsOf`), and
 *  scripts/test-undelivered-chip.mjs asks it the same way.
 *   · a STOPPED view → { stopped: true } (no act; the chip's words teach the road: resume, then …) — and `noDoor: true` beside it where
 *     the view's harness serves no undelivered door (B-f3d9 U2b: its row's one fact, read by the view): «resume, then send it again»
 *   · a STOPPED view of a conversation that its program never named (`nameless`: it ended before its first word) → { starting: true }: there is nothing to resume, so its words name no road
 *   · a live view whose running agent advertised the acts → { resend, dismiss }: Send again only on «Not delivered» AND only where the
 *     message has something that can go: words, or a picture its card still has (a picture alone that is no longer kept: Dismiss alone —
 *     never a button the hub must refuse; one that could not be READ just now, `late`, can go: the press reads it again); Dismiss on both states
 *   · a live view whose agent has not said yet what it serves (`starting`: it began a moment ago) → { starting: true }: no act, and words that name no road; its word comes by itself (row B-4f35)
 *   · a card above the line of a chat that was cleared (`beforeClear`, row B-3a40) → null: it is the conversation's before, whose own window offers them. One that went along with the program at that clear
 *     (`wentAlong`, row B-e4c4: the wrapper names it) has its record with the conversation that runs now: as any other card
 *   · anything else (an agent started before the update, a disconnected view, another state) → null: no act, the words of before */
function canGo(msg) {
  const c = msg && msg.content;
  const blocks = Array.isArray(c) ? c : [{ type: 'text', text: String(c == null ? '' : c) }];
  return blocks.some((b) => !!b && (b.type === 'text' ? typeof b.text === 'string' && b.text.trim() !== '' : b.type === 'image' && (b.late === true || (!b.gone && !!b.data))));
}
export function undeliveredActsFor(msg, { readOnly = false, live = false, advertised = false, act = null, noDoor = false, starting = false, nameless = false } = {}) {
  const st = msg && msg.queueState;
  if ((st !== 'undelivered' && st !== 'unconfirmed') || !msg.webuiMsgId || (msg.beforeClear === true && msg.wentAlong !== true)) return null;
  if (readOnly && nameless) return { starting: true };
  if (readOnly) return noDoor ? { stopped: true, noDoor: true } : { stopped: true };
  if (live && starting) return { starting: true };
  if (!live || !advertised || typeof act !== 'function') return null;
  return { resend: st === 'undelivered' && canGo(msg) ? (b) => act('resend', msg, b) : null, dismiss: (b) => act('dismiss', msg, b) };
}
