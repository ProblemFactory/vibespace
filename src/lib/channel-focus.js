// THE FIRST SCREEN'S PREDICATE lives in the shared tier since design 008 (B-3cf8): src/channel-focus.js (PURE, CJS —
// the engine builds the first read with the SAME statusTag the panel draws by). This file keeps the client's import
// path; every word of the rule (R3, design-communication-panel.zh.md §23) is there.
export { ATTENTION_RULES, ATTENTION_PRESETS, attentionPolicy, ruleOn, presetOf, presetSwitches } from '../channel-focus.js';   // lane attention-policy
export { FOCUS_WINDOW_MS, HELD_WINDOW_MS, TAG_ORDER, heldPending, heldOf, statusTag, listingTag, focusRows, filterRows, firstScreen, candidateOf, pageOrder, pageCursor, afterCursor, selectPage, queryOf, textMatches, ATTENTION_MAX, HEAD_ROWS, PAGE_ROWS, PAGE_MAX, QUERY_MAX, isInternal, needsOwner, internalBlock } from '../channel-focus.js';
