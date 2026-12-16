'use strict';
// ONE TEXT PER FREE-TEXT COMMAND (lane cli-one-text-arg, the owner 2026-10-14) — THE rule the four agent CLIs share
// (data/bin/vibespace-msg, -channels, -ask, -task). PURE: imports nothing (the file reads go through the `io` the CLI
// hands in). In a checkout a CLI reads this file; on a host with no checkout it reads the boot-time copy
// `agent-cli-text.js` beside it (src/server/agent-tool-generators.js; hosts.js AGENT_TOOLS ships it).
//
// THE INCIDENT: an agent ran `vibespace-channels reply lark/<conv> "…若对照"有源码权限的人 vs 人员名单"会对不上。…" --to <id>`.
// The inner `"` closed the shell string, so the shell handed the CLI three words: `…若对照有源码权限的人`, `vs` and
// `人员名单会对不上。…`. The CLI sent the first one and DROPPED the rest without a word: the person read a message cut
// off mid-sentence, and the agent never learned it. vibespace-msg send / vibespace-ask / vibespace-task progress and
// backlog-add had the same shape (msg and channels dropped the extra words, ask and task joined them and lost the quotes).
//
// THE RULE:
//   ① a free-text command takes ONE text. ANY word after its named arguments is REFUSED by name (exit 2, nothing
//     sent): the refusal quotes the first stray word and says the likely cause. Joining them is never offered — a join
//     hides the same bug.
//   ② two safe doors for long or quoted text: `--text-file <path>` and `--text -` (stdin, a heredoc). A command with a
//     long --detail also takes `--detail-file <path>` (`-` = stdin). The text is the file's bytes as UTF-8 with ONE
//     trailing newline trimmed; the size bound is the route's own (the usage says it per command).
//   ③ the route answers how many characters it KEPT (`chars`, `detailChars` — counted by chars() below) and the CLI
//     echoes `sent: N characters`. A cut that one argument could still carry (a `$(…)` the shell ate) or a cut the
//     route made itself is then visible on the confirmation.

const STRAY_EXIT = 2;

/** Characters as a person counts them: code points (a CJK character, an emoji = 1), never UTF-16 units. */
function chars(s) {
  let n = 0;
  for (const _ of String(s ?? '')) n++;   // eslint-disable-line no-unused-vars
  return n;
}

/** A file's (or stdin's) text: ONE trailing newline trimmed (a heredoc's / an editor's), nothing else. */
function trimOnce(s) { return String(s).replace(/\r?\n$/, ''); }

/** Pull the text doors out of argv. `fields` = the text fields this command has ('text', 'detail').
 *   --text <text> | --text=<text>        the text as one argument (`-` = read stdin)
 *   --text-file <path> | --text-file=<path>   the file's text (`-` = stdin)
 *   --detail-file <path> | --detail-file=<path>   (only when 'detail' is a field)
 *  → { argv (the rest, in order), doors: { text?: {value}|{file}|{stdin:true}, detail?: {file}|{stdin:true} }, error } */
function takeDoors(argv, fields = ['text']) {
  const rest = [];
  const doors = {};
  const want = new Set(fields);
  const set = (field, door, flag) => {
    if (doors[field]) return `${flag}: the ${field} is given twice — give it once`;
    doors[field] = door;
    return null;
  };
  const list = Array.isArray(argv) ? argv : [];
  for (let i = 0; i < list.length; i++) {
    const a = String(list[i]);
    const m = /^--(text|text-file|detail-file)(?:=([\s\S]*))?$/.exec(a);
    const field = m ? (m[1] === 'detail-file' ? 'detail' : 'text') : null;
    if (!m || !want.has(field)) { rest.push(list[i]); continue; }
    let v = m[2];
    if (v === undefined) {
      if (list[i + 1] === undefined) return { argv: rest, doors, error: `--${m[1]} needs a value: ${m[1] === 'text' ? '--text "…" or --text - (stdin)' : `--${m[1]} <path> (- = stdin)`}` };
      v = String(list[++i]);
    }
    const flag = '--' + m[1];
    const door = m[1] === 'text' && v !== '-' ? { value: v, flag } : v === '-' ? { stdin: true, flag } : { file: v, flag };
    const err = set(field, door, flag);
    if (err) return { argv: rest, doors, error: err };
  }
  if (doors.text && doors.text.stdin && doors.detail && doors.detail.stdin) return { argv: rest, doors, error: 'only one text can come from stdin (-) — put the other in a file' };
  return { argv: rest, doors, error: null };
}

