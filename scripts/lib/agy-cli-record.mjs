// THE RECORD OF THE INSTALLED ANTIGRAVITY CLI (B-2063 unit 1, lane bl-ci, 主开发 r15107) — PURE: file names and printed texts in,
// facts and words out. Nothing here starts a program, reads a file or asks a clock: scripts/test-agy-cli-probe.mjs (heavy, by word)
// is the one caller that runs the program, inside its fence; the fast suite test-agy-harness ㉞ drives every function here on planted
// texts, each with its red.
//   WHICH RECORD (planFor): scripts/fixtures/antigravity-cli-<version>.json. The CLI updates itself within days, so a version with no
//     record of its own is judged against the NEWEST one, by number (1.10.0 is newer than 1.6.1), and one line says so. Before this
//     unit such a version skipped the whole suite, and no version after 1.4.3 was ever read.
//   THE HELP (helpOf, missingFlags, newFlags): a flag the record has and the program lost is named; a flag more is no fault.
//   THE PRINTED RECORD (recordOf, printedRecord): what `--record` prints, in the shape of the fixtures. A LINK KEEPS ITS PLACE AND
//     LOSES ITS QUERY (cutLinks): the sign-in link carries a client id and a state. Then the text to print is read once more: a piece
//     of the link that is still there means NOTHING is printed (linkLeft), said without the piece itself.
//   NO PERSON AND NO MACHINE (hiddenOf): the places and names a start could print, each with its stand-in — the suite hands the same list
//     to the record and to the comparison (startOf), so a record is compared as it was kept.

const VERSION = '\\d+\\.\\d+\\.\\d+[\\w.+-]*';   // three numbers and what a build may hang on them (1.7.0-rc.1): the file's name and the stated version read ONE form
const FILE_RE = new RegExp(`^antigravity-cli-(${VERSION})\\.json$`);
export const recordFile = (version) => `antigravity-cli-${version}.json`;
/** two versions, part by part as numbers; a build ahead of its release (1.7.0-rc.1) is older than the release → below 0, 0 or above 0 */
export function byNumber(a, b) {
  const [x, y] = [a, b].map((v) => { const [, core, rest] = /^([\d.]*)(.*)$/.exec(String(v)); return { parts: core.split('.').map((n) => parseInt(n, 10) || 0), rest }; });
  for (let i = 0; i < Math.max(x.parts.length, y.parts.length); i++) { const d = (x.parts[i] || 0) - (y.parts[i] || 0); if (d) return d; }
  return x.rest === y.rest ? 0 : !x.rest ? 1 : !y.rest ? -1 : x.rest.localeCompare(y.rest, 'en', { numeric: true });
}
/** the recorded versions among a folder's file names, oldest first */
export const recordedIn = (names) => (names || []).map((n) => FILE_RE.exec(String(n))).filter(Boolean).map((m) => m[1]).sort(byNumber);
/** the version number in what `--version` printed, or null */
export function statedVersion(text) {
  const m = new RegExp(`(?:^|\\s)v?(${VERSION})(?=\\s|$)`).exec(String(text || ''));
  return m ? m[1] : null;
}
/** which record judges `version`, among the folder's `names` → { act: 'run', against, own, line } or { act: 'red', why } */
export function planFor(names, version) {
  const have = recordedIn(names);
  if (!version) return { act: 'red', why: 'the program states no version number (--version)' };
  if (!have.length) return { act: 'red', why: `no record stands in scripts/fixtures (${recordFile('<version>')})` };
  const own = have.includes(version), against = own ? version : have[have.length - 1];
  return { act: 'run', against, own, line: own ? `agy ${version}, measured against its own record` : `agy ${version}, measured against ${against} (the newest record; it has none of its own)` };
}

/** what `--help` lists: { flags: { name: words }, subcommands: [names] } — a flag's line is two spaces, the flag, its words */
export function helpOf(text) {
  const flags = {}, subcommands = [];
  let inCommands = false;
  for (const line of String(text || '').split('\n')) {
    if (/^\S/.test(line)) { inCommands = /commands?:?\s*$/i.test(line); continue; }   // a heading at the margin
    const flag = /^ {2}(-{1,2}[\w-]+)(?:\s{2,}(\S.*))?\s*$/.exec(line);
    if (flag) { flags[flag[1]] = (flag[2] || '').trim(); continue; }
    const cmd = inCommands && /^ {2}([a-z][\w-]*)(?:\s{2,}\S.*)?\s*$/.exec(line);
    if (cmd) subcommands.push(cmd[1]);
  }
  return { flags, subcommands };
}
/** the flags of `record` that `flags` (helpOf's) lacks, by name */
export const missingFlags = (record, flags) => Object.keys(record.help.flags).filter((f) => !(f in flags));
/** the flags of `flags` that `record` lacks, by name */
export const newFlags = (record, flags) => Object.keys(flags).filter((f) => !(f in record.help.flags));

