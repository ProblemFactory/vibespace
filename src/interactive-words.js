'use strict';
// THE WORDS OF AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)), PURE and SHARED: what the wrapper
// (data/bin/interactive-wrapper.js), the hub (src/server/interactive-session.js) and the page (src/lib/interactive-screen.js) say to each
// other, how one screen becomes the next, and whether a step of a plan may be played. Nothing here knows a program: what must stand on
// a screen, and which bytes go in, come with each plan. Every list is closed: a frame, a field or a condition nobody knows is refused
// by its name, never passed over (an older wrapper that skipped a condition would press a key too early).
const PROTOCOL = 1, COLS = 240, ROWS = 400;   // the size is ours: 400 rows hold a whole question, 240 letters break few lines
const ROW_MAX = 2000;                         // letters of one row we keep: signs without a width would grow a row for ever
const nfc = (s) => { const t = String(s); return /^[\x00-\x7f]*$/.test(t) ? t : t.normalize('NFC'); };   // the program's box composes letters, so both sides are

// ── the cells of a sign, as the recorded program counts them (scripts/interactive-scenes/widths.mjs) ─────────────────────────────
const WIDE = [[0x1100, 0x115f], [0x2e80, 0x303e], [0x3041, 0x33ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xa000, 0xa4cf], [0xac00, 0xd7a3], [0xf900, 0xfaff], [0xfe30, 0xfe6f], [0xff01, 0xff60], [0xffe0, 0xffe6], [0x1f300, 0x1faff], [0x20000, 0x3fffd]];
const chr = String.fromCodePoint;
/** the width a code point has by itself */
function cellsOf(cp) {
  if (cp >= 0x20 && cp < 0x7f) return 1;
  const c = chr(cp); if (/[\p{Mn}\p{Me}\p{Cf}]/u.test(c)) return 0;
  return /\p{Emoji_Presentation}/u.test(c) || WIDE.some(([a, b]) => cp >= a && cp <= b) ? 2 : 1;
}
const PICTURE = 1, JOINER = 2, FLAG = 4;   // what the sign before leaves behind for the next one
/** the emulator's provider of widths (its `unicode.register`): signs that belong together take the cells of one. Its number for a sign:
 *  what is left behind << 3 | cells << 1 | joined to the one before */
const WIDTHS = Object.freeze({
  version: 'interactive-1',
  wcwidth: cellsOf,
  charProperties(cp, before) {
    const left = before >> 3, was = (before >> 1) & 3, sign = (kind, cells, joined) => (kind << 3) | (cells << 1) | (joined ? 1 : 0);
    if (cp >= 0x20 && cp < 0x7f) return sign(0, 1, false);
    // (a sign without a width that stands alone behind a cursor move joins the cell before it; what that cell held is not known: `was` = 0)
    if (cp === 0x200d) return sign(left & PICTURE ? PICTURE | JOINER : 0, was, true);
    if (cp === 0xfe0f && was) return sign(left | PICTURE, 2, true);
    if (cp >= 0x1f3fb && cp <= 0x1f3ff && left & PICTURE) return sign(PICTURE, 2, true);
    if (cp >= 0x1f1e6 && cp <= 0x1f1ff) return left & FLAG ? sign(0, 2, true) : sign(FLAG, 2, false);
    const picture = /\p{Extended_Pictographic}/u.test(chr(cp)), n = cellsOf(cp);
    if (picture && left & JOINER) return sign(PICTURE, 2, true);
    if (!n) return sign(left & ~JOINER, was, true);
    return sign(picture ? PICTURE : 0, n, false);
  },
});

