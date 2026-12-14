// B-3972 unit (ii-c) (主开发 r11806 (B), r11876): a remote start's line is the ONE builder's form (src/remote-command.js) —
// `sh -c '<script>' sh '<arg>'…`, every argument ENCODED (each byte outside [A-Za-z0-9._/-] as printf's %b octal \0ooo). A suite that
// judges what a start hands that machine reads it DECODED through this one helper, never by the raw encoded text.

/** the builder's form parsed: { script, args (decoded, UTF-8) } — or null when the string is not that form */
export function builtParts(cmd) {
  if (typeof cmd !== 'string' || !cmd.startsWith("sh -c '")) return null;
  let i = 7, script = '';
  for (;;) {
    const j = cmd.indexOf("'", i);
    if (j < 0) return null;
    script += cmd.slice(i, j);
    if (cmd.startsWith("'\\''", j)) { script += "'"; i = j + 4; continue; }
    i = j + 1; break;
  }
  const rest = cmd.slice(i);
  if (!/^ sh(?: '[^']*')*$/.test(rest)) return null;
  return { script, args: [...rest.matchAll(/ '([^']*)'/g)].map((m) => decodeArg(m[1])) };
}

/** one encoded argument → its text: \0ooo is the byte ooo (octal), every other character itself */
export function decodeArg(enc) {
  const bytes = [];
  for (let k = 0; k < enc.length;) {
    if (enc[k] === '\\' && enc[k + 1] === '0' && /^[0-7]{3}$/.test(enc.slice(k + 2, k + 5))) { bytes.push(parseInt(enc.slice(k + 2, k + 5), 8)); k += 5; }
    else { bytes.push(enc.charCodeAt(k)); k++; }
  }
  return Buffer.from(bytes).toString('utf8');
}

/** a start's line as a suite reads its words: the builder's form as its script followed by its decoded arguments (space-joined);
 *  any other string as it is */
export function readable(cmd) {
  const p = builtParts(cmd);
  return p ? [p.script, ...p.args].join(' ') : String(cmd ?? '');
}
