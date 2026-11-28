'use strict';
/**
 * «ALLOW <CLASS> FOR 1 HOUR» — THE WINDOW's ONE DOOR (主开发 r5730 / r5731; the owner's yes, r5735 — lane bl-proposals): a conversation's
 * window on ONE connected account for ONE class that never offers «Always» (an upload, a large body), ended by the clock. No
 * destination is in it (r5731's law: nothing only one vendor has). Its shape is the grant model's (src/grant-model.js: a
 * channel-api entry's `windows`, on a conversation's own entry, its end required); this module is its ONE writer and ONE reader.
 *   • open(entry, cls, { now, by }) → { ok, entry, window } — that class's window ending at now + WINDOW_MS (the press's hour), the
 *     entry's ended windows dropped | a refusal by name: window_class_not_allowed (a write, a delete, a sensitive path),
 *     window_not_conversation (a group's or everyone's entry has none);
 *   • check(w, now) → the writer's law over ANY window it would keep: no end ⇒ window_end_required; an end past now + WINDOW_MS ⇒
 *     window_too_long (a window is never longer than one hour); null when it may be written;
 *   • live(entry, cls, now) → the window that admits a call NOW, else null — an ended one, or one with no end, admits nothing;
 *   • close(entry, cls) → the entry without it (the person's revoke); pruned(entry, now) → the entry without its ended windows.
 * PURE (no I/O, no clock of its own: `now` is the caller's). Legs: scripts/test-channel-api-window.mjs.
 */
const GM = require('./grant-model.js');

const WINDOW_MS = 3600e3;   // the press's hour (the owner: «1个小时»), as the vault's (src/vault-use-grant.js WINDOW_MS)
const REFUSALS = Object.freeze(['window_class_not_allowed', 'window_not_conversation', 'window_end_required', 'window_start_required', 'window_too_long']);

const windowsOf = (entry) => (entry && Array.isArray(entry.windows) ? entry.windows : []);
function check(w, now) {
  const until = Math.floor(Number(w && w.until)), at = Math.floor(Number(w && w.at));
  if (!w || w.until == null || !(until > 0) || !(until > now)) return 'window_end_required';
  if (w.at == null || !(at > 0) || at > now) return 'window_start_required';
  if (until > now + WINDOW_MS || until - at > WINDOW_MS) return 'window_too_long';
  return null;
}
function withWindows(entry, list) {
  const out = { ...entry };
  if (list.length) out.windows = list; else delete out.windows;
  return out;
}
function pruned(entry, now) {
  if (!entry) return entry;
  return withWindows(entry, windowsOf(entry).filter((w) => Math.floor(Number(w.until)) > now));
}
function open(entry, cls, { now, by = null, shown = null } = {}) {   // shown: the end the card SHOWED — the window ends at the earlier of it and one hour from the press (r5809)
  if (!GM.API_WINDOW_CLASSES.includes(cls)) return { ok: false, code: 'window_class_not_allowed' };
  if (!entry || entry.kind !== 'conversation') return { ok: false, code: 'window_not_conversation' };
  const asked = shown == null ? now + WINDOW_MS : Math.floor(Number(shown));
  if (!(asked > now)) return { ok: false, code: 'window_end_required' };   // a card drawn long ago promised an end now past: nothing opens, said
  const w = { kind: 'window', cls, until: Math.min(asked, now + WINDOW_MS), at: now, ...(by ? { by: String(by) } : {}) };
  const keep = windowsOf(pruned(entry, now)).filter((x) => x.cls !== cls);
  for (const x of [...keep, w]) { const bad = check(x, now); if (bad) return { ok: false, code: bad }; }
  const next = withWindows(entry, [...keep, w]);
  if (!GM.apiWindowsOf(next.windows)) return { ok: false, code: 'window_end_required' };   // the model's own shape law (never written past it)
  return { ok: true, entry: next, window: w };
}
function live(entry, cls, now) {
  for (const w of windowsOf(entry)) {
    const u = Math.floor(Number(w && w.until)), a = Math.floor(Number(w && w.at));
    if (w && w.cls === cls && w.until != null && w.at != null && u > now && a <= now && u - a <= WINDOW_MS && u <= now + WINDOW_MS) return w;   // never longer than an hour from its own start
  }
  return null;
}
function close(entry, cls) {
  if (!entry) return entry;
  return withWindows(entry, windowsOf(entry).filter((w) => w.cls !== cls));
}

module.exports = { WINDOW_MS, REFUSALS, check, open, live, close, pruned };