// ── the screen: { rev, rows, cursor, paste }; the empty rows below the last written one are left out. `paste` = the program asked its
//    terminal to mark a pasted text ─────────────────────────────────────────────────────────────────────────────────────────────────
const clipRow = (s) => (s.length > ROW_MAX ? s.slice(0, ROW_MAX) : s);
/** how many rows went over the top between two screens: a full screen that goes on would else be all new */
function gone(a, b) {
  if (a.length < 8 || b.length < 8) return 0;
  const stay = (k) => { let n = 0; for (let i = 0; i < b.length && k + i < a.length; i++) if (b[i] && a[k + i] === b[i]) n++; return n; }, here = stay(0);   // empty rows say nothing: between two paragraphs every screen has one
  for (let k = 1; k + 4 <= a.length; k++) if (a[k] === b[0] && a[k + 1] === b[1] && a[k + 2] === b[2] && a[k + 3] === b[3] && (b[0] || b[1] || b[2] || b[3]) && stay(k) > here) return k;
  return 0;
}
/** what changed → { from, rev, up, len, set: [[first row, …rows]], cursor, paste? } | null where nothing did. `next.rev` is the caller's */
function changeOf(prev, next) {
  const up = gone(prev.rows, next.rows), old = up ? prev.rows.slice(up) : prev.rows, set = []; let run = null;
  next.rows.forEach((r, i) => { if (old[i] === r) { run = null; return; } if (!run) set.push(run = [i]); run.push(r); });
  if (!up && !set.length && prev.rows.length === next.rows.length && prev.cursor.x === next.cursor.x && prev.cursor.y === next.cursor.y && !!prev.paste === !!next.paste) return null;
  return { from: prev.rev, rev: next.rev, up, len: next.rows.length, set, cursor: { ...next.cursor }, ...(!!prev.paste === !!next.paste ? {} : { paste: !!next.paste }) };
}
/** the screen before and one change → the screen after; null = the change is not for this screen (ask for a whole one) */
function applyChange(prev, ch) {
  if (!prev || !ch || ch.from !== prev.rev) return null;
  const rows = prev.rows.slice(ch.up || 0, (ch.up || 0) + ch.len); while (rows.length < ch.len) rows.push(undefined);
  for (const [at, ...news] of ch.set) for (let i = 0; i < news.length; i++) rows[at + i] = news[i];
  return rows.length === ch.len && rows.every((r) => typeof r === 'string') ? { rev: ch.rev, rows, cursor: { ...ch.cursor }, paste: ch.paste === undefined ? !!prev.paste : ch.paste } : null;
}

