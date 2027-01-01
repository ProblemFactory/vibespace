// THE TIMELINE OF ONE SCENE (row B-1c52): what an interactive Claude Code showed, called and said, as text a person can read. The
// fixtures of scripts/fixtures/interactive-screens/ are timelines of the real program; the bench (interactive-bench.mjs) writes the
// same form for whatever it plays, so a run and a recording are compared line for line. PURE: text in, text out.
//
//   screen NAME cursor=x,y      then its rows, each behind «|»; «~200» = so many empty rows
//   call EVENT {…}              one call to our hooks: only the fields of CALL_FIELDS, long words cut
//   end EVENT by the program    the program closed a call we still held
//   word 7501 … / word 133 …    what it told its terminal (base64 opened: msg=(…))
//   record busy                 its own record sessions/<pid>.json changed
//   file user tool_result       a row of the conversation's file: who, and the kind of its first block (its own notes left out)
//   verdict OK … / exit …       a point of the walk; how it ended
export const MADE_ROOT = '/made/world';
export const CALL_FIELDS = Object.freeze({ SessionStart: ['source'], UserPromptSubmit: ['permission_mode', 'prompt'], PreToolUse: ['tool_name', 'tool_input'], PermissionRequest: ['tool_name', 'tool_input', 'permission_suggestions'], PostToolUse: ['tool_name'], Stop: ['last_assistant_message'], StopFailure: ['error', 'last_assistant_message'], Interrupt: ['source', 'reason', 'via'], SessionEnd: ['reason'], PreCompact: ['trigger'], PostCompact: ['trigger'], SubagentStart: [], SubagentStop: ['last_assistant_message'], MessageDisplay: ['delta'] });

const clip = (v) => (typeof v === 'string' ? (v.length <= 200 ? v : `${v.slice(0, 200)}…+${v.length - 200}`) : Array.isArray(v) ? v.map(clip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clip(x)])) : v);
export function keptOf(ev, body) {
  const out = {}; for (const k of CALL_FIELDS[ev] || []) if (body[k] !== undefined) out[k] = body[k];
  if (body.agent_id) out.helper = true;
  if (/^<task-notification>/.test(out.prompt || '')) out.prompt = '(the end of a helper)';   // the program's own words, not a person's
  return out;
}

/** a cleaner for one made-up world: its folder, ids and generated names → always the same ones, so nothing of the machine is written */
export function cleaner(root) {
  const ids = new Map(), helpers = new Map(), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const coded = root.replace(/[/._]/g, '-'), CALLER = new RegExp(`[^\\s[]+ \\S+interactive-call\\.mjs (\\w+)|http://127\\.0\\.0\\.1:\\d+/call/(\\w+)`, 'g');
  const clean = (s) => String(s).replace(CALLER, (m, a, b) => `our-call ${a || b}`).replace(new RegExp(esc(coded), 'g'), '-made-world').replace(new RegExp(esc(root), 'g'), MADE_ROOT)
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (u) => { if (!ids.has(u)) ids.set(u, `00000000-0000-4000-8000-${String(ids.size + 1).padStart(12, '0')}`); return ids.get(u); })
    .replace(/claude-\d+\/claude-settings-[0-9a-f]+\.json/g, 'claude-1000/claude-settings-0123456789abcdef.json').replace(/(\/plans\/)[a-z0-9-]+(\.md)/g, '$1quiet-walking-teapot$2')
    .replace(/\ba[0-9a-f]{16}\b/g, (h) => { if (!helpers.has(h)) helpers.set(h, `a${String(helpers.size + 1).padStart(16, '0')}`); return helpers.get(h); });
  const opened = (s, close) => s.replace(/(:(?:msg|title)=)([A-Za-z0-9+/=]+)/g, (m, k, b) => k + close(clean(Buffer.from(b, 'base64').toString('utf8'))));
  clean.word = (s) => opened(clean(s), (t) => `(${(t.length > 160 ? `${t.slice(0, 160)}…` : t).replace(/\n/g, '\\n')})`);
  /** the printed bytes themselves, for a fixture: `text` = the whole print, read as utf8 */
  clean.bytes = (text) => opened(clean(text), (t) => Buffer.from(t, 'utf8').toString('base64'));
  return clean;
}

