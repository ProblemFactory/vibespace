// rclone-help — B-1e09 (主开发 r14189 / r14213, lane lg-providers): ONE parse of the pinned rclone's own help, shared by the fast leg
// that proves it over a fixture (test-channel-api ⑪) and the box row that reads the real binary's list (test-channel-api-rclone ⑪c).
// THE COMMANDS AS THE BINARY LISTS THEM (主开发 r14189): the block between the line «Available commands:» and the next empty line, alone —
// the usage block above it holds two lines that begin with «rclone» (the 2.369.450 pre-read box row read them as commands). No such
// head, or an empty block, answers null: the census is then a RED, never a skip. The old pattern stays here as the red control's own.
export const commandsOfHelp = (help) => {
  const lines = String(help || '').split('\n'), at = lines.findIndex((l) => /^Available commands:\s*$/i.test(l));
  if (at < 0) return null;
  const out = [];
  for (const l of lines.slice(at + 1)) { if (!l.trim()) break; const m = /^\s{2}([a-z0-9]+)\s/.exec(l); if (m) out.push(m[1]); }
  return out.length ? out : null;
};
export const commandsOfHelpOld = (help) => (String(help || '').match(/^\s{2}([a-z0-9]+)\s/gm) || []).map((x) => x.trim());
/** r16166 (lane bl-storage): THE FLAGS A HELP TEXT LISTS, READ in cmd/help.go's template at v1.76.1: the line «Flags:» and under it the command's own; then,
 *  under each line that ends «(flag group <name>):», rclone's own (`rclone help flags` alone shows them all, a storage's among them). A flag is a line that
 *  begins with one (`  -x, --name type   words`), so one named in a line's words, or in the text above «Flags:», is none.
 *  → { own, global }, or null for a text with neither line: a RED of what is held to it, never «nothing new». */
export const flagsOfHelp = (help) => {
  const out = { own: [], global: [] }; let at = null;
  for (const l of String(help || '').split('\n')) {
    if (/^Flags:\s*$/.test(l)) { at = 'own'; continue; }
    if (/ \(flag group [^)]+\):\s*$/.test(l)) { at = 'global'; continue; }
    const m = at && /^\s+(?:-\w, )?--([a-z0-9][a-z0-9-]*)/.exec(l);
    if (m && !out[at].includes(m[1])) out[at].push(m[1]);
  }
  return at ? out : null;
};
/** r17035 (lane bl-storage): THE SAME LINES' SHAPES → { name: { takes: does it take the next word, short } }. A flag's line is its short form, its name and, for one that takes a value, that
 *  value's kind behind ONE space (`--transfers int   …`); a yes or no has none (two spaces or more), and `count` (-v) takes nothing. A text without such lines: {} */
export const shapesOfHelp = (help) => {
  const out = {}; let at = false;
  for (const l of String(help || '').split('\n')) {
    if (/^Flags:\s*$/.test(l) || / \(flag group [^)]+\):\s*$/.test(l)) { at = true; continue; }
    const m = at && /^\s+(?:-(\w), )?--([a-z0-9][a-z0-9-]*)(?: (\S+))?(?:\s{2,}|\s*$)/.exec(l);
    if (m) out[m[2]] = { takes: !!m[3] && m[3] !== 'count', short: m[1] || null };
  }
  return out;
};