// ── what must stand: a closed list of conditions ─────────────────────────────────────────────────────────────────────────────────
//   { row: AT, is | begins | ends | holds: letters }   one row
//   { rows: AT, are: [letters, …] }                    rows below each other, the last of them at AT, each letter for letter
//   { typed: letters, head: letters }                  a text of any length in the rows that end at the cursor, broken anywhere; `head`
//                                                      stands before its first letter. On a full screen the rows that are there count
//   { cursor: { end: n }, x: n }                       the cursor stands n rows above the last one, on the cell x (cellsOf says how many a sign takes)
//   { nowhere: letters, how: is | begins | holds }     no row is, begins with, holds these letters
//   { somewhere: letters, how: is | begins | holds }   some row is, begins with, holds them
//   { calls: n }                                       so many calls are held
//   AT = { up: n } above the cursor (0: its own row) | { end: n } above the last row
const HOWS = { is: (r, t) => r === t, begins: (r, t) => r.startsWith(t), ends: (r, t) => r.endsWith(t), holds: (r, t) => r.includes(t) };
const LETTERS = 20000, int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, text = (v, max = LETTERS) => typeof v === 'string' && v.length <= max;
const only = (o, names) => Object.keys(o).find((k) => !names.includes(k)), plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const wrongAt = (a) => (plain(a) && Object.keys(a).length === 1 && (int(a.up, ROWS) || int(a.end, ROWS)) ? null : 'a row is named by «up» or «end»');
const KINDS = {
  row: (c) => { const how = Object.keys(HOWS).filter((k) => k in c); return only(c, ['row', ...Object.keys(HOWS)]) || wrongAt(c.row) || (how.length === 1 && text(c[how[0]]) ? null : 'a row «is», «begins», «ends» or «holds», one of them'); },
  rows: (c) => only(c, ['rows', 'are']) || wrongAt(c.rows) || (Array.isArray(c.are) && c.are.length > 0 && c.are.length <= ROWS && c.are.every((r) => text(r, ROW_MAX)) ? null : '«are» is a list of rows'),
  typed: (c) => only(c, ['typed', 'head']) || (text(c.typed) && c.typed && text(c.head, 80) ? null : '«typed» and its «head» are letters'),
  cursor: (c) => only(c, ['cursor', 'x']) || (plain(c.cursor) && int(c.cursor.end, ROWS) && Object.keys(c.cursor).length === 1 && (c.x === undefined || int(c.x, COLS)) ? null : 'the cursor stands «end» rows above the last one'),
  nowhere: (c) => only(c, ['nowhere', 'how']) || (text(c.nowhere) && c.nowhere && ['is', 'begins', 'holds'].includes(c.how) ? null : '«nowhere» needs letters and a «how»'),
  somewhere: (c) => only(c, ['somewhere', 'how']) || (text(c.somewhere) && c.somewhere && ['is', 'begins', 'holds'].includes(c.how) ? null : '«somewhere» needs letters and a «how»'),
  calls: (c) => only(c, ['calls']) || (int(c.calls, 1000) ? null : '«calls» is a number'),
};
/** a list of conditions somebody sent → null, or what is wrong with it */
function wrongConditions(list) {
  if (!Array.isArray(list) || list.length > 40) return 'the conditions are a list';
  for (const c of list) { const kind = plain(c) && Object.keys(KINDS).find((k) => k in c); if (!kind) return `a condition nobody knows: ${plain(c) ? Object.keys(c).join(', ').slice(0, 80) : typeof c}`; const w = KINDS[kind](c); if (w) return `${kind}: ${w}`; }
  return null;
}
/** a text of any length in the rows that end at row `y` → { rows: how many it took, whole } | null */
function typedIn(rows, y, typed, head) {
  const lines = nfc(typed).split('\n'), top = nfc(head); let at = y;
  for (let k = lines.length - 1; k >= 0; k--) {
    let left = lines[k];
    for (;;) {
      left = left.replace(/ +$/, '');                                                   // blanks at the end of a row are not seen on a screen
      if (at < 0) return rows.length >= ROWS ? { rows: y + 1, whole: false } : null;    // its beginning went over the top
      const row = nfc(rows[at] === undefined ? '' : rows[at]).replace(/ +$/, '');
      if (!k && row === (top + left).replace(/ +$/, '')) return { rows: y - at + 1, whole: true };
      if (!left) { if (row) return null; at--; break; }                                 // an empty line is an empty row
      if (!row || !left.endsWith(row)) return null;
      left = left.slice(0, left.length - row.length); at--; if (!left.trim() && k) break;
    }
  }
  return null;
}
/** a row of the screen; below the last written one stand empty ones, outside it none */
const rowOf = (s, y) => (s.rows[y] !== undefined ? s.rows[y] : y >= 0 && y < ROWS ? '' : undefined);
const CHECKS = {
  row: (c, s) => { const how = Object.keys(HOWS).find((k) => k in c), y = rowAt(c.row, s), r = rowOf(s, y); return { ok: r !== undefined && HOWS[how](nfc(r), nfc(c[how])), y }; },
  rows: (c, s) => { const last = rowAt(c.rows, s), first = last - c.are.length + 1; for (let i = 0; i < c.are.length; i++) { const r = rowOf(s, first + i); if (r === undefined || nfc(r) !== nfc(c.are[i])) return { ok: false, y: first + i }; } return { ok: true }; },
  typed: (c, s) => { const v = typedIn(s.rows, s.cursor.y, c.typed, c.head); return { ok: !!v, y: s.cursor.y, seen: v || undefined }; },
  cursor: (c, s) => { const y = rowAt({ end: c.cursor.end }, s); return { ok: s.cursor.y === y && (c.x === undefined || s.cursor.x === c.x), y: s.cursor.y }; },
  nowhere: (c, s) => { const y = s.rows.findIndex((r) => HOWS[c.how](nfc(r), nfc(c.nowhere))); return { ok: y < 0, y }; },
  somewhere: (c, s) => ({ ok: s.rows.some((r) => HOWS[c.how](nfc(r), nfc(c.somewhere))) }),
  calls: (c, s, held) => ({ ok: held === c.calls }),
};
/** the last row is the last WRITTEN one or the cursor's, whichever is lower */
const rowAt = (a, s) => ('up' in a ? s.cursor.y - a.up : Math.max(s.rows.length - 1, s.cursor.y) - a.end);
/** do they all stand? → { ok, seen } or { ok: false, at: which condition, y: the row it looked at } */
function standing(list, screen, held = 0) {
  let seen;
  for (const [at, c] of list.entries()) { const kind = Object.keys(KINDS).find((k) => k in c), v = CHECKS[kind](c, screen, held); if (!v.ok) return { ok: false, at, ...(v.y >= 0 ? { y: v.y } : {}) }; if (v.seen) seen = v.seen; }
  return { ok: true, ...(seen ? { seen } : {}) };
}