const FOLD = 3;
/** entries [{ kind, … }] in their order → the text */
export function writeTimeline(head, entries, clean) {
  const out = [`# ${head}`];
  for (const e of entries) {
    if (e.kind === 'call') out.push(`call ${e.ev} ${clean(JSON.stringify(clip(e.data)))}`);
    else if (e.kind === 'word') out.push(`word ${clean.word(e.text)}`);
    else if (e.kind === 'screen') {
      out.push(`screen ${e.name} cursor=${e.cursor.x},${e.cursor.y}`); let empty = 0;
      for (const r of [...e.rows, null]) { if (r === '') { empty++; continue; } if (empty) out.push(...(empty > FOLD ? [`~${empty}`] : Array(empty).fill('|'))); empty = 0; if (r !== null) out.push('|' + clean(r)); }
    } else out.push(`${e.kind} ${clean(e.text)}`);
  }
  return out.join('\n') + '\n';
}

/** the text → { head, screens: [{ name, cursor, rows, record, calls, words }], after: { calls, words, records }, files, verdicts, exit } ; `after` = what
 *  came behind the last screen (all of it, where there is none); an end by SIGKILL is the bench's own, so it is none of the program's */
export function readTimeline(text) {
  const lines = text.replace(/\n$/, '').split('\n'), t = { head: lines.shift(), screens: [], files: [], verdicts: [], exit: null };
  let since = { calls: [], words: [], records: [] }, record = '', s = null;
  for (const l of lines) {
    if (l[0] === '|') { s.rows.push(l.slice(1)); continue; }
    if (l[0] === '~') { s.rows.push(...Array(Number(l.slice(1))).fill('')); continue; }
    const i = l.indexOf(' '), kind = l.slice(0, i), rest = l.slice(i + 1);
    if (kind === 'screen') { const m = /^(\S+) cursor=(\d+),(\d+)$/.exec(rest); s = { name: m[1], cursor: { x: Number(m[2]), y: Number(m[3]) }, rows: [], record, ...since }; t.screens.push(s); since = { calls: [], words: [], records: [] }; }
    else if (kind === 'call' || kind === 'end') since.calls.push(l);
    else if (kind === 'word') since.words.push(rest);
    else if (kind === 'record') { record = rest; since.records.push(rest); }
    else if (kind === 'file') t.files.push(rest);
    else if (kind === 'verdict') t.verdicts.push(rest);
    else if (kind === 'exit') t.exit = /"signal":9\b/.test(rest) ? null : rest;
    else throw new Error(`a line of no known kind: ${l.slice(0, 80)}`);
  }
  t.after = since;
  return t;
}

/** what differs from run to run of the REAL program and says nothing: seconds, clocks, the verb at a turn's end, the row about the
 *  effort (it goes after ten seconds) → the rows without them; `y` = the cursor's row, moved with them */
const EFFORT = /^effort: \w+ · \/effort$/, FULL = 400;   // the rows of the terminal every recording was made in
export function steadyRows(rows, y = 0) {
  const out = []; let at = y;
  rows.forEach((r, i) => {
    if (EFFORT.test(r)) { if (i < y) at--; return; }
    out.push(r.replace(/^\p{Lu}\p{L}+ for \d+s · done \d+:\d\d [AP]M$/u, '(the end of a turn)').replace(/^(tool: Thinking|Thought) for \d+s/, '$1 for Ns').replace(/^(Agent ".*" finished) · \d+s$/, '$1 · Ns').replace(/^\(\d+s ago\)$/, '(Ns ago)').replace(/ — \d+ seconds? ago · (\S+) · [\d.]+KB$/, ' — N seconds ago · $1 · N KB').replace(/127\.0\.0\.1:\d+/g, 'our-model'));
  });
  return { rows: out, y: at };
}