/** Read ONE door through the CLI's io = { readFile(path) → string (utf8), readStdin() → string, stdinIsTTY: bool }.
 *  → { text } | { error } (the error names the flag and the cause; nothing is sent after one). */
function readDoor(door, io) {
  if (!door) return { text: undefined };
  if (door.value !== undefined) return { text: door.value };
  try {
    if (door.stdin) {
      if (io && io.stdinIsTTY) return { error: `${door.flag} - reads the text from stdin, but nothing is piped in (stdin is a terminal or /dev/null) — feed it a heredoc (<<'EOF' … EOF) or a pipe; nothing was sent` };
      return { text: trimOnce(io.readStdin()) };
    }
    return { text: trimOnce(io.readFile(door.file)) };
  } catch (e) {
    const code = e && e.code;
    const why = code === 'ENOENT' ? 'no such file' : code === 'EISDIR' ? 'it is a directory' : code === 'EACCES' ? 'it cannot be read' : String((e && e.message) || e);
    return { error: `${door.flag} ${door.stdin ? '-' : door.file}: ${why} — nothing was sent` };
  }
}

/** The command's text: the positional OR its door — never both (`given` = how the other copy was given, for the
 *  sentence: 'as an argument' for a text, 'by --detail' for a detail). → { text } | { error } */
function textOf(positional, door, io, given = 'as an argument') {
  if (door && positional !== undefined) return { error: `the ${door.flag === '--detail-file' ? 'detail' : 'text'} is given twice — ${given} and by ${door.flag}; give it once — nothing was sent` };
  if (!door) return { text: positional };
  return readDoor(door, io);
}

/** The command's positional words, in order, for a CLI that finds its flags by name (vibespace-channels).
 *  spec = { valued: [flags that take the next word], optional: [flags that take it unless it starts with --],
 *  bare: [flags that take nothing] }; a `--x=v` word takes nothing. → [{ word, at, after }] — `after` = a flag
 *  the spec does not know right before the word (the refusal says it is not an option), else null. */
/** THE SCAN (主开发 r12702): a command's WORDS and the FLAGS it carries, with the flag law's OWN idea of a flag (FLAG_WORD: two
 *  dashes and a letter — «--- Summary», «-->» and «--» are words, as the law lets them pass). A valued flag takes the next word as
 *  its value whatever it is, an optional one the next word, a multi one every following word (r12720 f: as the law takes them);
 *  `--x=v` is one flag; an optional or multi flag never takes a word that begins with two dashes (the flag law's own rule,
 *  unknownFlagOf). → { words: [{ word, at, after }], flags: [{ name, at, bare, value, values }] } — `at` = the index in
 *  `argv`; `after` = an unknown flag right before the word; `bare` = a flag the spec names bare. Its callers: positionals (its
 *  words), vibespace-channels (every verb's words and the card flag's fact), vibespace-ask (the card flag's fact). */
