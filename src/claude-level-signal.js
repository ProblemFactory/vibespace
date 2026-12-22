'use strict';
/**
 * src/claude-level-signal.js — PURE: the background level signal's declaration in a Claude Code binary, and the build's own identity
 * strings (moved verbatim out of src/claude-model-catalog.js by B-24e2, which re-exports both): the device agent bundles THIS module
 * alone (src/cli-level-scan.js) — not the catalog's parser and its provider rows. Imports nothing.
 */

/** The build's own identity strings: `VERSION:"x.y.z"` … `BUILD_TIME:"…Z"` (the same constants object). */
function identityIn(text) {
  const m = /VERSION:"(\d{1,4}\.\d{1,4}\.\d{1,6})"[^{}]{0,600}?BUILD_TIME:"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)"/.exec(text);
  return m ? { version: m[1], builtAt: m[2] } : null;
}

/** THE BACKGROUND LEVEL SIGNAL, DECLARED (lane level-signal-2b, majordomo piece 2b). The hub reads a conversation's never-published
 *  background set as EMPTY only on a build that has the signal (src/conversation-facts.js trackedFacts); a build outside the
 *  measured span of tracked dumps has it when its OWN binary declares it in its record union — the object the tree's dump recipe
 *  reads (scripts/claude-cli-dump.mjs extractZodUnion: `<obj>({type:<lit>("system"),subtype:<lit>("background_tasks_changed")`,
 *  measured on 2.1.322: `u({type:T("system"),subtype:T("background_tasks_changed"),tasks:C(u({task_id:o(),…`). A mention in a
 *  description, or a reader's comparison (`e.subtype==="background_tasks_changed"`), is not a declaration. `levelSignalAt(text)`
 *  → the index of the declaration in `text`, or -1. PURE; bounded by the occurrences of the literal (each a 200-char look). */
const LEVEL_SIGNAL = 'background_tasks_changed';
const LEVEL_NEEDLE = '("' + LEVEL_SIGNAL + '")';
const LEVEL_IDENT = '[A-Za-z_$][A-Za-z0-9_$]*(?:\\.[A-Za-z_$][A-Za-z0-9_$]*)*';
const LEVEL_DECL = new RegExp('(?<![A-Za-z0-9_$.])' + LEVEL_IDENT + '\\(\\{type:(' + LEVEL_IDENT + ')\\("system"\\),subtype:\\1\\("' + LEVEL_SIGNAL + '"\\)$');
function levelSignalAt(text) {
  if (typeof text !== 'string') return -1;
  let i = -1;
  while ((i = text.indexOf(LEVEL_NEEDLE, i + 1)) >= 0) {
    const from = Math.max(0, i - 200), end = i + LEVEL_NEEDLE.length;
    const m = LEVEL_DECL.exec(text.slice(from, end));
    if (m) return from + m.index;
  }
  return -1;
}

/** A BUILD THAT CARRIES NO SOURCE TEXT (主开发 r15168; 2.1.354 is the first: `VERSION:"` and the record union are nowhere in its bytes, 2.1.335
 *  held 346 and one). Every finder above reads the bundle's SOURCE, so on such a build it finds nothing — which says «cannot be read from this
 *  build», never «absent». WHO it is it still states, twice, as plain words: `2.1.354 (Claude Code)` (its --version answer) and
 *  `2.1.354 (built 2026-12-21T03:19:29Z)`. `createVersionLines()` → { feed(bytes), result() }: the ONE version both lines name, with its
 *  build time — or null (one line alone, or two versions, is nobody). Handed each chunk WITH its overlap; the looks per chunk are bounded. */
const LINE_BUILT = ' (built ', LINE_NAME = ' (Claude Code)', LINE_LOOKS = 400, LINE_KEEP = 8;
const LINE_BUILT_RE = /(?<![0-9.])(\d{1,4}\.\d{1,4}\.\d{1,6}) \(built (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)\)/;
const LINE_NAME_RE = /(?<![0-9.])(\d{1,4}\.\d{1,4}\.\d{1,6}) \(Claude Code\)$/;
function createVersionLines() {
  const built = new Map(), named = new Set();
  const looks = (bytes, needle, tail, fn) => {
    for (let j = bytes.indexOf(needle, 0, 'latin1'), n = 0; j >= 0 && n < LINE_LOOKS; j = bytes.indexOf(needle, j + 1, 'latin1'), n++) fn(bytes.subarray(Math.max(0, j - 20), j + tail).toString('latin1'));
  };
  return {
    feed(bytes) {
      looks(bytes, LINE_BUILT, 48, (s) => { const m = LINE_BUILT_RE.exec(s); if (m && built.size < LINE_KEEP) built.set(m[1], m[2]); });
      looks(bytes, LINE_NAME, LINE_NAME.length, (s) => { const m = LINE_NAME_RE.exec(s); if (m && named.size < LINE_KEEP) named.add(m[1]); });
    },
    result() { const both = [...built.keys()].filter((v) => named.has(v)); return both.length === 1 ? { version: both[0], builtAt: built.get(both[0]) } : null; },
  };
}

module.exports = { LEVEL_SIGNAL, LEVEL_NEEDLE, levelSignalAt, identityIn, createVersionLines };