/** every link of `text` without its query and its fragment */
export const cutLinks = (text) => String(text).replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi, (link) => { const at = link.search(/[?#]/); return at < 0 ? link : `${link.slice(0, at)}?<redacted>`; });
/** what the sign-in links of `raw` carry that no record may hold: their client ids, states and the like, as printed and decoded */
export function linkSecrets(raw) {
  const out = new Set();
  const text = String(raw || '').replace(/\\u0026/gi, '&');   // a Go program's JSON writes «&» so
  for (const m of text.matchAll(/[?&#](?:client_id|state|code_challenge|nonce|login_hint)=([^&#\s"\\]+)/gi)) {
    let plain = m[1]; try { plain = decodeURIComponent(m[1]); } catch { }
    for (const v of [m[1], plain]) if (v.length >= 8) out.add(v);
  }
  return [...out];
}
/** the first sign that a piece of a sign-in link stands in `text` (never the piece itself), or null */
export function linkLeft(text, raw = '') {
  const word = /client_id|code_challenge|login_hint|\bstate(?:=|%3D)|googleusercontent\.com/i.exec(text);
  if (word) return `the link's «${word[0]}»`;
  return linkSecrets(raw).some((v) => text.includes(v)) ? 'a value the link carried' : null;
}

const NOBODY = /^(?:root|user|localhost|agy|result)$/i;   // a name that says no one, or a word the program's own lines hold (hidden, a true record would read false)
/** what no record may name, each with its stand-in: the scratch home, the program's place, the person's own folders, then the machine's and
 *  the person's names, the longest first (one may be the beginning of the other: its rest would stay) — a name of ANY length, where it
 *  stands as a word (a flag's own name is never touched) */
export function hiddenOf({ scratch = '', program = '', homes = [], machine = '', user = '' }) {
  const word = (name) => new RegExp(`(?<!(?:^|[\\s[(,|])--?[\\w-]*)(?<![A-Za-z0-9])${name.replace(/[^\w]/g, '\\$&')}(?![A-Za-z0-9])`, 'gm');
  const names = [[machine, '<machine>'], [String(machine).split('.')[0], '<machine>'], [user, '<user>']].filter(([n]) => n && !NOBODY.test(n)).sort(([a], [b]) => b.length - a.length).map(([n, to]) => [word(String(n)), to]);
  const places = [[scratch, '<home>'], [program, '<agy>'], ...homes.map((h) => [h, '<their home>'])].filter(([p]) => p && p !== '/');
  return places.sort(([a], [b]) => b.length - a.length).concat(names);   // the longest place first: a folder inside another keeps its own stand-in
}
/** what one start printed, ready to be kept: links cut, each [text or word, stand-in] of `hide` replaced */
const cleaner = (hide) => (text) => hide.reduce((s, [from, to]) => s.split(from).join(to), cutLinks(text));
const linesOf = (text) => String(text || '').split('\n').map((l) => l.trimEnd()).filter(Boolean);
const deep = (v, clean) => (typeof v === 'string' ? clean(v) : Array.isArray(v) ? v.map((x) => deep(x, clean)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), deep(x, clean)])) : v);
/** one start of the program as a record keeps it → { argv, ended, stderr: [lines], stdout } — stdout's JSON lines as values, one alone as itself */
export function startOf(run, hide = []) {
  const clean = cleaner(hide), out = linesOf(run.out).map((l) => { try { return deep(JSON.parse(l), clean); } catch { return clean(l); } });
  return { argv: run.argv, ended: run.ended, stderr: linesOf(run.err).map(clean), stdout: out.length === 1 ? out[0] : out };
}
/** THE RECORD, in the fixtures' shape. `help` = the help text; `stream` / `slash` = { argv, ended, out, err }; `hide` = hiddenOf's pairs */
export function recordOf({ version, measuredAt, help, stream, slash = null, hide = [] }) {
  const clean = cleaner(hide), listed = helpOf(clean(help));
  return {
    _comment: `The Antigravity CLI (agy) ${version} as it answered OFFLINE, printed by \`node scripts/test-agy-cli-probe.mjs --record\`: inside bwrap --unshare-net, a scratch HOME, no session bus, nothing signed in. provenance 'binary' = the program's own output. A link's query is cut (the sign-in link carries a client id and a state).`,
    cli: 'agy', version, measuredAt,
    help: { provenance: 'binary', flags: listed.flags, subcommands: listed.subcommands, text: String(clean(help)).split('\n').map((l) => l.trimEnd()) },
    unauthenticated: { provenance: 'binary', streamPipe: { provenance: 'binary', stdin: 'a pipe (how the wrapper runs it)', ...startOf(stream, hide) } },
    ...(slash ? { slashHelp: { provenance: 'binary', stdin: 'a closed pipe', ...startOf(slash, hide) } } : {}),
  };
}
/** the text to print, read once more against the raw output it came from and the places it may not name → { text } or { text: null, refused } */
export function printedRecord(record, raw = '', hide = []) {
  const text = `${JSON.stringify(record, null, 2)}\n`, left = linkLeft(text, raw) || (hide.some(([from]) => typeof from === 'string' && text.includes(from)) ? 'a folder of this machine' : null);
  return left ? { text: null, refused: `NOT PRINTED: ${left} still stands in the record` } : { text, refused: null };
}