function scanArgs(argv, spec = {}) {
  const valued = new Set(spec.valued || []), optional = new Set(spec.optional || []), multi = new Set(spec.multi || []), bare = new Set(spec.bare || []);
  const words = [], flags = [];
  const list = Array.isArray(argv) ? argv : [];
  const isFlag = (w) => w !== undefined && FLAG_WORD.test(String(w));
  let unknownBefore = null;
  for (let i = 0; i < list.length; i++) {
    const a = String(list[i]);
    if (!isFlag(a)) { words.push({ word: a, at: i, after: unknownBefore }); unknownBefore = null; continue; }
    const eq = a.indexOf('=');
    if (eq > 0) { flags.push({ name: a.slice(0, eq), at: i, value: a.slice(eq + 1) }); unknownBefore = null; continue; }
    if (valued.has(a)) { flags.push({ name: a, at: i, value: list[i + 1] }); i++; unknownBefore = null; continue; }
    if (optional.has(a)) { const f = { name: a, at: i }; if (list[i + 1] !== undefined && !String(list[i + 1]).startsWith('--')) f.value = list[++i]; flags.push(f); unknownBefore = null; continue; }
    if (multi.has(a)) { const f = { name: a, at: i, values: [] }; while (list[i + 1] !== undefined && !String(list[i + 1]).startsWith('--')) f.values.push(list[++i]); flags.push(f); unknownBefore = null; continue; }
    flags.push({ name: a, at: i, bare: bare.has(a) });
    unknownBefore = bare.has(a) ? null : a;
  }
  return { words, flags };
}
/** 主开发 r12720 (d): a text door whose VALUE spells one of the command's own flags (`reply <conv> --text --card-address`: the
 *  value forgotten) → { error } — the refusal sentence, by name; else null. `doors` = takeDoors' answer, `spec` = the command's
 *  flag table. Its callers: vibespace-channels (a text verb's row), vibespace-ask (its ask row). */
function doorSpellsFlag({ tool, doors, spec = {}, nothing = 'nothing was sent' } = {}) {
  const names = new Set([...((spec && spec.valued) || []), ...((spec && spec.optional) || []), ...((spec && spec.multi) || []), ...((spec && spec.bare) || []), '--text', '--text-file', '--detail-file']);   // r12763 (c): the text doors' own names too
  for (const d of Object.values((doors && doors.doors) || {})) {
    const v = d && typeof d.value === 'string' ? d.value.trim() : '';
    if (v && names.has(v)) return { error: `${tool}: refused — the value of ${d.flag} is «${v}», one of this command's own flags (its value was forgotten); ${nothing} — write the text right after ${d.flag}, or use --text-file <path> / --text - (stdin)` };
  }
  return null;
}
/** the WORDS of a command as the scan finds them (scanArgs) — [{ word, at, after }] */
function positionals(argv, spec = {}) { return scanArgs(argv, spec).words; }

const quote = (w) => JSON.stringify(String(w).length > 40 ? String(w).slice(0, 40) + '…' : String(w));

/** THE refusal (① above), or null when nothing is stray.
 *  tool = 'vibespace-channels reply'; what = 'a message' | 'the question' | …; strays = the words after the named
 *  arguments, in order; after = an unknown flag right before the first stray (positionals()); detail = the command
 *  also has --detail (its door is named too). */
function strayRefusal({ tool, what = 'a message', strays, after = null, detail = false, remedy = null }) {
  const s = (strays || []).map(String);
  if (!s.length) return null;
  const n = s.length;
  const head = `${tool}: refused — ${what} is ONE argument — ${n} more word${n === 1 ? '' : 's'} followed it (${quote(s[0])}${n > 1 ? ', …' : ''})`;
  if (/^--?[A-Za-z]/.test(s[0])) return `${head}: ${quote(s[0])} is not an option of ${tool}; run ${tool.split(' ')[0]} with no arguments for its usage — nothing was sent`;
  if (after) return `${head}: ${quote(after)} is not an option of ${tool}, so the word after it stood alone; run ${tool.split(' ')[0]} with no arguments for its usage — nothing was sent`;
  return `${head}: a quote in the text probably closed early; ${remedy || `put the text in a file (--text-file <path>) or on stdin (--text -)${detail ? ' — a long --detail in --detail-file <path>' : ''}, or escape the inner quotes`} — nothing was sent`;
}