/** THE ROW ABOUT THE EFFORT GOES TEN SECONDS BEHIND THE START, wherever a scene stands by then. Where it went BEFORE a screen was filled, that screen holds one
 *  row more at its top than one that still has it: of two FULL screens, one of them with that row, the top row of the other is no difference, and its cursor
 *  goes up with it. (Where it goes while the full screen stands, nothing comes in at the top: a row less, and the two agree as they are.) */
export function besides({ rows, cursor }, other) {
  const has = (l) => l.some((r) => EFFORT.test(r)), more = rows.length === FULL && other.rows.length === FULL && has(other.rows) && !has(rows);
  return more ? steadyRows(rows.slice(1), cursor.y - 1) : steadyRows(rows, cursor.y);
}

/** A POINT THAT LISTS THE CALLS THAT CAME. The program waits for the answer of each of them before it goes on, so they have an order; but for the one that shows the words of an answer: it goes out beside whatever comes next, over a connection of
 *  its own, and which of the two is heard first is the machine's (first try of a hosted look, 12-29: Stop before it). So that one is judged as there or not there, the others by their order */
const BESIDE = new Set(['MessageDisplay']), CAME = /^((?:OK|RED) the calls that came: )(.+)$/;
const asWaited = (v) => v.replace(CAME, (m, head, l) => { const all = l.split(', '); return head + [...all.filter((e) => !BESIDE.has(e)), ...all.filter((e) => BESIDE.has(e)).map((e) => `(beside them) ${e}`)].join(', '); });

/** the recorded timeline against the played one → a list of sentences, empty when they agree. `skip` = screens
 *  left out, `order: false` = words and calls are compared as a set (helpers run beside the turn), `tail: false` = the scene was over while the program went on: what comes
 *  behind the last screen is not compared, and of the file only as many rows as both hold */
export function differences(recorded, played, { order = true, files = true, skip = [], tail = true } = {}) {
  const out = [], sorted = (l) => [...l].sort(), noId = (l) => l.map((x) => x.replace(/\ba0{8}\d{8}\b/g, 'a-helper').replace(/\bid=b[0-9a-z]{8}\b/, 'id=a-shell')), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), byName = new Map(played.screens.map((s) => [s.name, s]));
  const lists = (where, what, a, b, inOrder) => { const [x, y] = inOrder ? [noId(a), noId(b)] : [sorted(noId(a)), sorted(noId(b))]; if (same(x, y)) return; const left = [...y], miss = x.filter((l) => { const i = left.indexOf(l); if (i < 0) return true; left.splice(i, 1); return false; }); out.push(`${where}: ${what} ${miss.length || left.length ? `missing ${JSON.stringify(miss).slice(0, 400)} too many ${JSON.stringify(left).slice(0, 400)}` : `in another order: ${JSON.stringify(y).slice(0, 400)}`}`); };
  // calls race, the program does not wait for each; what it closes itself comes before it says that it ends
  const calls = (where, a, b) => { lists(where, 'calls', a, b, false); const ends = (l) => l.filter((x) => /^(?:end |call SessionEnd )/.test(x)).join('\n'); if (ends(a) !== ends(b) && same(sorted(a), sorted(b))) out.push(`${where}: what the program closes and its end come in another order: ${ends(b)}`); };
  for (const a of recorded.screens) {
    if (skip.includes(a.name)) continue;
    const b = byName.get(a.name); if (!b) { out.push(`${a.name}: no such screen was played`); continue; }
    const x = besides(a, b), y = besides(b, a);
    const n = Math.max(x.rows.length, y.rows.length); let told = 0;
    for (let i = 0; i < n && told < 4; i++) if (x.rows[i] !== y.rows[i]) { told++; out.push(`${a.name}: row ${i} is ${JSON.stringify(y.rows[i])}, recorded ${JSON.stringify(x.rows[i])}`.slice(0, 500)); }
    if (x.y !== y.y || a.cursor.x !== b.cursor.x) out.push(`${a.name}: the cursor stands at ${b.cursor.x},${y.y}, recorded ${a.cursor.x},${x.y}`);
    if (a.record !== b.record) out.push(`${a.name}: the record says «${b.record}», recorded «${a.record}»`);
    calls(a.name, a.calls, b.calls);
    lists(a.name, 'words', a.words, b.words, order);
  }
  for (const b of played.screens) if (!skip.includes(b.name) && !recorded.screens.some((a) => a.name === b.name)) out.push(`${b.name}: this screen is not in the recording`);
  if (tail) for (const r of new Set(recorded.after.records)) if (!played.after.records.includes(r)) out.push(`behind the last screen: the record never says «${r}»`);   // which of its words it says, not when: it is read from time to time
  if (tail) calls('behind the last screen', recorded.after.calls, played.after.calls); if (tail) lists('behind the last screen', 'words', recorded.after.words, played.after.words, order);
  if (recorded.exit !== played.exit) out.push(`it ends with ${played.exit || 'nothing'}, recorded ${recorded.exit || 'nothing'}`);
  const both = tail ? undefined : Math.min(recorded.files.length, played.files.length); if (files) lists('the conversation’s file', 'rows', recorded.files.slice(0, both), played.files.slice(0, both), order);
  const [said, now] = [recorded, played].map((t) => t.verdicts.map((v) => asWaited(v.replace(/(always allow access to )\/[^»]*/, '$1(the folder)')))); if (!same(said, now)) lists('the walk', 'verdicts', said, now, true);
  return out;
}