// ── a plan: steps of { stands, write, gap, then, ms }, played one after the other ───────────────────────────────────────────────
const SETTLE_MS = 400;   // a frame may be half painted when it is looked at: so long may it take until `stands` holds. Nothing is pressed before
const STEP_KEYS = ['stands', 'write', 'gap', 'then', 'ms'], MS_MAX = 120000, STEPS_MAX = 60;
/** the steps somebody sent → null, or what is wrong with them */
function wrongSteps(steps) {
  if (!Array.isArray(steps) || !steps.length || steps.length > STEPS_MAX) return `a plan has 1 to ${STEPS_MAX} steps`;
  for (const [i, s] of steps.entries()) {
    if (!plain(s)) return `step ${i + 1} is none`; const odd = only(s, STEP_KEYS); if (odd) return `step ${i + 1}: nobody knows «${odd.slice(0, 40)}»`;
    const w = wrongConditions(s.stands) || wrongConditions(s.then); if (w) return `step ${i + 1}: ${w}`;
    if (!Array.isArray(s.write) || s.write.length > 2000 || !s.write.every((b) => text(b, 4096) && b)) return `step ${i + 1}: «write» is a list of letters`;
    if (s.write.length && !s.stands.length) return `step ${i + 1} writes without saying what must stand`;
    if (s.write.length && !s.then.length) return `step ${i + 1} writes without saying what must stand after`;
    if (!int(s.gap === undefined ? 0 : s.gap, 1000) || !int(s.ms, MS_MAX) || !s.ms) return `step ${i + 1}: how long?`;
  }
  return null;
}
/** how long a plan may take at most, ms */
const longest = (steps) => steps.reduce((ms, s) => ms + SETTLE_MS + s.ms + s.write.length * (s.gap || 0), 0);
const begin = (id, steps, now) => ({ id, steps, k: 0, phase: 'stands', piece: 0, since: now, due: now, wrote: 0 });
/** ONE look at a plan that plays: `screen` is whole (nothing read and not yet drawn), `held` = calls held → what to do now:
 *  { write } these bytes, now, in the same breath · { wait: ms } look again then or at the next change · { end: 'done' } ·
 *  { end: 'stopped', step, why: 'stands' | 'then' | 'stood', at, y } where one letter differs. The plan `p` is moved on in place, but not by a
 *  stop: who looks once more a moment later gets the same answer, or a better one.
 *  'stood' = what must stand AFTER the keys stands before them: it would say «done» whatever becomes of the keys, so none is pressed.
 *  `read` = what the program had printed by this moment is on the screen: only by it is a time over (after a standstill the clock is ahead of the terminal) */
function look(p, screen, held, now, read = now) {
  for (;;) {
    const s = p.steps[p.k];
    if (p.phase === 'write') {
      if (now < p.due) return { wait: p.due - now };
      if (p.piece < s.write.length) { const bytes = s.write[p.piece++]; p.wrote++; p.due = now + (s.gap || 0); return { write: bytes }; }
      p.phase = 'then'; p.since = now;
    }
    const first = p.phase === 'stands', v = standing(first ? s.stands : s.then, screen, held), bound = first ? SETTLE_MS : s.ms;
    if (!v.ok) { if (p.since + bound > Math.min(now, read)) return { wait: Math.max(1, p.since + bound - now) }; return { end: 'stopped', step: p.k + 1, why: first ? 'stands' : 'then', at: v.at, ...(v.y === undefined ? {} : { y: v.y }), wrote: p.wrote }; }
    if (v.seen) p.seen = v.seen;
    if (first && s.write.length && standing(s.then, screen, held).ok) return { end: 'stopped', step: p.k + 1, why: 'stood', at: 0, wrote: p.wrote };
    if (first) { p.phase = 'write'; p.piece = 0; p.due = now; continue; }
    if (++p.k === p.steps.length) return { end: 'done', wrote: p.wrote, ...(p.seen ? { seen: p.seen } : {}) };
    p.phase = 'stands'; p.since = now;
  }
}
/** is the time of the step that plays over by the clock, whatever stands? */
const overdue = (p, now) => now > (p.phase === 'write' ? p.due : p.since + (p.phase === 'stands' ? SETTLE_MS : p.steps[p.k].ms));

/** is the step over by what was read (`read`, not the clock), and does what must stand not stand? Then nothing that is read later makes it good */
const failed = (p, screen, held, read) => p.phase !== 'write' && overdue(p, read) && !standing(p.phase === 'stands' ? p.steps[p.k].stands : p.steps[p.k].then, screen, held).ok;