// ── THE FLAG LAW (lane bl-mail; agent feedback fb-a20a009e99, 主开发 r6017 / r6135) ─────────────────────────────────────
// A TOOL REFUSES A FLAG IT DOES NOT KNOW, BY NAME, EXIT 2 (STRAY_EXIT), AND SENDS OR FILES NOTHING. An agent ran
// `vibespace-channels reply <conv> --body-file <path>`: the flag stood in the text's place and «--body-file» was proposed to a
// person; the four CLIs beside it left an unknown flag in the text's place too (a mistyped flag became a message). Each CLI
// names each verb's flags in ONE table of its own; THIS is the one judge of them all.
//   spec = { valued: [take the next word], optional: [take it unless it starts with --], multi: [take every next word until
//            one that starts with --], bare: [take nothing], eq: true | [flags that may also be written --flag=value] }
// Only a FLAG-SHAPED word is judged (--name or --name=value); a plain word, a single-dash word and the words a flag takes
// are never judged — a text that BEGINS with -- is carried by --text-file / --text - (the refusal says so).
const FLAG_WORD = /^--[A-Za-z][A-Za-z0-9-]*(=[\s\S]*)?$/;
/** The first flag-shaped word of `argv` the spec does not name → { word, name, known } (known = a flag the spec names, written
 *  in a --flag=value form it does not take), or null when every flag is named. */
function unknownFlagOf(argv, spec = {}) {
  const valued = new Set(spec.valued || []), optional = new Set(spec.optional || []), multi = new Set(spec.multi || []), bare = new Set(spec.bare || []);
  const known = (f) => valued.has(f) || optional.has(f) || multi.has(f) || bare.has(f);
  const eqOk = (f) => (spec.eq === true ? valued.has(f) || optional.has(f) || multi.has(f) : Array.isArray(spec.eq) && spec.eq.includes(f));
  const list = Array.isArray(argv) ? argv : [];
  for (let i = 0; i < list.length; i++) {
    const a = String(list[i]);
    if (!FLAG_WORD.test(a)) continue;
    const at = a.indexOf('='), name = at > 0 ? a.slice(0, at) : a;
    if (at > 0) { if (eqOk(name)) continue; return { word: a, name, known: known(name) }; }
    if (valued.has(a)) { i++; continue; }
    if (optional.has(a)) { if (list[i + 1] !== undefined && !String(list[i + 1]).startsWith('--')) i++; continue; }
    if (multi.has(a)) { while (list[i + 1] !== undefined && !String(list[i + 1]).startsWith('--')) i++; continue; }
    if (bare.has(a)) continue;
    return { word: a, name, known: false };
  }
  return null;
}
/** THE refusal's one sentence: the word as typed, the command's OWN flags (its table's, then its text doors), where a text
 *  that begins with -- goes, and the usage. tool = 'vibespace-msg send'; doors = the command's text doors (they left argv
 *  before the judge); usage = how its usage is printed; nothing = 'nothing was sent' | 'nothing was filed' | … */
function flagRefusal({ tool, u, spec = {}, doors = [], usage = null, nothing = 'nothing was sent' }) {
  const head = `${tool}: refused — ${JSON.stringify(String(u.word))}`;
  if (u.known) return `${head}: give ${u.name}'s value as its own word (${u.name} <value>) — ${nothing}`;
  const all = [...(spec.valued || []), ...(spec.optional || []), ...(spec.multi || []), ...(spec.bare || []), ...doors];
  return `${head} is not an option of ${tool} (${all.length ? `its options: ${all.join(' ')}` : 'it takes no option'}${doors.length ? '; a text that begins with -- goes by --text-file <path> or --text -' : ''}); ${usage || `run ${String(tool).split(' ')[0]} with no arguments for its usage`} — ${nothing}`;
}
/** THE call a CLI makes, before any request: → null (every flag named), or { error: the refusal's sentence, word } — the CLI
 *  prints `error` and exits STRAY_EXIT; nothing is sent or filed. spec null (a verb the CLI does not table) ⇒ null. */