/** WHAT THE PRODUCT KNOWS FROM THE PROGRAM'S OWN WORD AND FROM NOWHERE ELSE, by name (src/interactive-claude.js TURN: a turn is over by this mark, no call of ours is asked for it). Whoever plays the scenes on a new version of Claude Code is told of it by
 *  name, also where every screen differs. → of each such word the recording has: { name, had, has }, how often it stands there and how often it came */
const LEANS = [['133 D', 'the mark at a turn\'s end (OSC 133 D)']];
export const leansOn = (recorded, played) => { const often = (t, word) => [...t.screens, t.after].flatMap((s) => s.words).filter((w) => w === word || w.startsWith(`${word};`)).length; return LEANS.map(([word, name]) => ({ name, had: often(recorded, word), has: often(played, word) })).filter((x) => x.had > 0); };
/** …over all scenes that were played, `seen` = [{ scene, name, had, has }] → { missing, lines }: said in any case, that nobody has to look for it among the differences */
export function leansSaid(seen) {
  const lines = [], less = seen.filter((x) => x.has < x.had);
  for (const name of new Set(seen.map((x) => x.name))) { const all = seen.filter((x) => x.name === name), bad = less.filter((x) => x.name === name); lines.push(bad.length ? `MISSING ${name}: ${bad.map((x) => `${x.scene} ${x.has} of ${x.had}`).join(', ')}. Without it VibeSpace does not know that a turn is over` : `THERE ${name}, in ${all.length} of ${all.length} scenes that have it`); }
  return { missing: less.length > 0, lines };
}

/** every kind of escape sequence a print holds, its numbers left out: «CSI # K», «OSC 7501» */
export function sequencesOf(text) {
  const kinds = new Set();
  for (const m of text.matchAll(/\x1b\[([0-9;:<=>?]*)([ -/]*[@-~])|\x1b\](\d*)[^\x07\x1b]*(?:\x07|\x1b\\)|\x1b([()][A-Z0-9]|[^[\]()])/g)) kinds.add(m[2] !== undefined ? `CSI ${m[1].replace(/\d+/g, /[hl]$/.test(m[2]) ? '$&' : '#')}${m[2]}` : m[3] !== undefined ? `OSC ${m[3]}` : `ESC ${m[4]}`);
  return kinds;
}