// ── the frames between hub and wrapper ──────────────────────────────────────────────────────────────────────────────────────────
const ID = (v) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v), CALL_ID = (v) => int(v, Number.MAX_SAFE_INTEGER) && v > 0, NUMBER = (v) => int(v, Number.MAX_SAFE_INTEGER);
const KEYS_MAX = 16384;
/** hub → wrapper: the frames there are, each field with its check */
const ASKS = Object.freeze({
  hello: { id: ID },                                                       // a (new) hub is there → `now`
  snapshot: {},                                                            // somebody looks: the whole screen, then its changes
  away: {},                                                                // nobody looks any more: no screen is told
  play: { id: ID, steps: Array.isArray }, halt: { id: ID },                // a plan
  keys: { id: ID, bytes: (v) => text(v, KEYS_MAX) && !!v, seen: NUMBER, now: (v) => v === true, until: NUMBER },   // a person's keys; `seen` = the number of the screen they were pressed on · `now` = whatever stands there, and without a look at it first: a Stop · `until` = this computer's clock, ms: behind it nobody waits for them any more, and they are not pressed
  answer: { call: CALL_ID, body: plain }, 'let-go': { call: CALL_ID },     // the reply to a held call, or none
  again: { id: ID, from: NUMBER, to: NUMBER },                             // kept lines once more, where the journal does not have them
  file: { name: (v) => typeof v === 'string' && /^[\w.-]{1,200}$/.test(v), id: ID, call: CALL_ID },   // one frame too big for the terminal, in a file beside the journal; whose it is, for a refusal
});
const MAY_LACK = Object.freeze({ keys: ['seen', 'now', 'until'], file: ['id', 'call'] });
/** what this wrapper can do and judge: a hub that is newer asks nothing it does not find here */
const CAPS = Object.freeze({ asks: Object.keys(ASKS), keys: MAY_LACK.keys, conditions: Object.keys(KINDS), step: STEP_KEYS, limits: { steps: STEPS_MAX, conditions: 40, letters: LETTERS, piece: 4096, pieces: 2000, keys: KEYS_MAX, ms: MS_MAX, gap: 1000 } });
/** one line of the hub → { ask } | { refused: { id, asked, code, why } } */
function readAsk(line) {
  let o = null; try { o = JSON.parse(line); } catch { } const id = o && ID(o.id) ? o.id : null, no = (code, why) => ({ refused: { ...(id ? { id } : {}), asked: o && typeof o.type === 'string' ? o.type.slice(0, 40) : '', code, why } });
  if (!plain(o) || typeof o.type !== 'string') return no('no-frame', 'this is no frame');
  const spec = Object.prototype.hasOwnProperty.call(ASKS, o.type) ? ASKS[o.type] : null; if (!spec) return no('unknown-frame', 'nobody knows this frame');
  const odd = only(o, ['type', ...Object.keys(spec)]); if (odd) return no('unknown-field', `nobody knows its field «${odd.slice(0, 40)}»`);
  const bad = Object.keys(spec).find((k) => !spec[k](o[k]) && !(o[k] === undefined && (MAY_LACK[o.type] || []).includes(k))); if (bad) return no('wrong-field', `its field «${bad}» is missing or wrong`);
  const w = o.type === 'play' ? wrongSteps(o.steps) : null; return w ? no('wrong-plan', w) : { ask: o };
}
/** what the wrapper tells; `kept` = in its journal, with a running number (what a hub that starts again must not lose). The others that carry a
 *  number `n` say the last kept one: a hub that has heard less has lost a line on the way */
const TOLD = Object.freeze({
  facts: { kept: true }, call: { kept: true }, 'call-end': { kept: true }, 'call-lost': { kept: true }, word: { kept: true }, mark: { kept: true }, play: { kept: true }, pressed: { kept: true }, refused: { kept: true }, exit: { kept: true },
  now: { kept: false }, snapshot: { kept: false }, rows: { kept: false }, upto: { kept: false }, again: { kept: false }, line: { kept: false },   // (`line`: a row the start asked for, as it stands now, by its name)
});

module.exports = { PROTOCOL, COLS, ROWS, ROW_MAX, SETTLE_MS, KEYS_MAX, WIDTHS, CAPS, cellsOf, clipRow, changeOf, applyChange, wrongConditions, typedIn, standing, wrongSteps, longest, begin, look, overdue, failed, ASKS, TOLD, readAsk };