function flagLaw({ tool, argv, spec, doors = [], usage = null, nothing = 'nothing was sent' } = {}) {
  if (!spec) return null;
  const u = unknownFlagOf(argv, spec);
  return u ? { error: flagRefusal({ tool, u, spec, doors, usage, nothing }), word: u.word } : null;
}

/** The echo (③): `sent: N characters` from the route's count; when the route kept fewer than this CLI handed it, the
 *  cut is SAID. An older route that does not count ⇒ this CLI's own count of what it sent.
 *  lane bl-msg B-3e61: a route that names what the secret belt MASKED (`masked`: the heads as written) is told that — the
 *  count moved because a value became «redacted», never because the end was cut (four sightings read it as a length cap). */
function sentLine({ chars: kept, detailChars, masked, maskedMore, scrubbed } = {}, text, detail) {
  const given = chars(String(text ?? '').trim());   // routes trim the ends; that is not a cut
  const n = Number.isFinite(kept) ? kept : chars(text);
  let line = `sent: ${n} character${n === 1 ? '' : 's'}`;
  const said = Array.isArray(masked) ? masked.filter((x) => typeof x === 'string' && x).slice(0, 8) : [];
  // B-4f7f (主开发 r2804): a route that COUNTS the spans its scrub changed is told so, whether or not it names a head — the sender knows
  // that what arrived is not what it wrote (a count, never the words)
  const spans = Number.isInteger(scrubbed) && scrubbed > 0 ? scrubbed : 0;
  if (spans) line += ` — the secret belt changed ${spans} span${spans === 1 ? '' : 's'} of it to «redacted», so what arrived is not what you wrote${said.length ? ` (a value at ${said.map((x) => `«${x}»`).join(', ')}${maskedMore ? ' and more' : ''})` : ''}`;
  else if (said.length) line += ` — the secret belt masked the value at ${said.map((x) => `«${x}»`).join(', ')}${maskedMore ? ' and more' : ''} (each now «redacted»)`;
  else if (n < given) line += ` — ${given} were given: the last ${given - n} were CUT`;
  if (typeof detail === 'string' && detail.trim()) {
    const dGiven = chars(detail.trim());
    const d = Number.isFinite(detailChars) ? detailChars : chars(detail);
    line += ` + --detail ${d}`;
    if (d < dGiven) line += ` (${dGiven} were given: the last ${dGiven - d} were CUT)`;
  }
  return line;
}

/** THE flow of one free-text slot, in order: a door the CLI could not take → a stray word → the text (the argument or
 *  its door, never both). doors = takeDoors()'s answer. → { text } | { error } (the whole sentence; exit STRAY_EXIT). */
function oneText({ tool, what, positional, strays, after = null, detail = false, doors, io }) {
  if (doors && doors.error) return { error: `${tool}: refused — ${doors.error} — nothing was sent` };
  const stray = strayRefusal({ tool, what, strays, after, detail });
  if (stray) return { error: stray };
  const t = textOf(positional, doors && doors.doors ? doors.doors.text : null, io);
  return t.error ? { error: `${tool}: refused — ${t.error}` } : t;
}

// ── THE AGENT CHANNEL SEARCH ANSWER'S WORDS (lane search-no-group-log, a gate red 2026-10-21) ─────────────────────────
// The agent search door answers FACTS and a `saidKind` KEY (src/channel-search.js SR.searchSaidKind), never the caller's
// typed query — so a cleared record's word can never ride back in the answer (test-record-clear-walk). The CLI words the
// key HERE with its OWN local `q` (its argv): the same sentences the server used to send. ONE place, rendered CLI-side
// (src/channel-search.js re-exports searchSaid / HIDDEN_TEXT / SHARE_DOOR; its PURE searchAnswer = searchSaid(kind, f)).
const SEARCH_SHARE_DOOR = "Channels › the conversation's ⋯ or the account's ⋯ → Grant access…";
/** THE ONE SENTENCE for hits the caller may not read — the same bytes whatever matched, however much, wherever. */
const SEARCH_HIDDEN_TEXT = `matches exist that you cannot read — ask the user to share them with you (${SEARCH_SHARE_DOOR}).`;
/**
 * THE WORDS of an agent's search, from the server's `saidKind` KEY + the caller's OWN `q` (never the server's) →
 * `[line…]`, printed after the rows it may read. `hiddenMatch` (a flag on the answer) appends the existence sentence —
 * never a count, an account, a title or a word of it. `saved` = the saved hits the CLI printed first (`--full`).
 */
