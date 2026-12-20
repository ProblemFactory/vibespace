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
