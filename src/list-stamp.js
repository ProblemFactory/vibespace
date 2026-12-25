'use strict';
/**
 * A LIST SAVED WHOLE IS SAVED OVER THE LIST ITS PAGE READ (row B-acf4) — PURE (page and hub).
 *
 * A form that shows «who may» or «what may» and saves all of it at once writes back whatever it was opened with. What a person took away on another device meanwhile would stand again,
 * and nobody was asked. So the page sends, beside the list, THE STAMP of the list it read, and the door that writes holds it against what stands, in the same turn as the write:
 *  · the stamp of what stands now: written;
 *  · another one: refused (`list_changed`), nothing written, with what differs: the page reads again, shows what stands and the person saves over that;
 *  · none (a page from before this release, a script): it may take away. Whatever it would GIVE that does not stand now is refused (`base_needed`): it does not say what it read.
 *
 * A stamp is the list itself, one line for each fact, sorted: the order a list is drawn in is no change, and a change made and taken back is none. Opaque to a page: it hands back the bytes
 * it was given. What a door's facts are, and what a save of it would GIVE, is the door's own to say (for a key: src/automation-keys.js keyFacts, keyGives).
 */
const LIST_CHANGED = 'list_changed', BASE_NEEDED = 'base_needed';
/** What a door answers beside the code (a script reads it; a page has words of its own). */
const WORDS = Object.freeze({
  [LIST_CHANGED]: 'this was changed elsewhere since it was read — nothing was saved: read it again and save over what stands now',
  [BASE_NEEDED]: 'nothing was saved: this would give something that does not stand now, and it does not say which list it was read from — reload the page and save there (a script hands back, as `base`, the `stamp` it was given with the list)',
});
/** `facts`: arrays of strings, one a fact → the stamp */
const stampOf = (facts) => [...new Set(facts.map((f) => JSON.stringify(f)))].sort().join('\n');
const linesOf = (stamp) => new Set(String(stamp).split('\n').filter(Boolean));
/** `base`: what the page sent · `now`: the stamp of what stands · `gives`: () → what this save would give that does not stand, by name ([]: nothing) → { ok: true } | { ok: false, code, … } */
function baseVerdict({ base, now, gives }) {
  if (base === undefined || base === null) {
    const more = gives();
    return more.length ? { ok: false, code: BASE_NEEDED, gives: more } : { ok: true };
  }
  if (base === now) return { ok: true };
  const was = linesOf(typeof base === 'string' ? base : ''), is = linesOf(now);
  return { ok: false, code: LIST_CHANGED, added: [...is].filter((l) => !was.has(l)), removed: [...was].filter((l) => !is.has(l)).slice(0, 200) };
}
/** One field of a form against another reading of it, in whatever order it is drawn. Where every field a refused Save sent is what stands, that Save's work is done: it was the second
 *  press of one, or the answer of the first was lost on its way, and nothing changed elsewhere */
const sameField = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x) => b.includes(x)) : a === b);
/**
 * ONE FIELD OF THE FORM, READ AGAIN AFTER THAT REFUSAL (主开发 r16933, r16986) → { value, beside }. `read` what the form was opened with, `mine` what it holds, `now` what stands; each a list or
 * one word («any»). A field is taken as fine as its ticks: what the person did not touch is as it stands now (a tick taken away elsewhere does not stay because the form still holds it),
 * what they ticked or took out here stays theirs. One word against a list is one pick. `beside`: their pick differs from what stands, so the form says what stands next to it.
 */
function laidOver(read, mine, now) {
  const L = Array.isArray, same = sameField;
  const value = same(read, mine) ? now : L(read) && L(mine) && L(now) ? [...now.filter((x) => mine.includes(x) || !read.includes(x)), ...mine.filter((x) => !read.includes(x) && !now.includes(x))] : mine;
  return { value, beside: !same(value, now) };
}
module.exports = { LIST_CHANGED, BASE_NEEDED, WORDS, stampOf, baseVerdict, sameField, laidOver };