function searchSaid(kind, { q = '', saved = null, hiddenMatch = false } = {}) {
  const words = `"${String(q)}"`;
  const hid = hiddenMatch === true ? [SEARCH_HIDDEN_TEXT] : [];
  switch (kind) {
    case 'none': return [`nothing matches ${words}.`];
    case 'none-readable': return [`nothing you can read matches ${words}.`, ...hid];
    case 'none-not-shared': return [`nothing you can read matches ${words} — no conversation of the connected channels is shared with you (ask the user to grant access).`];
    case 'full-added-unknown': return [`the account's own search added nothing you can read to what is saved here for ${words}.`, ...hid];
    case 'full-added-beyond': { const n = Math.max(0, Math.floor(Number(saved) || 0)); return [`the account's own search added nothing beyond the ${n} saved ${n === 1 ? 'hit' : 'hits'} above.`, ...hid]; }
    case 'full-none-either': return [`the account's own search found nothing you can read for ${words} either.`, ...hid];
    case 'hits': return hid;
    default: return hid;
  }
}

/** B-5ab4 step 4 (主开发 r10121): THE READ-ONCE WALK's words to an agent, ONE place. The walk's ORDER (said with «more remains»), and at
 *  the scan's END what arrived while it ran (`newDuring`: a count over the conversations it may read, null = not known) and the logs
 *  rewritten under it — never «missed» (nothing stored before the search began is left out). → [line…] */
const SEARCH_ORDER_TEXT = 'this search walks the conversations in a fixed order, not by time — the newest hits may be in a later answer';
function searchEndWords({ newDuring, rewritten = 0 } = {}) {
  const out = [];
  // 主开发 r10219 (1): «saved» (an older page landed counts too), «to be sure they are included» (never overstated as missing)
  if (newDuring === null) out.push('messages may have been saved while this search ran — ask again to be sure they are included');
  else if (Number(newDuring) > 0) out.push(`${Number(newDuring)} conversation(s) got messages saved while this search ran — ask again to be sure they are included`);
  if (Number(rewritten) > 0) out.push(`hits of ${Number(rewritten)} conversation(s) may repeat — they were rewritten while this search ran`);
  return out;
}

/** THE FOR-YOU URGENCIES (lane job-notify-user r3): the ONE set the For-you store takes (src/user-todos.js reads and
 *  exports it as URGENCIES) and every agent CLI offers — vibespace-ask --urgency, vibespace-job notify-cron --urgency. It
 *  rides here because this file ships beside the CLIs on a host with no checkout (a CLI cannot require the store); the
 *  r2 CLI kept its own low|normal|high and refused the store's 'urgent' with a reason that was false. */
const FOR_YOU_URGENCIES = Object.freeze(['low', 'normal', 'high', 'urgent']);

module.exports = { FOR_YOU_URGENCIES, STRAY_EXIT, chars, trimOnce, takeDoors, readDoor, textOf, positionals, scanArgs, doorSpellsFlag, strayRefusal, FLAG_WORD, unknownFlagOf, flagRefusal, flagLaw, sentLine, oneText, searchSaid, SEARCH_HIDDEN_TEXT, SEARCH_SHARE_DOOR, SEARCH_ORDER_TEXT, searchEndWords };
