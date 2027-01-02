'use strict';
/**
 * Shared discovery FACT extractors (CS separation, 2.278.0;
 * docs/design-cs-unification.md row "Session discovery facts").
 *
 * Discovery has three fact collectors — the local sweep (routes/sessions.js,
 * hot-path optimized: async parallel probes, B-2104 procStart verification,
 * tmux), the device daemon's discovery-snapshot (agentd.js, bundled by
 * esbuild), and the ssh script (hosts.js, the no-daemon fallback). The
 * COLLECTORS legitimately differ in transport and richness; what must never
 * differ is the INTERPRETATION of the same bytes. It did:
 *
 *  - naming: local took the FIRST LINE of the first real user message; the
 *    remote parser whitespace-collapsed the WHOLE message — the same session
 *    could be named differently depending on which machine it ran on;
 *  - tail-ids: three implementations (session-store full list / agentd
 *    uniq+last-8 / ssh grep|uniq|tail-8) feeding ONE consumer (claimJsonls)
 *    with subtly different mention windows;
 *  - the daemon's lock scan verified only pid LIVENESS — a recycled pid on a
 *    device produced a phantom "running" session, the exact hole the local
 *    sweep closed years ago ("verify process is actually claude").
 *
 * This module is deliberately tiny (node builtins + the equally tiny
 * src/cli-identity.js) so the daemon bundle can carry it: the agentd bundle is
 * built by esbuild from src/, so — unlike the ssh one-file scanner — it CAN
 * share code. Every rule below has exactly one home; "is this pid the agent
 * CLI" is NOT one of them any more, because the writer sweep asks the same
 * question in shell (B-3185 r3 — src/cli-identity.js holds both spellings and
 * scripts/test-writer-sweep.mjs drives the same live pids through both).
 */
const fs = require('fs');
const { readWholeSync } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const { spawnSync } = require('child_process');
const path = require('path');
const { nobodysName } = require('./session-name.js');   // PURE: the ladder of names
const zlib = require('zlib');
// THE agent-CLI process identity — the same rule the writer sweep and the ssh
// discovery CO leg run in shell (src/cli-identity.js holds both spellings).
// Node builtins only, so the daemon bundle still carries this module.
const { isCliProcess } = require('./cli-identity');
const PI = require('./proc-identity');   // B-55ac: a row's start is written and read in its one token form
const { shellOf } = require('./assistant-note'); // PURE: a line run in the program's own shell
const { deliveredRecordKind, opensWithCliFrame } = require('./notification-senders'); // PURE: a record nobody typed (its origin stamp) never names a session

const NAME_MAX = 80;

// ── zstd rollouts (codex ≥0.153 may write rollout-*.jsonl.zst; S3) ──
// Node ≥22.15 ships zlib.zstd*; older runtimes (a remote host's node) simply
// cannot read compressed rollouts — every reader degrades to "unreadable"
// with ZSTD_SUPPORTED false, never a crash. Bounded by construction: callers
// pass maxOutputLength and a truncated compressed PREFIX still decompresses
// to whatever plain text it covers (verified on this runtime), so head reads
// never inflate a whole archive.
const ZSTD_SUPPORTED = typeof zlib.zstdDecompressSync === 'function';
const ZSTD_MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);
/** The flush mode that reads a CUT zstd stream to the bytes it covers instead of throwing Z_BUF_ERROR (zlib's
 *  ZSTD_e_continue; the finishFlush of every frame read below — a complete input decodes exactly as under the default). */
const ZSTD_CUT_OK = (zlib.constants && typeof zlib.constants.ZSTD_e_continue === 'number') ? zlib.constants.ZSTD_e_continue : undefined;
const isZstPath = (fp) => /\.zst$/i.test(String(fp || ''));
const isZstBuffer = (buf) => Buffer.isBuffer(buf) && buf.length >= 4 && buf.subarray(0, 4).equals(ZSTD_MAGIC);
/** Skippable frames (magic 0x184D2A5?) carry no data — step over them. */
const isSkippableFrame = (buf, at) => buf.length - at >= 8 && (buf[at] & 0xf0) === 0x50 && buf[at + 1] === 0x2a && buf[at + 2] === 0x4d && buf[at + 3] === 0x18;

/** Decompress EVERY frame of a zstd buffer. Output capped at maxOutputLength:
 *  exceeding it throws a coded error (EZSTBIG) instead of a >512MB string. A
 *  truncated final frame (a bounded prefix read, or a file mid-write) yields
 *  its partial text.
 *  THE RUNTIME FACT (ci-352-red, measured): how many frames ONE
 *  zlib.zstdDecompressSync call decodes is the node's, not ours — node 24.12
 *  stops after the first frame (the loop below walks the rest), node 24.22
 *  decodes every frame in that one call and, under its default finishFlush
 *  (ZSTD_e_end), THROWS Z_BUF_ERROR for the whole input when the last frame is
 *  cut — so the old catch-and-break returned '' for every bounded prefix read
 *  and readHeadText raised EZSTHEAD (a codex .zst thread "failed to extract"
 *  on that node; the fast gate's test-codex-zst was red on this box since the
 *  node update). `finishFlush: ZSTD_e_continue` is zlib's documented way to
 *  read a cut stream: a truncated frame answers the text it covers (0 bytes
 *  when the cut lands inside a compressed block, the covered bytes of a raw
 *  block) and `bytesWritten` says how much input was consumed; a complete
 *  input decodes exactly as before on both nodes. A frame that is CORRUPT
 *  (not cut) still throws on both; the loop keeps what earlier calls gave. */
function zstdDecompressFrames(buf, { maxOutputLength = 256 * 1024 * 1024 } = {}) {
  if (!ZSTD_SUPPORTED) throw Object.assign(new Error('zstd unsupported on this node (need ≥22.15)'), { code: 'EZSTUNSUPPORTED' });
  const parts = [];
  let at = 0, total = 0;
  while (at < buf.length) {
    if (isSkippableFrame(buf, at)) { at += 8 + buf.readUInt32LE(at + 4); continue; }
    if (!isZstBuffer(buf.subarray(at))) break; // trailing garbage / cut mid-header
    let r;
    try { r = zlib.zstdDecompressSync(buf.subarray(at), { info: true, maxOutputLength: maxOutputLength - total, finishFlush: ZSTD_CUT_OK }); }
    catch (e) {
      if (e && e.code === 'ERR_BUFFER_TOO_LARGE') throw Object.assign(new Error(`zstd output exceeds ${maxOutputLength} bytes`), { code: 'EZSTBIG' });
      break; // a corrupt frame: keep what earlier calls gave us (a CUT frame no longer throws — see the runtime fact above)
    }
    parts.push(r.buffer);
    total += r.buffer.length;
    const consumed = Number(r.engine && r.engine.bytesWritten) || 0;
    if (consumed <= 0) break;
    at += consumed;
  }
  return parts.length === 1 ? parts[0] : Buffer.concat(parts);
}

/** At least `plainBytes` of PLAIN text out of a zstd buffer, without ever
 *  materializing the whole archive. A truncated compressed PREFIX decompresses
 *  to whatever plain text it covers, so the head read BISECTS over prefix
 *  sizes under a fixed output cap instead of one-shotting the whole buffer
 *  under a RATIO GUESS. The guess was the bug (2.369.x): `maxOutputLength =
 *  max(plainBytes*4, 1MiB)` threw EZSTBIG for every rollout that compresses
 *  better than ~4× — 7 of 40 REAL rollouts on the dev box — and readHeadText
 *  turned the throw into an EMPTY head, so extractCodexThreadMeta produced an
 *  empty threadId and the thread VANISHED from the session list.
 *  Returns ≥ plainBytes of plain text unless the input itself covers less. */
function zstdDecompressHead(buf, plainBytes, { maxOutputLength } = {}) {
  const cap = Math.max(Number(maxOutputLength) || 0, plainBytes * 4, 1024 * 1024);
  let lo = 0;                 // largest compressed prefix known to fit under cap
  let hi = buf.length + 1;    // smallest compressed prefix known to overflow it
  let take = buf.length;      // start with everything we were handed
  let best = Buffer.alloc(0);
  for (let i = 0; i < 32 && take > lo && take > 0; i++) {
    let out;
    try { out = zstdDecompressFrames(buf.subarray(0, take), { maxOutputLength: cap }); }
    catch (e) {
      if (e && e.code === 'EZSTBIG') { hi = take; take = Math.floor((lo + hi) / 2); continue; }
      throw e; // unsupported runtime / genuinely broken input — never a silent ''
    }
    if (out.length > best.length) best = out;
    if (best.length >= plainBytes || take >= buf.length) return best;
    lo = take;                                   // need MORE input for a full head
    take = Math.floor((lo + Math.min(hi, buf.length + 1)) / 2);
  }
  return best;
}

/** The first `plainBytes` of a transcript's TEXT, plain or zstd (by extension
 *  OR magic — a remote .zst cached under a .jsonl name still reads). For zstd
 *  the read is bounded on the COMPRESSED side too (a prefix of plainBytes
 *  compressed bytes; ratio ≥1 in practice), never the whole archive, and the
 *  DECOMPRESSION is bounded by zstdDecompressHead's bisection rather than a
 *  ratio guess. Cut-off last line dropped like every other head reader.
 *  THROWS (coded: EZSTUNSUPPORTED / whatever zlib raised) when a compressed
 *  head cannot be read — an unreadable head is NOT an empty transcript, and
 *  every caller's catch must be free to treat it as a failed extraction
 *  (adapters/codex's `extractFailed` — a failure cached by mtime hides the
 *  thread forever). */
function readHeadText(fp, plainBytes) {
  const st = fs.statSync(fp);
  const fd = fs.openSync(fp, 'r');
  try {
    const want = Math.min(st.size, plainBytes);
    const buf = Buffer.alloc(want);
    const n = readWholeSync(fd, buf, 0, want, 0);   // r7700 / r7717: the whole window or «not read» (ESHORTREAD into this try's catch)
    const raw = buf.subarray(0, n);
    if (!(isZstPath(fp) || isZstBuffer(raw))) {
      let head = raw.toString('utf-8');
      if (n < st.size) head = head.slice(0, head.lastIndexOf('\n') + 1);
      return head;
    }
    const plain = zstdDecompressHead(raw, plainBytes);
    // A compressed input that yields NO plain text at all is a failed read
    // (corrupt/garbage frame — zstdDecompressFrames breaks out of a broken
    // frame by design so bounded prefixes work), never "an empty transcript".
    // Saying '' here is what let adapters/codex cache an empty meta by mtime.
    if (!plain.length && raw.length) throw Object.assign(new Error(`unreadable compressed head: ${path.basename(fp)}`), { code: 'EZSTHEAD' });
    let head = plain.toString('utf-8', 0, Math.min(plain.length, plainBytes));
    if (plain.length > plainBytes || n < st.size) head = head.slice(0, head.lastIndexOf('\n') + 1);
    return head;
  } finally { fs.closeSync(fd); }
}

/** sessionIds appearing in a transcript's TAIL text, uniq-collapsed by run
 *  (records from one session are consecutive), last `max` runs. The LAST id
 *  is the current writer; earlier ones are mentions. Matches the ssh script's
 *  `grep -o | uniq | tail -8` exactly. */
function extractTailIds(text, max = 8) {
  const ids = [];
  const re = /"sessionId":"([\w-]+)"/g;
  let m;
  while ((m = re.exec(String(text || '')))) {
    if (ids[ids.length - 1] !== m[1]) ids.push(m[1]);
  }
  return ids.slice(-max);
}

/** The ONE naming rule: first non-empty LINE of a real user message, trimmed,
 *  ≤80 chars; injected <…>-tag context/reminders and slash-command echoes are
 *  not names. A record the CLI wrote is not a user message (lane peer-card-sender:
 *  a wake, another session's message, a job's notification — the origin stamp,
 *  notification-senders deliveredRecordKind — and every `isMeta` record; a worker
 *  was otherwise named "Another Claude session sent a message:"). Takes a PARSED user record.
 *  Returns string|null. */
function nameFromUserRecord(d) {
  const msg = d?.message;
  if (!msg || !msg.content) return null;
  // the CLI's own stamps, never the words: a delivery (origin.kind) and any record the CLI wrote itself (isMeta — a
  // Stop hook's feedback, an image's size note, a delivery too); a typed message carries neither
  if (d.isMeta === true || deliveredRecordKind(d)) return null;
  const content = Array.isArray(msg.content)
    ? (msg.content.find((c) => c && c.type === 'text')?.text || '')
    : String(msg.content);
  return nameFromText(content);
}

function nameFromText(text) {
  const firstLine = String(text || '').split('\n').find((l) => l.trim()) || '';
  const cand = firstLine.trim().slice(0, NAME_MAX).trim();
  if (!cand || cand.startsWith('<') || cand.startsWith('/')) return null;
  return cand;
}

/** Same rule over a RAW JSONL line that may be TRUNCATED (the ssh script caps
 *  N lines at ~1500-2000 bytes, so JSON.parse can fail) — full parse first,
 *  regex fallback for cut lines. */
function nameFromUserLine(line) {
  const s = String(line || '');
  try { return nameFromUserRecord(JSON.parse(s)); } catch { }
  // Truncated lines: prefer a properly closed string, but a cut that lands
  // MID-STRING leaves no closing quote — the old parser's regex required one
  // and silently named nothing. The first line is all we need, so an
  // unterminated tail is fine.
  // a cut line keeps its origin stamp only when the cut came after it (`origin` is written after `message`)
  if (/"origin":\{"kind":"(?:peer|task-notification)"|"isMeta":true/.test(s)) return null;
  const m = s.match(/"content":"((?:[^"\\]|\\.)*)"/) || s.match(/"text":"((?:[^"\\]|\\.)*)"/)
    || s.match(/"content":"((?:[^"\\]|\\.)*)/) || s.match(/"text":"((?:[^"\\]|\\.)*)/);
  if (!m) return null;
  let frag = m[1].replace(/\\$/, ''); // a cut mid-escape leaves a lone backslash
  let text;
  try { text = JSON.parse('"' + frag + '"'); }
  catch { text = frag.replace(/\\n/g, '\n').replace(/\\t/g, ' ').replace(/\\"/g, '"'); }
  // the stamp was cut off: the CLI's own frame at the start is the witness left (notification-senders opensWithCliFrame)
  return opensWithCliFrame(text) ? null : nameFromText(text);
}

// ── THE CLI'S OWN TITLE (lane session-title-record, B-fbef) ──
// claude 2.1.288 names the session itself a few turns in: `{"type":"system","subtype":"session_title_changed",
// "title":"…"}` on the live stream AND in the transcript JSONL (record-shape pins both carriers). It is the name
// ladder's middle rung (src/session-name.js — the user's rename › a given name › THIS › the first message). ONE rule
// for every machine, like the first-message rule above: the NEWEST title among the transcript's head window
// (TITLE_HEAD_BYTES) and its tail window (TITLE_TAIL_BYTES) — local discovery (session-store extractSessionMeta),
// the ssh scanner's TT lines (hosts.js) and the device snapshot (agentd) all read those same two windows.
// …AND THE TWO ROWS IT KEEPS IN THE TRANSCRIPT (主开发 r20078 / r20079: a conversation is called as its program calls it): `custom-title`, the name a person gave it there, and `ai-title`, the one the program made. Both are written
// again at the end of the file as it goes on, so its last 64 KB have one (seen in every real transcript that has a name). A person's name outranks the program's. VibeSpace starts Claude with `--name`, and the program writes that down as a custom title: «Session 3», and the
// first words of the conversation, which a card was called by for want of a better name, are nobody's name for it, and the program's own comes up (`nobodysName`).
const TITLE_NEEDLE = '"subtype":"session_title_changed"', TITLE_ROWS = Object.freeze(['"type":"custom-title"', '"type":"ai-title"']), TITLE_NEEDLES = Object.freeze([TITLE_NEEDLE, ...TITLE_ROWS]);
const TITLE_HEAD_BYTES = 256 * 1024; // NOT the 2 MB name cap: local discovery reads EVERY transcript (the scanners only the newest 60)
const TITLE_TAIL_BYTES = 65536;
const titleWords = (t) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim() : '');
/** A PARSED record of the live stream → its title (string) or null. */
function titleFromRecord(d) { return d && d.type === 'system' && d.subtype === 'session_title_changed' ? titleWords(d.title) || null : null; }
/** RAW text (the two windows, joined by a newline; or the scanner's TT lines) → what the program calls the conversation, or null: the newest name a person gave it there, else the NEWEST parseable title that the program made. `first`, `folder`: what the conversation begins with, and where it runs, for a name that VibeSpace made of these is nobody's (src/session-name.js nobodysName).
 *  A line cut at a window edge does not parse and is skipped — the same on every machine. */
const titleFromText = (text, o) => titlesFromText(text, o).title;
/** …and, where a name that was given stands over it, the one that the program made itself (`own`, else null): a name given in VibeSpace is written down there as Claude Code is started with it, and is no title any more once the person has taken it away (row B-333c; src/server/called.js) */
function titlesFromText(text, { first = '', folder = '' } = {}) {
  const s = String(text || ''); if (!TITLE_NEEDLES.some((n) => s.includes(n))) return { title: null, own: null };
  const lines = s.split('\n'); let own = null, given;
  for (let i = lines.length - 1; i >= 0 && (given === undefined || own === null); i--) {
    if (!TITLE_NEEDLES.some((n) => lines[i].includes(n))) continue;
    let d = null; try { d = JSON.parse(lines[i]); } catch { continue; } if (!d) continue;
    if (d.type === 'custom-title') { if (given === undefined) given = titleWords(d.customTitle); } else if (own === null) own = (d.type === 'ai-title' ? titleWords(d.aiTitle) : titleFromRecord(d)) || null;   // (given '': that name was taken away again)
  }
  const [title = null, under = null] = [given, own].filter((t) => t && !nobodysName(t, first, folder)); return { title, own: under };
}
/** The title lines of a window text (what a device ships as TT lines), newest last: the last 3 that the program made, and the last one that a person gave. */
function titleLinesOf(text) {
  const s = String(text || ''); if (!TITLE_NEEDLES.some((n) => s.includes(n))) return [];
  const lines = s.split('\n').filter((l) => TITLE_NEEDLES.some((n) => l.includes(n))), given = lines.filter((l) => l.includes(TITLE_ROWS[0])).slice(-1), own = lines.filter((l) => !l.includes(TITLE_ROWS[0])).slice(-3);
  return [...given, ...own].map((l) => l.slice(0, 2000));
}

// ── WHAT CODEX CALLS ITS CONVERSATIONS (主开发 r20078; the person: «codex 客户端里是给每个 session 起了名字的») ──
// Codex keeps its names in a file of its own in its folder, `session_index.jsonl`: a line for each naming, { id, thread_name, updated_at }, the last one of an id holds. The app shows these; VibeSpace read none of them, and called each conversation by its first words. One reading for this
// computer (the list's walk, in its thread), a machine over ssh (the scanner prints the last line of each listed conversation: CT) and a paired one (its agent's snapshot). An older agent says nothing of it, and its rows are called as before.
const CODEX_INDEX = 'session_index.jsonl', CODEX_INDEX_MAX = 4 * 1024 * 1024;
/** the text of such a file → Map(id, in small letters → { name, at }); a broken line costs itself, an empty name takes the one before it away. `into`: of several folders the newest naming holds */
function codexTitlesOf(text, into = new Map()) {
  const its = new Map(); for (const line of String(text || '').split('\n')) {
    if (!line.includes('"thread_name"')) continue; let d = null; try { d = JSON.parse(line); } catch { continue; }
    if (d && typeof d.id === 'string' && d.id) its.set(d.id.toLowerCase(), { name: titleWords(d.thread_name), at: Date.parse(d.updated_at) || 0 });
  }
  for (const [id, x] of its) { const was = into.get(id); if (!was || x.at >= was.at) into.set(id, x); } return into;
}
const _codexTitles = new Map();   // file → { sig, text }: read again only once it changed
/** …of these folders of Codex's → { id: name }: those that have one. Synchronous: for a thread of its own and the agent's child, never the hub's loop */
function codexTitlesIn(homes) {
  const all = new Map(); for (const h of homes || []) {
    const fp = path.join(h, CODEX_INDEX); let st = null; try { st = fs.statSync(fp); } catch { _codexTitles.delete(fp); continue; }
    const sig = [st.dev, st.ino, st.size, st.mtimeMs].join(); let kept = _codexTitles.get(fp);
    if (!kept || kept.sig !== sig) {
      try { const from = Math.max(0, st.size - CODEX_INDEX_MAX), b = Buffer.alloc(st.size - from), fd = fs.openSync(fp, 'r'); try { readWholeSync(fd, b, 0, b.length, from); } finally { fs.closeSync(fd); } kept = { sig, titles: codexTitlesOf(from ? b.toString('utf8').replace(/^[^\n]*\n/, '') : b.toString('utf8')) }; _codexTitles.set(fp, kept); } catch { if (!kept) continue; }   // (not read whole: what was read of it before, and it is asked again the next time)
    }
    for (const [id, x] of kept.titles) { const was = all.get(id); if (!was || x.at > was.at) all.set(id, x); }
  }
  return Object.fromEntries([...all].filter(([, x]) => x.name).map(([id, x]) => [id, x.name]));
}

/** WHAT THE CODEX APP WRITES IN FRONT OF THE PERSON'S WORDS WHERE FILES GO WITH THEM (主开发 r20077): its own heading, a line for each file (`## a name: its place`), its second heading, and then what the person said → { files: their names, says: the person's words, '' = none, or not in this part of a cut line } | null: it is none of these, and a sentence of the person's that
 *  only begins as the heading does is theirs. An app that writes no second heading: what stands behind the files. Read by the headings alone, for the lines between them are not the same in every version */
function codexAppFront(text) {
  const lines = String(text || '').trim().split('\n').map((l) => l.trim()); if (lines[0] !== '# Files mentioned by the user:') return null;
  const files = [], fileOf = (l) => { const m = /^(?:#{2,3}|[-*]) +(.+?): +(\S.*)$/.exec(l); return m ? m[1] : /^(?:#{2,3}|[-*]) +\S*[\\/]\S/.test(l) ? l.replace(/^\S+ +/, '').split(/[\\/]/).pop() : null; }, asks = lines.findIndex((l) => /^#{2,3} My request\b[^:]*:$/i.test(l)); let i = 1;
  for (; i < (asks < 0 ? lines.length : asks); i++) { const f = fileOf(lines[i]); if (f) files.push(f); else if (lines[i] && asks < 0 && !(i === lines.length - 1 && /^#{2,3} /.test(lines[i]))) break; }
  return asks < 0 && !files.length ? null : { files, says: lines.slice(asks < 0 ? i : asks + 1).join('\n').trim() };
}

/** THE codex naming rule (moved here verbatim from adapters/codex.js in S3
 *  so the ssh script's NC lines and the daemon snapshot name a thread exactly
 *  like the local listing): first line that is not an injected instruction
 *  block (AGENTS.md, <environment_context>, <recommended_plugins>…), ≤120
 *  chars; a message that IS an injected block names nothing. A line run in Codex's own shell names it as it was typed
 *  (`!ls`); its tags around a picture (the file's place in one) name nothing; what the Codex app wrote in front of it for files that went along is passed over, and where nothing was said with them the first file names it. */
function deriveCodexSessionName(text) {
  const front = codexAppFront(text), value = front ? front.says || front.files[0] || '' : String(text || '').trim();
  if (!value) return '';
  const ran = shellOf(value);
  if (ran) return `!${ran.line}`.split('\n', 1)[0].slice(0, 120);
  const lowerValue = value.toLowerCase();
  const injectedBlockMarkers = [
    '# agents.md instructions for ',
    '<instructions>',
    '<environment_context>',
    '<permissions instructions>',
    '<apps_instructions>',
    '<skills_instructions>',
    '<plugins_instructions>',
    '<recommended_plugins>', // 0.153.x injects an uninstalled-plugins roster as the FIRST user message — it became the session name (2.369.18 e2e)
    '### available skills',
    '### available plugins',
  ];
  if (injectedBlockMarkers.some((marker) => lowerValue.includes(marker))) return '';
  const instructionMarkers = new Set([
    '<INSTRUCTIONS>',
    '</INSTRUCTIONS>',
    '<environment_context>',
    '</environment_context>',
    '<permissions instructions>',
    '</permissions instructions>',
    '<apps_instructions>',
    '</apps_instructions>',
    '<skills_instructions>',
    '</skills_instructions>',
    '<collaboration_mode>',
    '</collaboration_mode>',
  ]);
  const ignoreLine = (line) => (
    !line
    || line.startsWith('# AGENTS.md instructions')
    || line.startsWith('<system>')
    || instructionMarkers.has(line)
    || /^<(environment_context|permissions instructions|apps_instructions|skills_instructions|plugins_instructions|recommended_plugins|collaboration_mode)/.test(line)
    || /^<\/(environment_context|permissions instructions|apps_instructions|skills_instructions|plugins_instructions|recommended_plugins|collaboration_mode)/.test(line)
    || /^## (JavaScript REPL|Skills|Plugins)\b/.test(line)
    || /^<\/?[A-Z_]+>$/.test(line)
    || /^<(?:image|image name=.*|\/image)>$/.test(line)
  );
  const firstLine = value
    .split('\n')
    .map((line) => line.trim())
    .find((line) => !ignoreLine(line)) || '';
  return firstLine.slice(0, 120);
}

/** The role label a codex sub-agent's name carries ('code_reviewer' →
 *  'Code Reviewer'). Moved here with deriveCodexAgentName (2026-09-24) so the
 *  ssh script's SC lines and the daemon snapshot name a sub-agent exactly
 *  like the local listing. */
function formatCodexRoleLabel(role) {
  const value = String(role || '').trim();
  if (!value) return '';
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function deriveCodexAgentName(agentKind, agentRole, agentNickname) {
  const roleLabel = formatCodexRoleLabel(agentRole);
  const nick = String(agentNickname || '').trim();

  if (agentKind === 'review') return 'Review';
  if (agentKind === 'subagent') {
    if (nick && roleLabel) return `${nick} (${roleLabel})`.slice(0, 120);
    if (nick) return nick.slice(0, 120);
    if (roleLabel) return `Subagent: ${roleLabel}`.slice(0, 120);
    return 'Subagent';
  }

  if (nick && roleLabel) return `${nick} (${roleLabel})`.slice(0, 120);
  if (nick) return nick.slice(0, 120);
  if (roleLabel) return roleLabel.slice(0, 120);
  return '';
}

/** THE codex thread classification — primary / subagent / review — ONE rule
 *  for the local listing (adapters/codex extractCodexThreadMeta), the live
 *  wrapper_meta (codex-events via normalizeCodexSource), the daemon snapshot
 *  and the ssh script's SC lines (2026-09-24, the sub-agent flood report).
 *  Input = a thread's OWN session_meta payload (or the SC-line fields rebuilt
 *  into that shape). Measured shape of a 0.153 multi-agent v2 child (keys
 *  only): {session_id, id, parent_thread_id, timestamp, cwd, originator,
 *  cli_version, source: {subagent: {thread_spawn: {parent_thread_id, depth,
 *  agent_path, agent_nickname, agent_role}}}, thread_source: "subagent",
 *  agent_nickname, agent_path, …, multi_agent_version: "v2"} — the nested
 *  `thread_spawn` and the top-level `thread_source` are two spellings of the
 *  same fact; either one makes the thread a SUB-AGENT (a machine-spawned
 *  thread, never the owner's own conversation). A USER fork (thread/fork:
 *  `forked_from_id`, no thread_source "subagent", no source.subagent) stays
 *  PRIMARY — it is its own conversation. `agent_role` is whatever codex
 *  declared (null on every v2 child measured) — never synthesized from the
 *  path: a path leaf is a task slug, not a role, and a made-up role badge
 *  would be a claim codex never made. */
function classifyCodexThread(meta) {
  const p = meta && typeof meta === 'object' ? meta : {};
  const source = p.source === undefined ? null : p.source;
  const str = (v) => (typeof v === 'string' ? v : '');
  const topRole = str(p.agent_role) || str(p.agentRole);
  const topNick = str(p.agent_nickname) || str(p.agentNickname);
  const topParent = str(p.parent_thread_id) || str(p.parentThreadId) || null;
  const topPath = str(p.agent_path) || str(p.agentPath);
  const obj = source && typeof source === 'object' ? source : null;
  const subAgent = obj ? (obj.subAgent || obj.subagent || obj.sub_agent || null) : null;
  const spawn = (subAgent && typeof subAgent === 'object' ? (subAgent.thread_spawn || subAgent.threadSpawn) : null) || (obj && obj.thread_spawn) || null;
  if (spawn) {
    return {
      raw: source,
      sourceKind: 'subagent',
      agentKind: 'subagent',
      agentRole: str(spawn.agent_role) || topRole,
      agentNickname: str(spawn.agent_nickname) || topNick,
      parentThreadId: str(spawn.parent_thread_id) || topParent,
      // 0.153.4 multi-agent v2 (B-7473): the child's own path in the agent tree
      // ('/root/water_research') and its depth — the ONLY server-side way to
      // answer "which rollout is this collab row's sub-agent?" for a rollout
      // that predates SubAgentActivity items.
      agentPath: str(spawn.agent_path) || topPath,
      depth: Number.isInteger(spawn.depth) ? spawn.depth : null,
    };
  }
  if (subAgent === 'review') {
    return {
      raw: source,
      sourceKind: 'review',
      agentKind: 'review',
      agentRole: str(obj.agentRole) || str(obj.agent_role) || topRole,
      agentNickname: str(obj.agentNickname) || str(obj.agent_nickname) || topNick,
      parentThreadId: str(obj.parentThreadId) || str(obj.parent_thread_id) || topParent,
    };
  }
  const review = obj ? (obj.review || obj.review_mode || null) : null;
  if (review) {
    return {
      raw: source,
      sourceKind: 'review',
      agentKind: 'review',
      agentRole: str(review.agent_role) || topRole,
      agentNickname: str(review.agent_nickname) || topNick,
      parentThreadId: str(review.parent_thread_id) || topParent,
    };
  }
  // The top-level marker (and any other `source.subagent` shape — 'compact',
  // {other: …}): still a machine-spawned thread.
  if (p.thread_source === 'subagent' || subAgent) {
    return {
      raw: source,
      sourceKind: 'subagent',
      agentKind: 'subagent',
      agentRole: topRole,
      agentNickname: topNick,
      parentThreadId: topParent,
      agentPath: topPath,
      depth: null,
    };
  }
  if (typeof source === 'string') {
    return { raw: source, sourceKind: source, agentKind: 'primary', agentRole: '', agentNickname: '', parentThreadId: null };
  }
  return {
    raw: source || null,
    sourceKind: source ? 'structured' : null,
    agentKind: 'primary',
    agentRole: (obj && (str(obj.agentRole) || str(obj.agent_role))) || '',
    agentNickname: (obj && (str(obj.agentNickname) || str(obj.agent_nickname))) || '',
    parentThreadId: (obj && (str(obj.parentThreadId) || str(obj.parent_thread_id))) || null,
  };
}

/** The SC line (ssh script) / snapshot `agent` record → the payload shape
 *  classifyCodexThread reads. SC = `SC <path>\t<tokens>`, tokens = grep -o
 *  matches over the rollout's OWN session_meta line: `"k":"v"` for k in
 *  SC_KEYS plus the bare `"thread_spawn":{` marker. First occurrence wins —
 *  the nested thread_spawn copy carries the same values as the top level. */
const SC_KEYS = ['thread_source', 'parent_thread_id', 'agent_nickname', 'agent_path', 'agent_role', 'subagent'];
function codexAgentFieldsFromScTokens(rest) {
  const f = {};
  const s = String(rest || '');
  const re = /"(thread_source|parent_thread_id|agent_nickname|agent_path|agent_role|subagent)":"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(s))) {
    if (f[m[1]] !== undefined) continue;
    let v = m[2];
    try { v = JSON.parse('"' + v + '"'); } catch { }
    f[m[1]] = v;
  }
  f.thread_spawn = /"thread_spawn":\{/.test(s);
  return f;
}
function codexMetaFromAgentFields(f) {
  if (!f) return null;
  const spawn = f.thread_spawn ? { parent_thread_id: f.parent_thread_id, agent_path: f.agent_path, agent_nickname: f.agent_nickname, agent_role: f.agent_role } : null;
  const source = spawn ? { subagent: { thread_spawn: spawn } } : (f.subagent ? { subagent: f.subagent } : null);
  return { source, thread_source: f.thread_source, parent_thread_id: f.parent_thread_id, agent_nickname: f.agent_nickname, agent_path: f.agent_path, agent_role: f.agent_role };
}
/** The daemon's half: a rollout head → the same SC token string the ssh
 *  script prints (from the OWN session_meta — the one whose id is the file's
 *  thread id; a sub-agent rollout also carries a COPY of its parent's meta). */
function codexScTokensFromHead(head, tid) {
  for (const line of String(head || '').split('\n')) {
    if (!line.includes('"session_meta"')) continue;
    let r; try { r = JSON.parse(line); } catch { continue; }
    const p = r && r.type === 'session_meta' ? r.payload : null;
    if (!p || (tid && String(p.id || '').toLowerCase() !== String(tid).toLowerCase())) continue;
    const toks = [];
    const add = (k, v) => { if (typeof v === 'string') toks.push(`"${k}":${JSON.stringify(v)}`); };
    for (const k of SC_KEYS) if (k !== 'subagent') add(k, p[k]);
    const sa = p.source && typeof p.source === 'object' ? (p.source.subagent || p.source.subAgent || p.source.sub_agent) : null;
    if (typeof sa === 'string') add('subagent', sa);
    const sp = sa && typeof sa === 'object' ? (sa.thread_spawn || sa.threadSpawn) : null;
    if (sp) { toks.push('"thread_spawn":{'); for (const k of ['parent_thread_id', 'agent_nickname', 'agent_path', 'agent_role']) add(k, sp[k]); }
    return toks.join(' ');
  }
  return '';
}

/** A codex user record (`response_item` message role user) → name via the
 *  codex rule, over a RAW rollout line that may be TRUNCATED (the ssh script
 *  caps NC lines at 2000 bytes): full parse first, then every "text":"…"
 *  fragment (closed or cut) unescaped — the first one that names wins,
 *  exactly like extractCodexThreadMeta's `find` over input_text blocks. */
function nameFromCodexUserLine(line) {
  const s = String(line || '');
  try {
    const d = JSON.parse(s);
    if (d?.type !== 'response_item' || d.payload?.type !== 'message' || d.payload?.role !== 'user') return null;
    const content = Array.isArray(d.payload.content) ? d.payload.content : [];
    for (const c of content) {
      if (!c || (c.type !== 'input_text' && c.type !== 'text')) continue;
      const n = deriveCodexSessionName(c.text || '');
      if (n) return n;
    }
    return null;
  } catch { }
  if (!/"role":"user"/.test(s)) return null;
  const re = /"text":"((?:[^"\\]|\\.)*)(?:"|$)/g;
  let m;
  while ((m = re.exec(s))) {
    const frag = m[1].replace(/\\$/, '');
    let text;
    try { text = JSON.parse('"' + frag + '"'); }
    catch { text = frag.replace(/\\n/g, '\n').replace(/\\t/g, ' ').replace(/\\"/g, '"'); }
    const n = deriveCodexSessionName(text);
    if (n) return n;
  }
  return null;
}

/** Rollout files held OPEN by a codex process on THIS machine — the codex
 *  liveness fact (codex has no lock files; an open `rollout-*.jsonl[.zst]`
 *  fd IS the running thread). /proc on Linux (zero fork), `lsof +D` elsewhere.
 *  ONE implementation for the local listing (codex-session-store), the
 *  daemon snapshot (CO lines) and — mirrored in shell — the ssh script.
 *  Returns absolute paths; callers derive thread ids with CODEX_TID_RE. */
function listOpenCodexRolloutPaths({ sessionsDir } = {}) {
  const root = sessionsDir || path.join(require('os').homedir(), '.codex', 'sessions');
  const out = new Set();
  if (process.platform === 'linux' && fs.existsSync('/proc/self')) {
    walkCodexRolloutFds(root, { held: (pid, paths) => { for (const p of paths) out.add(p); } });
    return [...out];
  }
  return listOpenRolloutPathsViaLsof(root);
}

/** THE ONE fd WALK OF THE CODEX CLIs on a procfs (B-7e2d: its two readers walk alike, once each — listOpenCodexRolloutPaths and
 *  listOpenCodexRolloutHolders): for each process the CLI predicate calls codex, `before(pid)` (a falsy answer skips it), then its fd
 *  links — the rollouts it holds under `root` handed to `held(pid, paths, mark)` with `before`'s answer. false when /proc cannot be
 *  listed (nothing handed). A process whose fd folder cannot be read is skipped, and told to `unreadable(pid, error, mark)` when asked
 *  (S3, 主开发 r11810: the holders walk judges it). `held` is handed a fourth, row B-9a0f: the locks that process has open, one for each
 *  conversation it has open, `<its home>/thread-writer-locks/<id>.lock` → [{ id, fd, dir }]. */
function walkCodexRolloutFds(root, { before = null, held, unreadable = null }) {
  let real = root; try { real = fs.realpathSync(root); } catch { }   // (a home that is a link, a CODEX_HOME that leads through one: the kernel names what is open by its real place)
  // BY THEIR NAMES ALONE: of a process that ends while the list is read the system gives a name without a kind, and node, asked for kinds, looks that one up by itself, finds nothing and throws: the whole list was «not read» then, and no conversation open
  let pids = [];
  try { pids = fs.readdirSync('/proc').filter((name) => /^\d+$/.test(name)); } catch { return false; }
  for (const pid of pids) {
    if (!isCliProcess(pid, 'codex')) continue;
    const mark = before ? before(pid) : true;
    if (!mark) continue;
    let fds = [];
    try { fds = fs.readdirSync(`/proc/${pid}/fd`); } catch (e) { if (unreadable) unreadable(pid, e, mark); continue; }
    const paths = [], locks = [];
    for (const fd of fds) {
      let target = '';
      try { target = fs.readlinkSync(`/proc/${pid}/fd/${fd}`); } catch { continue; }
      const lock = /^(\/.*\/thread-writer-locks)\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.lock$/i.exec(target);
      if (lock) { locks.push({ id: lock[2].toLowerCase(), fd, dir: lock[1] }); continue; }
      if (!(target.startsWith(root) || target.startsWith(real)) || !CODEX_ROLLOUT_RE.test(path.basename(target))) continue;
      paths.push(target);
    }
    held(pid, paths, mark, locks);
  }
  return true;
}

/** The no-/proc rung of listOpenCodexRolloutPaths (macOS/BSD ssh hosts), NAMED
 *  and exported so it can be DRIVEN on Linux too, where lsof also exists.
 *
 *  IT IS THE SAME IDENTITY RULE (B-3185 r3). Being unreachable in every test,
 *  this branch quietly kept the loose spelling after the /proc branch was
 *  fixed: it asked lsof's COMMAND field (`/codex/.test(cmd)`), i.e. the
 *  process's `comm` — truncated to a handful of characters, prctl-settable by
 *  the process itself, and matched as a SUBSTRING, so `codex-wrapper`,
 *  `codexd` and a dtach master renamed after the thread all answered YES. The
 *  shell twin's lsof branch never did that: it takes `lsof -t` and runs
 *  `vs_is_cli "$pid" codex` on each pid. lsof already tells us the pid (`p`
 *  lines), so this asks the shared predicate for it — one verdict per pid,
 *  memoised, because on a no-/proc machine each call costs a `ps`.
 *
 *  AND LSOF'S EXIT STATUS IS NOT AN ERROR SIGNAL (r3, found by finally being
 *  able to RUN this branch). `+D <dir>` walks the tree and lsof "returns a one
 *  (1) if any error was detected, including the failure to LOCATE … files" —
 *  i.e. it exits 1 whenever any file under the directory has no open instance,
 *  which is the normal case. Measured here: on the real ~/.codex/sessions and
 *  on a one-holder fixture, lsof printed the correct `p`/`n` lines, wrote
 *  NOTHING to stderr, and exited 1. `execFileSync` turns that into a throw, the
 *  catch turned it into `[]`, and `[]` means "no codex thread is running" — so
 *  the macOS/BSD liveness fact was a degradation path that could only ever
 *  degrade (B-3185's "a path that always fails is a path that was never
 *  written"). The shell twin never had this bug because a shell consumes
 *  `lsof …`'s STDOUT and ignores its status. Read the output; treat only a
 *  spawn-level failure (no lsof, timeout, buffer overflow) as "cannot tell". */
const LSOF_BUDGET_MS = 45000; // 2.369.84: measured 11.8 s (2026-09-08) → 23.9 s (2026-09-09, ~4,000 processes) on the dev box for ONE `lsof +D`; a budget below the box's real latency is a red gate, never evidence
let _lsofWarnAt = 0;
/** An answer lsof could not give is not an empty answer. */
function lsofUnknown(arr, why) {
  try { Object.defineProperty(arr, 'unknown', { value: String(why || 'unknown'), enumerable: false }); } catch { }
  const now = Date.now();
  if (now - _lsofWarnAt > 60000) { _lsofWarnAt = now; console.warn(`[discovery] lsof could not answer (${why}) — codex liveness via lsof is UNKNOWN this round, not "none"`); }
  return arr;
}
function listOpenRolloutPathsViaLsof(root) {
  const out = new Set();
  try {
    // BUDGET (2.369.75 gate): lsof enumerates EVERY process's open files before
    // `+D` filters them — on a 3,900-process box under a full test tier that took
    // more than the old 4 s, and the timeout was returned as `[]` = "no codex
    // thread holds a rollout" (the B-3185 always-failing-degrade shape: a wrong
    // STOPPED for every live thread on such a host). 20 s is a floor, not a
    // target (measured 104 ms idle). A spawn/timeout failure is UNKNOWN, never
    // an answer: the array carries a non-enumerable `unknown` mark + the reason
    // and the degrade is logged verbatim (rate-limited) instead of swallowed.
    const r = spawnSync('lsof', ['-Fpn', '+D', root], {
      encoding: 'utf-8', timeout: LSOF_BUDGET_MS, maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
    });
    if (r.error) return lsofUnknown([...out], r.error.code || r.error.message);
    const output = String(r.stdout || '');
    const verdicts = new Map();
    let isCli = false;
    for (const line of output.split('\n')) {
      if (line.startsWith('p')) {
        const pid = line.slice(1).trim();
        if (!verdicts.has(pid)) verdicts.set(pid, isCliProcess(pid, 'codex'));
        isCli = verdicts.get(pid);
        continue;
      }
      if (!isCli || !line.startsWith('n')) continue;
      const fp = line.slice(1).trim();
      if (!CODEX_ROLLOUT_RE.test(path.basename(fp))) continue;
      out.add(fp);
    }
  } catch { }
  return [...out];
}

/** rollout-<ts>-<threadId>.jsonl[.zst] — the ONE thread-id-from-filename rule.
 *  B-437e unit 1 A (主开发 r15055): A CONVERSATION TAKEN BACK in Codex's own terminal (its thread/revert) keeps its id and goes on in a
 *  NEW file, rollout-<ts>-<threadId>_<file id>.jsonl[.zst]; the earlier file stays. THE FIRST ID IS THE CONVERSATION's; the second is
 *  only that file's own and names no conversation. codexTakenBack says which form a name has. */
const CODEX_TID_RE = /rollout-.*-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?\.jsonl(?:\.zst)?$/i;
const CODEX_ROLLOUT_RE = /^rollout-.*\.jsonl(?:\.zst)?$/i;
const isCodexId = (x) => typeof x === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);   // an id, whole: what a file's head says of another file goes into a name and a path, so nothing else is one
const codexThreadIdOf = (fp) => { const m = CODEX_TID_RE.exec(String(fp || '')); return m ? m[1] : null; };
const codexTakenBack = (fp) => { const m = CODEX_TID_RE.exec(String(fp || '')); return !!(m && m[2]); };
/** B-437e unit 1 B1: THE FILE's OWN ID — the second id of its name where it has two, else the first (a first file's id IS the
 *  conversation's). It is what another file's history_base names. null = no rollout's name (a paired machine's cached copy). */
const codexFileIdOf = (fp) => { const m = CODEX_TID_RE.exec(String(fp || '')); return m ? (m[2] ? m[2].slice(1) : m[1]) : null; };
/** B-437e unit 1 B1: WHICH OF TWO FILES OF ONE CONVERSATION IS THE LATER ONE — by their names alone, never by a file's time on disk (a
 *  copy or a compression moves it). A file a take-back began is later than the first file. Of two such, the later OWN ID: it is a v7
 *  id, whose first 48 bits are its time in milliseconds (measured on 0.177.3: the record's own time), so the ids themselves compare;
 *  where one is not, the time in the names (whole seconds, local time — two files of one conversation often share a second). Two names
 *  of one file (.jsonl and .jsonl.zst, or a copy in another folder): neither is later. A name that is no rollout's is a first file's
 *  copy, fetched from a paired machine (B3: data/remote-jsonl/<host>/codex/<conversation id>.jsonl). Codex itself asks its own database;
 *  we do not. */
const V7_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/i;
function codexLaterFile(a, b) {
  if (!a || !b || a === b) return false;
  const A = CODEX_TID_RE.exec(String(a || '')), B = CODEX_TID_RE.exec(String(b || ''));
  if (!A || !B || !A[2] !== !B[2]) return !!(A && A[2] && !(B && B[2]));
  if (!A[2]) return false;
  const x = A[2].slice(1).toLowerCase(), y = B[2].slice(1).toLowerCase();
  if (x === y) return false;
  const time = (m) => (/rollout-(\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d)-/i.exec(m[0]) || [])[1] || '';
  if (!V7_ID_RE.test(x) || !V7_ID_RE.test(y)) { const s = time(A), t = time(B); if (s !== t) return s > t; }
  return x > y;
}

/** B-7e2d (主开发 r11456): WHO HOLDS EACH OPEN ROLLOUT — the open-rollout walk's facts WITH the process that holds each, so the hub
 *  tells a conversation's OWN thread by its process, never by its folder or its clock. Per rollout held by a codex CLI (the same
 *  predicate and the same fd filter as listOpenCodexRolloutPaths): { path, threadId, pid, start, boot, chain, kind } — the holder's
 *  identity in proc-identity's birth form ('l' + /proc/<pid>/stat field 22, the token every wrapper records for itself at its start,
 *  under `boot`, this box's boot id), its ancestors nearest first (each { pid, start }, read in the same walk, at most `maxHops`; an
 *  ancestor whose stat cannot be read ends the chain), THE IDENTITY BRACKETING THE FACT (主开发 r11466: the holder's start is read
 *  BEFORE its fd links and again AFTER — a start that changed between them, or a process gone, drops that process's rows: a number
 *  that changed hands between the two reads never carries another process's rollout), and the thread's own kind BY ITS OWN HEAD (classifyCodexThread's agentKind of
 *  the session_meta whose id is the file's: 'primary' | 'subagent' | 'review'; null = that head could not be read). Linux procfs only:
 *  NULL where there is no process file system — the lsof rung names no lineage on this base (a named limit, never «none held»). It
 *  reads each process's stat (through proc-identity), its fd links (the one walk above, shared with the open-rollout walk), the CLI
 *  predicate's own argv read and the held rollout's head: no process's environment.
 *  Row B-9a0f, a program that keeps a lock for each conversation it has open: `lockAt`, that lock file's time on disk (made anew each time
 *  the program takes it: at a beginning, and at each bringing back), and one row more for a lock whose conversation has no file yet:
 *  { silent: true, path: null, kind: null }, `young` in its first moments (a helper's file comes some 60 ms behind its lock, on a computer at rest). Beside such a one the others of that program say when they were last written (`wroteAt`). `from`: the conversation that its own head says it was forked from. The locks of
 *  a home whose conversation files lie elsewhere than this walk looks count for nothing: «no file» would only mean that it is not seen. */
const HOLDER_HEAD_BYTES = 262144;   // adapters/codex THREAD_META_HEAD_BYTES: the session_meta line carries the instructions
// F5 (主开发 r11503): A HEAD IS READ ONCE FOR THE LIFE OF ITS HOLDER — a rollout's own head never changes; its kind is kept by its path
// and its holder's start, and a walk keeps only what it saw (a holder gone, its kept kinds go with it). A head not read is not kept
let HELD_KIND = new Map();
const YOUNG_LOCK_MS = 250;
function listOpenCodexRolloutHolders({ sessionsDir, maxHops = 8, statOf: statRead = null } = {}) {   // statOf: a suite's stand-in reader of one process's stat
  const PI = require('./proc-identity');   // the identity's one reader (its stat, the boot id): this module adds no read of its own
  if (process.platform !== 'linux' || !PI.hasProc()) return null;
  const root = sessionsDir || path.join(require('os').homedir(), '.codex', 'sessions');
  const boot = PI.bootToken();
  const statOf = statRead || ((pid) => { const r = PI.statRest(pid); return r && r[19] ? { ppid: Number(r[1]) || 0, start: 'l' + r[19] } : null; });
  const kept = HELD_KIND, seen = new Map();
  const kindOf = (fp, tid, start) => {
    const key = fp + '\t' + start;
    if (kept.has(key)) { seen.set(key, kept.get(key)); return kept.get(key); }
    const read = readKind(fp, tid);
    if (read.kind) seen.set(key, read);
    return read;
  };
  function readKind(fp, tid) {
    try {
      for (const line of String(readHeadText(fp, HOLDER_HEAD_BYTES) || '').split('\n')) {
        if (!line.includes('"session_meta"')) continue;
        let r; try { r = JSON.parse(line); } catch { continue; }
        const p = r && r.type === 'session_meta' ? r.payload : null;
        if (!p || (tid && String(p.id || '').toLowerCase() !== String(tid).toLowerCase())) continue;   // a sub-agent's rollout carries a COPY of its parent's meta
        return { kind: classifyCodexThread(p).agentKind || null, ...(isCodexId(p.forked_from_id) ? { from: p.forked_from_id } : {}) };
      }
    } catch { }
    return { kind: null };
  }
  const out = [];
  // S3 F1 (主开发 r11810): NOT KNOWN IS NEVER NONE — a Codex process OF THE HUB's OWN USER whose open files cannot be read makes the walk
  // not known (its threads would be absent, and after S2 an absent thread is the side a pick STANDS on beside an unread waiter); a
  // process of ANOTHER user is skipped as before (its threads are not under this home; a shared machine keeps its witness); one that
  // ended between the two reads is gone — AND SO IS ONE WHOSE END HAS ONLY BEGUN: the kernel gives a process's memory back first, and
  // from then on its open files are root's (EACCES, for a process of our own), while its number still stands. Its stat says so: ended (Z,
  // X), or no memory any more (field 23), or another start (measured: 13 of 3308 walks beside processes that begin and end)
  const ended = (pid, first) => { const r = PI.statRest(pid); return !r || r[0] === 'Z' || r[0] === 'X' || r[20] === '0' || (!!r[19] && 'l' + r[19] !== first.start); };
  const myUid = typeof process.getuid === 'function' ? process.getuid() : null;
  let unknown = false;
  const homes = new Map(), realOf = (p) => { try { return fs.realpathSync(p); } catch { return p; } };
  const seesFiles = (dir) => { if (!homes.has(dir)) { const its = path.join(path.dirname(dir), 'sessions'); homes.set(dir, its === root || realOf(its) === realOf(root)); } return homes.get(dir); };   // do that home's conversation files lie where this walk looks?
  const listed = walkCodexRolloutFds(root, {
    unreadable: (pid, e, first) => {
      if (e && (e.code === 'ENOENT' || e.code === 'ESRCH')) return;   // it ended between the reads: gone
      const uid = require('./cli-identity').procUid(pid);   // its owner, by the one reader of it (cli-identity procUid): no read of this module's own
      if (uid == null) return;   // gone meanwhile
      if (ended(pid, first)) return;
      if (myUid === null || uid === myUid) unknown = true;
    },
    before: (pid) => statOf(pid),   // the identity BEFORE its open files are read
    held: (pid, paths, first, locks = []) => {
      if (!paths.length && !locks.length) return;
      const taken = new Map();
      for (const l of locks) { if (!seesFiles(l.dir)) continue; let at = 0; try { at = fs.statSync(`/proc/${pid}/fd/${l.fd}`).mtimeMs; } catch { } if (at > 0) taken.set(l.id, { at, dir: l.dir }); }   // (let go between the two reads: it holds it no more)
      const me = statOf(pid);   // …and AFTER: the same process, or nothing of it
      if (!me || me.start !== first.start) return;
      const chain = [];
      for (let p = me.ppid, under = me.start, d = 0; p > 1 && d < maxHops; d++) {
        const st = statOf(p);
        // F7 (主开发 r11503): A HOP BEGAN NO LATER THAN THE PROCESS UNDER IT — an ancestor is read once, not bracketed: a parent younger
        // than its child is a number reused between the two reads, and the chain ends there
        if (!st || Number(st.start.slice(1)) > Number(String(under).slice(1))) break;
        chain.push({ pid: p, start: st.start }); under = st.start; p = st.ppid;
      }
      const who = { pid: Number(pid), start: me.start, boot, chain }, lockOf = (id) => { const l = taken.get(String(id || '').toLowerCase()); return l ? { lockAt: l.at, lockDir: l.dir } : {}; };
      const spoken = new Set(paths.map((fp) => String(codexThreadIdOf(fp) || '').toLowerCase())), silent = [...taken].filter(([id]) => !spoken.has(id));
      const written = (fp) => { if (!silent.length) return {}; try { return { wroteAt: fs.statSync(fp).mtimeMs }; } catch { return {}; } };
      for (const fp of new Set(paths)) { const threadId = codexThreadIdOf(fp); out.push({ path: fp, threadId, ...who, ...kindOf(fp, threadId, me.start), ...lockOf(threadId), ...written(fp) }); }
      for (const [id, l] of silent) out.push({ path: null, threadId: id, ...who, kind: null, ...lockOf(id), silent: true, ...(Math.abs(Date.now() - l.at) < YOUNG_LOCK_MS ? { young: true } : {}) });
    },
  });
  if (listed === false || unknown) return null;   // S3 F1: the process list not read, or one of our own processes' open files not read — NOT KNOWN
  HELD_KIND = seen;
  return out;
}
// B-7e2d (主开发 r14696): MOVED HERE from src/codex-session-store.js, not copied — the hub's own witness and the device's op
// (codex-own-thread) judge a conversation's thread with this ONE function (the routing table's first row: a fact about a machine runs
// where the facts live). Its one addition: a holder that IS the root — its pid AND its start — is the conversation's own too. On a
// paired machine the root the device recorded at the terminal's open is that terminal's `sh -lc`, which `exec`s the CLI itself
// (src/spawn/dial.js, buildRemoteExec's `exec env`): the same number and the same start. On the hub the root is the node
// pty-wrapper, never a codex process, so nothing changes there.
const birthTicks = (t) => (typeof t === 'string' && t[0] === 'l' && /^l\d+$/.test(t) ? Number(t.slice(1)) : NaN);
/** PURE — WHICH THREAD IS THE CONVERSATION'S. A holder is the conversation's own only when its chain (read fresh, in the walk that
 *  found it) passes through THAT wrapper — the same number AND the same start, under the same boot: a reused number adopts nothing —
 *  and it began no earlier than the wrapper. Of the threads its own processes hold, the conversation's is the one that is no
 *  sub-agent's and no review's BY ITS OWN HEAD. → { threadId, pid } · { ambiguous: [ids] } (two such: nothing adopted) ·
 *  { unread: [ids] } (a head not read yet: nothing yet) · {} (none held). Where its program keeps locks, two are no riddle: frontOf. */
function ownThreadOf(wrapper, holders) {
  const w = wrapper && Number.isInteger(Number(wrapper.pid)) && Number(wrapper.pid) > 1 && Number.isFinite(birthTicks(wrapper.start)) ? wrapper : null;
  if (!w || !Array.isArray(holders)) return {};
  const mine = holders.filter((h) => h && typeof h.threadId === 'string' && h.threadId
    && !(w.boot && h.boot && h.boot !== w.boot)
    && ((Array.isArray(h.chain) && h.chain.some((a) => a && Number(a.pid) === Number(w.pid) && a.start === w.start))
      || (Number(h.pid) === Number(w.pid) && h.start === w.start))   // r14696: the root itself (a terminal that exec'd its CLI)
    && birthTicks(h.start) >= birthTicks(w.start));
  if (!mine.length) return {};
  return mine.some((h) => h.lockAt > 0) ? frontOf(w, mine) : byFileOf(mine);
}
/** …BY THE OPEN FILES ALONE, for a program that keeps no locks, or none that counts: the one that is no sub-agent's and no review's */
function byFileOf(mine) {
  const unread = [...new Set(mine.filter((h) => h.kind == null).map((h) => h.threadId))];
  if (unread.length) return { unread };
  const primaries = [...new Set(mine.filter((h) => h.kind === 'primary').map((h) => h.threadId))];
  if (primaries.length > 1) return { ambiguous: primaries };
  if (primaries.length === 1) return { threadId: primaries[0], pid: mine.find((h) => h.threadId === primaries[0]).pid };
  return {};
}
/** PURE — WHICH OF THEM IS IN FRONT (row B-9a0f). Codex lets nothing go: a terminal in which a person began a second conversation, or
 *  brought one back, holds the locks and the files of all it had. But a lock is taken anew at each beginning and at each bringing back, so
 *  the newest one is the conversation that stands in front (measured of 0.177.3, seven beginnings and four bringings back; a bringing
 *  back of the one in front moves nothing). Asked of the NEAREST program below the wrapper that keeps locks: a `codex exec` that the agent
 *  runs has some of its own. A helper's lock is never in front.
 *  → { threadId, pid } · { waits: its id, dir } the one in front has no file: nobody has spoken there yet, and the folder that will tell
 *  of the next change · { unread: [ids] } a head not read yet, or a lock so young that its file may still come and be a helper's ·
 *  { ambiguous: [ids] } two of one time, or two programs side by side. `held` beside each: all that is held below this wrapper. */
const SAME_LOCK_MS = 2;
function frontOf(w, mine) {
  const depth = (h) => (Number(h.pid) === Number(w.pid) ? -1 : h.chain.findIndex((a) => a && Number(a.pid) === Number(w.pid)));
  const locked = mine.filter((h) => h.lockAt > 0), near = Math.min(...locked.map(depth)), its = locked.filter((h) => depth(h) === near);
  const held = [...new Set(mine.map((h) => h.threadId))], two = (list) => ({ ambiguous: [...new Set(list.map((h) => h.threadId))], held });
  if (new Set(its.map((h) => h.pid)).size > 1) return two(its);
  const nearer = mine.filter((h) => !(h.lockAt > 0) && (h.kind === 'primary' || h.kind == null) && depth(h) < near), dark = nearer.filter((h) => h.kind == null);
  if (dark.length) return { unread: [...new Set(dark.map((h) => h.threadId))], held };
  if (nearer.length) return two([...nearer, ...its]);   // (the window's own program has a file open and no lock, and one that it runs keeps some: nobody can tell)
  const [first, second] = its.filter((h) => h.kind !== 'subagent' && h.kind !== 'review').sort((a, b) => b.lockAt - a.lockAt);
  if (!first) return { ...byFileOf(mine.filter((h) => !(h.lockAt > 0) && depth(h) <= near)), held };   // (its helpers' locks alone count, its own went by another name: the file that it has open says it)
  if (first.silent ? first.young : first.kind == null) return { unread: [first.threadId], held };
  if (second && second.threadId !== first.threadId && first.lockAt - second.lockAt <= SAME_LOCK_MS) return two([first, second]);
  return first.silent ? { waits: first.threadId, dir: first.lockDir, held, row: first } : { threadId: first.threadId, pid: first.pid, held, row: first };
}
/** when an id of today's form was made (a v7 id: its first 48 bits are that moment), or null */
const madeAt = (id) => (V7_ID_RE.test(String(id || '')) ? parseInt(String(id).replace(/-/g, '').slice(0, 12), 16) : null);
const BEGUN_MS = 2000;
/** PURE — THE SAME IN THE WORDS OF THE LAW OF A WINDOW THAT WENT ON (row B-9a0f, step two): what the terminal's own program has in front now, and how that came to stand there, as src/server/window-standing.js farOf hears it from a paired machine for Claude.
 *  The id tells its making; beside the time of its lock that tells one begun there at that moment (some ms apart; BEGUN_MS) from an older one that a person brought back. `at`: when the walk began, by this computer's clock
 *  → { state: 'own', cid, readAt, since, made, firstAt, bornAt, parent, answered, spoke, dir, beside, aside } · { state, readAt }: 'none' (no program, or it holds nothing) · 'unread' (not known now: the next look) · 'no-front' (what it holds never says which one is in front: a version without locks, two
 *  programs side by side, two taken in one moment). `since`: its lock was taken · `made`: 'now' | 'before' | null (an id of another form tells nothing) · `parent`: the one it was forked from · `answered`: it has a file, so somebody has spoken in it; one without a file is an answer too: the
 *  window takes it at the command (主开发 r18828) and waits for its first word · `spoke`: all that the same program has open and that have a file, no helper's among them · `dir`: the folder of its locks, which tells of the next change
 *  `beside`: IT HAS NO FILE, AND ONE THAT THAT PROGRAM HAD OPEN BEFORE IT WAS WRITTEN SINCE ITS LOCK WAS TAKEN, so it may be a helper's whose file is late: a person begins no conversation while a turn runs (Codex has /new, /clear and /fork off till it is over: tui slash_command.rs, 0.177.3), and an agent begins a helper only
 *  in one, whose file has the answer to that very call some ms behind the lock · `aside`: those that a helper or a review runs in, by their own heads, AND WHOSE LOCK IS NEWER than that of the one in front: none of them was ever a conversation of the window, and the program never
 *  left the one in front for them. (One that a person brings back has a newer lock than whatever ran in between) */
function frontAnswer(wrapper, holders, { at = Date.now() } = {}) {
  const say = (state) => ({ state, readAt: at });
  if (!Array.isArray(holders)) return say('unread');
  const v = ownThreadOf(wrapper, holders), r = v.row;
  if (v.unread) return say('unread');
  if (!r) return say(v.ambiguous || v.threadId ? 'no-front' : 'none');   // (by its open file alone: nothing says when it was taken up)
  const born = madeAt(r.threadId), made = born === null ? null : Math.abs(r.lockAt - born) <= BEGUN_MS ? 'now' : 'before';
  const its = holders.filter((h) => h && h.pid === r.pid && h.start === r.start).sort((a, b) => (b.lockAt || 0) - (a.lockAt || 0));   // (the newest first: a paired machine names no more than FRONT_IDS_MAX of them)
  return { ...say('own'), cid: r.threadId, since: r.lockAt, made, firstAt: made === 'now' ? r.lockAt : born, bornAt: born, parent: r.from || null, answered: r.silent !== true, spoke: [...new Set(its.filter((h) => h.kind === 'primary' && v.held.includes(h.threadId)).map((h) => h.threadId))], dir: r.lockDir || null,
    beside: r.silent === true && its.some((h) => h.wroteAt > r.lockAt && !(h.lockAt > r.lockAt)), aside: [...new Set(its.filter((h) => (h.kind === 'subagent' || h.kind === 'review') && h.lockAt > r.lockAt).map((h) => h.threadId))] };
}
/** B-7e2d (主开发 r14696): THE DEVICE's ANSWER for a terminal conversation it opened — `birth` is the root as the device recorded it at
 *  that open (never a request's), the holders walk is THIS machine's, the judge is ownThreadOf above. Runs in the device's walk child,
 *  never on its loop. → { state: 'own', threadId, kind } · { state: 'ambiguous' } · { state: 'unread' } (a walk not known, a birth or a
 *  head not read: never «none») · { state: 'none' } (nothing held yet: its CLI writes its rollout at its first prompt) ·
 *  { state: 'no-procfs' } (no process file system: no witness on this machine). No path and no other conversation's id. */
function ownCodexThread({ birth, sessionsDir = null, listHolders = listOpenCodexRolloutHolders, procfs = null } = {}) {
  const readable = procfs !== null ? procfs === true : (process.platform === 'linux' && require('./proc-identity').hasProc());
  if (!readable) return { state: 'no-procfs' };
  if (!birth || !Number.isFinite(birthTicks(birth.start))) return { state: 'unread' };
  let holders = null;
  try { holders = listHolders(sessionsDir ? { sessionsDir } : {}); } catch { holders = null; }
  if (!Array.isArray(holders)) return { state: 'unread' };
  const v = ownThreadOf(birth, holders);
  if (v.threadId) return { state: 'own', threadId: v.threadId, kind: 'primary' };
  if (v.ambiguous) return { state: 'ambiguous' };
  if (v.unread) return { state: 'unread' };
  return { state: 'none' };
}
/** B-7e2d (主开发 r14696): WHAT CROSSES THE LINK — the one shape of codex-own-thread's answer, whatever the walk child printed: a known
 *  state, and for 'own' a thread id of the rollout name's form with its kind, and beside every state when this machine opened the terminal, by its own clock (`openedAt`, rounds 572 and 612: whether the thread began there); anything else (a line not understood, an id of another
 *  form) is 'unread' — never 'none', never a path. PURE. */
const OWN_STATES = new Set(['own', 'ambiguous', 'unread', 'none', 'no-procfs']);
const OWN_TID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function ownThreadAnswerOf(a) {
  const openedAt = a && Number.isSafeInteger(a.openedAt) && a.openedAt > 0 ? a.openedAt : null;   // beside EVERY state (row B-16eb): the hub knows the thread's id by another road too, and compares it with this. null: this agent did not open that terminal; no field at all: an agent of before this
  const st = a && typeof a === 'object' && OWN_STATES.has(a.state) ? a.state : 'unread';
  if (st !== 'own') return { state: st, openedAt };
  return typeof a.threadId === 'string' && OWN_TID_RE.test(a.threadId) ? { state: 'own', threadId: a.threadId, kind: 'primary', openedAt } : { state: 'unread', openedAt };
}
/** B-7e2d (主开发 r14710 (4)): ONE HOLDER ROW AS THE JUDGE NEEDS IT — the thread's id, the holder's pid, start and boot, its chain
 *  (at most 8 hops of { pid, start }), its kind, and when its lock was taken (row B-9a0f; `silent`, `young`, and what frontAnswer reads beside them: `wroteAt`, `from`); no path of a conversation. The folder of its locks goes along to that machine's
 *  own agent, which watches it, and no further (frontPartOf). → the row | null (a row of another shape). PURE. */
const HOLDER_START_RE = /^l\d+$/, LOCK_DIR_MAX = 256;
function holderRowOf(h) {
  if (!h || typeof h !== 'object' || typeof h.threadId !== 'string' || !OWN_TID_RE.test(h.threadId) || !Number.isInteger(h.pid) || h.pid <= 1 || !HOLDER_START_RE.test(String(h.start || ''))) return null;
  const chain = (Array.isArray(h.chain) ? h.chain : []).slice(0, 8).filter((a) => a && Number.isInteger(a.pid) && HOLDER_START_RE.test(String(a.start || ''))).map((a) => ({ pid: a.pid, start: a.start }));
  const lock = Number(h.lockAt) > 0 ? { lockAt: Number(h.lockAt), ...(h.silent === true ? { silent: true } : {}), ...(h.young === true ? { young: true } : {}), ...(Number(h.wroteAt) > 0 ? { wroteAt: Number(h.wroteAt) } : {}), ...(isCodexId(h.from) ? { from: h.from } : {}),
    ...(typeof h.lockDir === 'string' && h.lockDir.length <= LOCK_DIR_MAX && path.isAbsolute(h.lockDir) ? { lockDir: h.lockDir } : {}) } : {};
  return { threadId: h.threadId, pid: h.pid, start: h.start, boot: typeof h.boot === 'string' ? h.boot.slice(0, 64) : '', chain, kind: ['primary', 'subagent', 'review'].includes(h.kind) ? h.kind : null, ...lock };
}
/** …the device's walk CHILD's answer (agentd --codex-holders-child): { procfs: false } (no process file system) · { procfs: true,
 *  holders: null } (a walk not known, or a list past DISCOVERY_CODEX_OPEN_MAX: never a part of it) · { procfs: true, holders: rows }.
 *  Its bytes: at most 1000 rows of at most ~1000 bytes each (an id, a pid, a start, a boot id, 8 hops, a kind, its lock's facts) — the agent reads it
 *  under OWN_HOLDERS_CHILD_MAX_BYTES (2 MiB). `readAt` (row B-9a0f): when this walk began, by this machine's clock: whatever it names was so then or later. */
function holdersForJudge({ sessionsDir = null, listHolders = listOpenCodexRolloutHolders, procfs = null, now = Date.now } = {}) {
  const readable = procfs !== null ? procfs === true : (process.platform === 'linux' && require('./proc-identity').hasProc());
  if (!readable) return { procfs: false, holders: null };
  const readAt = now(); let rows = null; try { rows = listHolders(sessionsDir ? { sessionsDir } : {}); } catch { rows = null; }
  if (!Array.isArray(rows) || rows.length > DISCOVERY_CODEX_OPEN_MAX) return { procfs: true, holders: null };
  return { procfs: true, holders: rows.map(holderRowOf).filter(Boolean), readAt };
}
/** …and the agent's read of that answer (whatever the child printed): the same shape, every row passed through holderRowOf. PURE. */
function holdersAnswerOf(v) {
  if (!v || typeof v !== 'object' || (v.procfs !== true && v.procfs !== false)) return { procfs: null, holders: null };
  if (v.procfs === false) return { procfs: false, holders: null };
  if (!Array.isArray(v.holders) || v.holders.length > DISCOVERY_CODEX_OPEN_MAX) return { procfs: true, holders: null };
  return { procfs: true, holders: v.holders.map(holderRowOf).filter(Boolean), ...(whenOf(v.readAt) ? { readAt: whenOf(v.readAt) } : {}) };
}
/** row B-9a0f, step three: WHO IS IN FRONT, AS IT CROSSES THE LINK, whatever stands behind it: frontAnswer's words in one closed form, on both sides (the agent's before it goes out, the hub's as it comes) → { state } (not «own»: it names no conversation) ·
 *  { state: 'own', cid, readAt, since, made, firstAt, bornAt, parent, answered, spoke, aside, beside, told }. IDS ALONE of any other conversation, and those of the same program; no path: `told` stands in the folder's place: did a watch of the folder of its locks stand there before this look began,
 *  so that the machine rings for the next change. Every moment by that machine's clock, in whole ms. PURE */
const FRONT_STATES = new Set(['own', 'none', 'unread', 'no-front', 'no-procfs', 'not-held']), FRONT_IDS_MAX = 64;
const whenOf = (v) => (Number.isFinite(v) && v >= 1 && v < 8.64e15 ? Math.round(v) : null);
function frontPartOf(a) {
  const state = a && typeof a === 'object' && FRONT_STATES.has(a.state) ? a.state : 'unread'; if (state !== 'own') return { state };
  const readAt = whenOf(a.readAt), since = whenOf(a.since), ids = (list) => (Array.isArray(list) ? list : []).filter(isCodexId).slice(0, FRONT_IDS_MAX); if (!isCodexId(a.cid) || !readAt || !since) return { state: 'unread' };
  return { state, cid: a.cid, readAt, since, made: a.made === 'now' || a.made === 'before' ? a.made : null, firstAt: whenOf(a.firstAt), bornAt: whenOf(a.bornAt), parent: isCodexId(a.parent) ? a.parent : null, answered: a.answered === true, spoke: ids(a.spoke), aside: ids(a.aside), beside: a.beside === true, told: a.told === true };
}
/** THE AGENT'S ANSWER TO codex-own-thread for one terminal: `rec` = its record of it, held for the hub that asks (null: none), `rootOf(rec)` = its program's root → { birth } · { state } (claude-lock-rule rootOf: one that came back to a program this machine held is found by its holder's mark), `walk(after, begun)` =
 *  the one walk of this machine. `front`: the hub asks who stands in front as well: then a way back is told too, the look is no older than `after`, and `watched(dir)` watches the folder that this program's locks lie in and says since when (0: nobody does). A hub from before that asks neither, and is answered as ever */
async function codexAnswerFor(rec, { front = false, after = 0, rootOf, walk, watched = () => 0 }) {
  const answer = (a, f = a) => ({ ...(a.state === 'not-held' ? { state: 'not-held', openedAt: null } : ownThreadAnswerOf({ ...a, openedAt: rec ? rec.openedAt : null })), ...(front ? { front: frontPartOf(f) } : {}) });
  if (!rec || (rec.kept && !front)) return answer({ state: 'not-held' });
  const { birth, state } = await rootOf(rec); if (!birth) return answer({ state });
  const w = front ? await walk(after, true) : await walk(); if (w.procfs === false) return answer({ state: 'no-procfs' });
  if (!Array.isArray(w.holders)) return answer({ state: 'unread' });
  const own = ownCodexThread({ birth, listHolders: () => w.holders, procfs: true }); if (!front) return answer(own);
  const f = frontAnswer(birth, w.holders, { at: w.readAt }), stood = f.dir ? watched(f.dir) : 0; return answer(own, { ...f, told: stood > 0 && stood <= f.readAt });
}
/** B-7e2d (主开发 r14710 (4)): THE DEVICE PAYS ONE WALK AT A TIME — one walk child in flight, its answer kept `keepMs`; every sid asked
 *  meanwhile is judged (ownThreadOf, in the agent) against that ONE list. `runChild(cb)` starts the walk child (cb(err, stdout)); a
 *  child that fails answers { procfs: null, holders: null } (not known). → walk(): Promise<{ procfs, holders }>
 *  `read(line, or null for a child that failed)` = another walk's own reading of its child's answer (row B-8656: the locks of Claude) · walk(after): a kept answer whose walk began no later than that moment is none (a hub that has it already, and asks what is so since) · walk(after, true): nor is one that is out and began before it: that one is waited for, and then
 *  there is another (row B-9a0f: what rang came behind its beginning) */
function ownWalkKeeper({ runChild, keepMs = 5000, now = Date.now, read = holdersAnswerOf } = {}) {
  let cur = null;
  return function walk(after = 0, begun = false) {
    if (cur && !cur.done && begun && after > cur.began) { const again = () => walk(after, true); return cur.p.then(again, again); }
    if (cur && !cur.done) return cur.p;
    if (cur && after > 0 && after >= cur.began) cur = null;
    const age = cur && cur.done ? now() - cur.at : -1; if (age >= 0 && age < keepMs) return Promise.resolve(cur.r);   // (one that this clock says is still to come is none: it was set back meanwhile)
    const w = { done: false, began: now(), at: now(), r: null };
    w.p = new Promise((resolve) => {
      let ended = false;
      const fin = (r) => { if (ended) return; ended = true; w.r = r; w.done = true; w.at = now(); resolve(r); };
      try {
        runChild((err, out) => {
          if (err) { fin(read(null)); return; }
          let v = null; try { v = JSON.parse(String(out || '')); } catch { v = null; }
          fin(read(v));
        });
      } catch { fin(read(null)); }
    });
    cur = w;
    return w.p;
  };
}
/** B-7e2d (主开发 r14696 / r14710 (5), (7)): THE AGENT's RECORD OF ITS TERMINALS' ROOTS — sid → the record of the LAST open under that
 *  id; dropped at ITS terminal's exit only (a newer open under the same id keeps its own); held FOR the hub whose link opened it (its key,
 *  none from an older hub): another hub's link is answered nothing. PURE (a Map). */
function ownRootsTable() {
  const t = new Map();
  return {
    open(rec) { t.set(rec.sid, rec); return rec; },
    exit(rec) { if (rec && t.get(rec.sid) === rec) t.delete(rec.sid); },
    heldFor(sid, hub = null) { const r = typeof sid === 'string' ? t.get(sid) : null; return r && (r.hub || null) === (hub || null) ? r : null; },
    all() { return [...t.values()]; },   // (row B-8656: the terminals that one walk answers for)
    size() { return t.size; },
  };
}
/** B-7e2d (主开发 r14696): A TERMINAL's ROOT, AS THE DEVICE RECORDS IT AT THE OPEN — one read of its /proc stat and one of the boot id,
 *  OFF the loop → { pid, start, boot } | null (no process file system, the process gone, a line not understood). `read`: a suite's
 *  stand-in. A start does not change at an exec, so the root read here is the CLI's own when the terminal exec'd it. */
async function rootBirthAsync(pid, { read = (f) => fs.promises.readFile(f, 'utf8') } = {}) {
  if (!Number.isInteger(pid) || pid <= 1) return null;
  try {
    const [st, boot] = await Promise.all([read('/proc/' + pid + '/stat'), Promise.resolve().then(() => read('/proc/sys/kernel/random/boot_id')).catch(() => '')]);
    const rest = String(st).slice(String(st).lastIndexOf(')') + 2).split(' ');
    return /^\d+$/.test(rest[19] || '') ? { pid, start: 'l' + rest[19], boot: String(boot).trim() } : null;
  } catch { return null; }
}

/** "is this pid actually claude" — the PID-reuse verification the local sweep
 *  has had for years and the daemon snapshot's lock scan never had.
 *
 *  IT IS THE SWEEP'S RULE (B-3185 r3, the STANDING-SWEEP twin). This used to be
 *  `comm.includes('claude') || cmdline.includes('claude')` — the substring rule
 *  B-3185 retired on the kill side and left standing here because "it only
 *  labels a card RUNNING". That is a real difference in blast radius and not a
 *  reason for two spellings: a lock file whose pid had been recycled by ANY
 *  process that merely names a path under ~/.claude (an editor, a `tail -f`, an
 *  agent worktree checkout) answered YES and produced the phantom "running"
 *  session this function exists to prevent. One predicate now, in
 *  src/cli-identity.js, with the shell twin beside it. */
function pidLooksClaude(pid) {
  return isCliProcess(pid, 'claude');
}

/** B-55ac: THE START OF THE PROCESS A LOCK NAMES, for the row a page draws (its Terminate hands number AND start back, and only that
 *  very process is ended) → a token in src/proc-identity.js's form | null (unknown: the row's end is refused by name). First the lock's
 *  OWN `procStart` (the CLI wrote it at its start: /proc stat field 22 — Linux only); else the start the machine that listed the lock
 *  read beside it: `startTok` in a device's snapshot, an `LT <pid> <token>` line of the ssh listing (a Mac's lock carries no such field).
 *  A start read NOW is that of whatever holds the number now: one born AFTER the lock was written (`startedAt`; ps's text only — a tick
 *  is no clock time) did not write it, and the row gets none. The margin: ps's whole seconds. */
function lockStart(lock, startOf = null) {
  const own = lockOwnStart(lock), now = own ? null : lockNowStart(lock, startOf);
  return own || (now && bornAfterLock(lock, now) ? null : now);
}
/** …the two starts it chooses from: the lock's own word, and what the machine that listed it read of the process under that number */
const lockOwnStart = (lock) => { const own = lock && lock.procStart != null ? String(lock.procStart) : ''; return /^\d{1,20}$/.test(own) ? 'l' + own : null; };
const lockNowStart = (lock, startOf) => PI.shownStart(lock && lock.startTok) || PI.shownStart(startOf && startOf.get(Number(lock && lock.pid))) || null;
/** …and whether ps's text says that process was born after the lock was written. Asked first: a Mac's lock carries the text of its own birth
 *  (`procStartFt`). Where that is the very text read now, the process wrote the lock, whatever the two clocks say (one set back between the
 *  birth and the lock); in another form, or another zone, the two never agree and nothing changes */
const lockOwnText = (lock) => (typeof lock.procStartFt === 'string' ? lock.procStartFt.trim().replace(/\s+/g, ' ') : '');
const bornAfterLock = (lock, now) => now[0] === 'u' && lockOwnText(lock) !== now.slice(1) && Date.parse(now.slice(1) + ' UTC') > Number(lock.startedAt) + 5000;

/** B-55ac (主开发 r16353): THE NUMBER THIS LOCK NAMES IS ANOTHER PROCESS'S NOW, by the start `now` that machine read under it: it is not the
 *  one the lock states (both in ticks), or ps's text says that process was born after the lock was written. Such a lock was left by a CLI
 *  that was killed or whose machine restarted: no conversation runs there, though somebody answers under its number. PROOF ONLY: a start
 *  nobody could read, two that compare with nothing (a lock that states none where ticks are read) or a lock whose time is no
 *  millisecond of a clock (none, or seconds: it would read as 1970) is false, and the lock stands. The text counts where the machine says
 *  it is a `mac`: its kernel writes the birth down once, at the fork, so a clock set later moves nothing; another system may add the
 *  time of its boot at each reading, and there a step of the clock would end a living conversation (主开发 r16381). */
function lockOutlived(lock, now, mac = false) {
  const own = lockOwnStart(lock); if (!now) return false;
  if (now[0] === 'l') return !!own && now !== own;
  return mac && Number(lock.startedAt) >= 1e12 && bornAfterLock(lock, now);
}


/** THE PROGRAMS THIS MACHINE HOLDS FOR A PAIRED TERMINAL (row B-fb3d, 主开发 r16712 / r16717), read by the device agent's snapshot child: a mark
 *  of src/spawn/dial-hold.js, ~/.vibespace/hold/<sid>/ — `p` = the program's pid, birth and boot id, its holder's pid and birth, one a line;
 *  `c` = the conversation it was started to resume; `bare` = nothing holds it. One is named only where a client can reach it now: the recorded
 *  birth proven, the holder not proven gone, the socket there and this user's own (FIND's LIVE; test-dial-terminal-hold reads the same marks
 *  both ways). The press asks FIND anew: this only shows the way.
 *  → { holds: [{ sid, pid, start, conv }], left } (none: an empty list; `left` = past the bound, the oldest) · null = that folder could not be
 *  read: nothing is said of it, never «none» */
const HELD_MARKS_MAX = 200, HELD_FILE_MAX = 4096, HELD_SID = /^[A-Za-z0-9_-]{1,64}$/;
function heldProgramsOf(home, { sockDir = '/tmp', uid = typeof process.getuid === 'function' ? process.getuid() : null } = {}) {
  const root = path.join(home, '.vibespace', 'hold'), changed = (n) => { try { return fs.statSync(path.join(root, n)).mtimeMs; } catch { return 0; } };
  let names = []; try { names = fs.readdirSync(root).filter((n) => HELD_SID.test(n)); } catch (e) { return e && e.code === 'ENOENT' ? { holds: [], left: 0 } : null; }
  const left = Math.max(0, names.length - HELD_MARKS_MAX);
  if (left) names = names.map((n) => [n, changed(n)]).sort((a, b) => b[1] - a[1]).slice(0, HELD_MARKS_MAX).map((x) => x[0]);
  const linesOf = (f) => { try { return fs.statSync(f).isFile() ? readHeadText(f, HELD_FILE_MAX).split('\n') : []; } catch { return []; } };   // never a pipe: its open waits for a writer
  const holds = [];
  for (const sid of names) {
    try {
      const m = path.join(root, sid); if (fs.existsSync(path.join(m, 'bare'))) continue;
      const [p, start, boot = '', hp, ht] = linesOf(path.join(m, 'p')), pid = Number(p);
      if (!(pid > 1) || !PI.shownStart(start)) continue;
      const sock = fs.statSync(path.join(sockDir, `vs-${sid}`)); if (!sock.isSocket() || (uid !== null && sock.uid !== uid)) continue;   // first: a program that ended took its socket along, and a birth costs a Mac one `ps`
      if (PI.tokenVerdict(pid, start, boot) !== 'same' || (hp && ht && ['gone', 'zombie', 'pid-recycled'].includes(PI.tokenVerdict(Number(hp), ht, boot)))) continue;
      const conv = String(linesOf(path.join(m, 'c'))[0] || '').trim();
      holds.push({ sid, pid, start, conv: /^[\w-]{1,200}$/.test(conv) ? conv : '' });
    } catch { }   // no such process, no socket: no way back to that one
  }
  return { holds, left };
}

/** THE CHATS VIBESPACE STARTED ON THIS MACHINE THAT STILL RUN (row B-fb3d, 主开发 r16834 / r16850), read by the device agent's snapshot child: an agent's own
 *  record of a pipe chat, ~/.vibespace/<agent's folder>/state/sessions/<sid>.json — its program's pid and birth, and its start line. One is named only where
 *  that very program lives (the birth proven) and no end is on record, and only from the folder of the agent this list is made for (`agent`, `ownAgentOf`): it attaches to no
 *  other's. `conv` = the conversation a CLI with no lock file of its own was started to go on with (`startedToGoOn`); a Claude one is told by its lock, on the row. `fork` = the
 *  one a Claude fork was made from: its lock may name that one until its first message (writer-sweep.js vs_rec_forks). Nothing else of the start line leaves this function: it names
 *  an account's folder. → { chats: [{ sid, pid, start, conv, fork? }], left } · null = a folder that could not be read: nothing is said, never «none» */
const CHAT_RECORDS_MAX = 200, CHAT_RECORD_BYTES = 256 * 1024;
/** the ChatGPT conversation a start line goes on with, '' = none: a new one, or a fork, whose parent it only reads */
const startedToGoOn = (line) => (/\bCODEX_WEBUI_FORK=1/.test(line) ? '' : (/\bCODEX_WEBUI_RESUME_ID=([0-9A-Za-z_-]{1,200})/.exec(line) || [])[1] || '');
/** the conversation a Claude start line is a FORK of, '' = it is none: the flag stands right behind the id it resumes, as the adapter writes it */
const startedAsForkOf = (line) => (/--resume[^0-9A-Za-z]*([0-9A-Za-z_-]+)['", ]*--fork-session/.exec(line) || [])[1] || '';
/** the folder of the agent whose environment this is, its name alone (the same rule in sh: src/writer-sweep.js ownAgentFn; src/agentd/agentd.js ROOT) */
const ownAgentOf = (env = {}) => String(env.VIBESPACE_DEVICE_ROOT || env.VIBESPACE_AGENTD_ROOT || 'agentd').replace(/[/\\]$/, '').split(/[/\\]/).pop() || 'agentd';
function chatRunsOf(home, agent = 'agentd') {
  const dir = path.join(home, '.vibespace', agent, 'state', 'sessions'), found = [];
  let names = []; try { names = fs.readdirSync(dir); } catch (e) { return e && e.code === 'ENOENT' ? { chats: [], left: 0 } : null; }
  for (const n of names) if (n.endsWith('.json') && HELD_SID.test(n.slice(0, -5))) { try { const st = fs.statSync(path.join(dir, n)); if (st.isFile() && st.size <= CHAT_RECORD_BYTES) found.push([path.join(dir, n), n.slice(0, -5), st.mtimeMs]); } catch { } }
  const left = Math.max(0, found.length - CHAT_RECORDS_MAX), chats = [];
  for (const [f, sid] of found.sort((x, y) => y[2] - x[2]).slice(0, CHAT_RECORDS_MAX)) {
    try {
      const m = JSON.parse(fs.readFileSync(f, 'utf8')), pid = Number(m.childPid);
      if (m.exited !== undefined || !(pid > 1) || !PI.shownStart(m.startTime)) continue;   // an end on record costs no look at a birth (a Mac runs one `ps` for each)
      const line = (Array.isArray(m.cmd) ? m.cmd : []).join(' '), fork = startedAsForkOf(line);
      if (PI.tokenVerdict(pid, m.startTime, '') === 'same') chats.push({ sid, pid, start: m.startTime, conv: startedToGoOn(line), ...(fork ? { fork } : {}) });
    } catch { }   // no such process, a record half written: no way back to that one
  }
  return { chats, left };
}

/**
 * interpretDiscoveryLines — the ONE interpretation of the discovery fact
 * lines (OS/LOCK/LT/J/H/N/T/C/HC/NC/SC/CO/K/HOLD/CHAT) into resumable session cards. It was ~120 lines
 * inline in hosts.discoverSessions; extracting it (R5 step 2 of
 * docs/design-three-tier.md) lets the DEVICE compute its own claims (the
 * `discovery.v2` op) with the byte-identical logic the server used to run
 * centrally — the orchestrator then only merges across machines. `claimJsonls`
 * is INJECTED (it lives in session-store, which this tiny module must not
 * pull in); the daemon passes its bundled copy, the server passes its own.
 * Pure: `out` string + descriptor in, plain session array out.
 */
function interpretDiscoveryLines(out, { hostId, hostName, claimJsonls }) {
  const locks = [];
  const keeperBySession = new Map(); // claudeSessionId → {sid} (live keeper sessions)
  const jsonls = [];
  const heads = new Map(); // jsonl path -> first record (cwd source)
  const codexRollouts = []; // B-10ed: codex rollout files on the host
  const codexCwd = new Map(); // rollout path -> cwd
  const codexNames = new Map(); // rollout path -> name (S3: NC lines, codex naming rule)
  const titleText = new Map(); // jsonl path -> its TT lines (the CLI's own title — titleFromText picks the newest)
  const codexOpen = new Set(); // thread ids held open by a codex process (S3: CO lines)
  const codexTitles = new Map(); // thread id (small letters) -> { name, at }: what Codex calls it (CT lines)
  const codexAgent = new Map(); // rollout path -> SC tokens (sub-agent classification, 2026-09-24)
  const tailIds = new Map(), tailRead = new Set(); // jsonl path -> [sessionIds in tail, last = current writer]; every path with a T line, one that names nobody included
  const startOf = new Map(); // B-55ac: a live lock's pid -> the start THAT machine read of the process under it (LT lines)
  let mac = false; // …and whether that machine says it is a Mac (the OS line; an older agent says nothing): lockOutlived
  const realOf = new Map(); // B-16d7: a listed cwd -> the real path THAT machine resolved (R lines; only when they differ)
  const chatByProc = new Map(), chatByConv = new Map(); // B-fb3d (CHAT lines): the same of a chat VibeSpace started there that still runs -> its record's id
  const heldByProc = new Map(), heldByConv = new Map(); // B-fb3d (HOLD lines): «pid start» of a held program, and the conversation it was started to resume -> its holder
  for (const line of out.split('\n')) {
    if (line.startsWith('K ')) {
      // keeper meta: '<sid>\t<json>' — index by claude session id when known
      try {
        const ti = line.indexOf('\t');
        const ksid = line.slice(2, ti).trim();
        const km = JSON.parse(line.slice(ti + 1));
        if (ksid && km && km.exited === undefined) {
          const key = km.claudeSessionId || km.resumeId;
          if (key) keeperBySession.set(key, { sid: ksid, childPid: km.childPid });
        }
      } catch { }
      continue;
    }
    if (line.startsWith('LOCK ')) { try { locks.push(JSON.parse(line.slice(5))); } catch {} }
    else if (line.startsWith('LT ')) { const m = /^LT (\d+) (.+?)\r?$/.exec(line); if (m && PI.shownStart(m[2])) startOf.set(Number(m[1]), m[2]); }
    else if (line.startsWith('OS ')) mac = line.slice(3).trim() === 'Darwin';
    else if (line.startsWith('HOLD ')) {
      try {
        const t = line.indexOf('\t'), sid = line.slice(5, t), h = JSON.parse(line.slice(t + 1));
        if (!HELD_SID.test(sid)) continue;
        if (Number(h.pid) > 1 && PI.shownStart(h.start)) heldByProc.set(`${Number(h.pid)} ${h.start}`, sid);
        if (typeof h.conv === 'string' && h.conv) heldByConv.set(h.conv.toLowerCase(), sid);
      } catch { }
    }
    else if (line.startsWith('CHAT ')) {
      try {
        const t = line.indexOf('\t'), sid = line.slice(5, t), c = JSON.parse(line.slice(t + 1));
        if (!HELD_SID.test(sid)) continue;
        if (Number(c.pid) > 1 && PI.shownStart(c.start)) chatByProc.set(`${Number(c.pid)} ${c.start}`, { sid, fork: typeof c.fork === 'string' ? c.fork : '' });
        if (typeof c.conv === 'string' && c.conv) chatByConv.set(c.conv.toLowerCase(), sid);
      } catch { }
    }
    else if (line.startsWith('J ')) {
      const m = line.match(/^J ([\d.]+) (\d+) (.+)$/);
      if (m) jsonls.push({ mtime: parseFloat(m[1]) * 1000, size: +m[2], path: m[3] });
    } else if (line.startsWith('C ')) {
      // codex rollout (B-10ed): "C <mtime> <size> <path>"
      const m = line.match(/^C ([\d.]+) (\d+) (.+)$/);
      if (m) codexRollouts.push({ mtime: parseFloat(m[1]) * 1000, size: +m[2], path: m[3] });
    } else if (line.startsWith('HC ')) {
      const t = line.indexOf('\t');
      const m = t > 3 && line.slice(t + 1).match(/^"cwd":"([^"]*)"/);
      if (m) codexCwd.set(line.slice(3, t), m[1]);
    } else if (line.startsWith('NC ')) {
      // codex early user record (S3): "NC <path>\t<raw line, may be cut at
      // 2000B>" — the codex naming rule skips injected blocks, so the first
      // NC line that names wins (extractCodexThreadMeta's exact behaviour)
      const t = line.indexOf('\t');
      if (t > 3) {
        const fp = line.slice(3, t);
        if (!codexNames.has(fp)) {
          const name = nameFromCodexUserLine(line.slice(t + 1));
          if (name) codexNames.set(fp, name);
        }
      }
    } else if (line.startsWith('SC ')) {
      // codex thread classification (2026-09-24): "SC <path>\t<tokens>" — the
      // OWN session_meta's thread_source / parent_thread_id / agent_* fields
      // (grep -o over the line; classifyCodexThread is the one rule)
      const t = line.indexOf('\t');
      if (t > 3 && !codexAgent.has(line.slice(3, t))) codexAgent.set(line.slice(3, t), line.slice(t + 1));
    } else if (line.startsWith('CT ')) codexTitlesOf(line.slice(3), codexTitles);   // the last line that Codex's own list of names has of a listed thread
    else if (line.startsWith('CO ')) {
      // rollout held OPEN by a codex process (S3): "CO <path>" — the thread
      // is RUNNING there (resume must not put a second app-server on it)
      const tid = codexThreadIdOf(line.slice(3).trim());
      if (tid) codexOpen.add(tid.toLowerCase());
    } else if (line.startsWith('T ')) {
      const t = line.indexOf('\t');
      if (t > 2) {
        const ids = line.slice(t + 1).split(',').map(s => s.trim()).filter(s => /^[\w-]+$/.test(s));
        tailRead.add(line.slice(2, t)); if (ids.length) tailIds.set(line.slice(2, t), ids);
      }
    } else if (line.startsWith('R ')) {
      // B-16d7: «R <cwd>\t<real>» — the machine's OWN real path of a cwd it lists (a symlinked folder); the hub never resolves
      // another machine's path itself (task-groups _realHere): this is the only road one reaches it
      const t = line.indexOf('\t');
      if (t > 2) { const c = line.slice(2, t), r = line.slice(t + 1).replace(/\r$/, ''); if (c && r.startsWith('/') && !realOf.has(c)) realOf.set(c, r); }   // (equal = resolved, no link)
    } else if (line.startsWith('H ')) {
      const t = line.indexOf('\t');
      const m = t > 2 && line.slice(t + 1).match(/^"cwd":"([^"]*)"/);
      if (m) heads.set(line.slice(2, t), { ...(heads.get(line.slice(2, t)) || {}), cwd: m[1] });
    } else if (line.startsWith('TT ')) {
      // the CLI's own title lines (lane session-title-record): the newest parseable one names the card's middle rung
      const t = line.indexOf('\t');
      if (t > 3) { const fp = line.slice(3, t); titleText.set(fp, (titleText.get(fp) || '') + line.slice(t + 1) + '\n'); }
    } else if (line.startsWith('N ')) {
      const t = line.indexOf('\t');
      if (t > 2) {
        const fp = line.slice(2, t);
        // first user record → session name (same rule as local naming);
        // content is either a plain string ("content":"...") or an array of
        // blocks ("content":[{"type":"text","text":"..."}]) — support both.
        // The line may be truncated at 1500 bytes.
        // ONE naming rule (discovery-facts, 2.278.0) — this parser used to
        // whitespace-collapse the whole message while local took the first
        // line: the same session named differently local vs remote.
        const name = nameFromUserLine(line.slice(t + 1));
        if (name && !heads.get(fp)?.name) heads.set(fp, { ...(heads.get(fp) || {}), name });
      }
    }
  }
  // lock-first claim per project dir — shared claimJsonls (same algorithm as
  // local /api/sessions): exact id (lock.sessionId = filename for non-resumed
  // sessions) → tail ids (resumed: records carry the CURRENT id while the
  // filename keeps the ORIGINAL) → mtime fallback. The old "newest JSONL in
  // the lock's dir" attributed files arbitrarily with N parallel sessions in
  // one cwd (real incident: 4 running read as 5; kill → wrong id stopped).
  const encode = (cwd) => (cwd || '').replace(/[/._]/g, '-');
  const byDir = new Map(); // projDirName -> { locks: [], jsonls: [] }
  const dirGroup = (d) => {
    if (!byDir.has(d)) byDir.set(d, { locks: [], jsonls: [] });
    return byDir.get(d);
  };
  for (const j of jsonls) dirGroup(path.basename(path.dirname(j.path))).jsonls.push(j);
  // B-55ac: a lock a dead CLI left names no running conversation. It COUNTS in the match below and takes nothing: left out, a folder with
  // its transcript and one new lock that states no id would be «one lock, one transcript», and that one would be given it unread. Tails
  // are read of the 60 newest transcripts of the 200 listed: a dead one's past them is its own by its NAME, or the match by time could
  // hand it to a lock that lives (主开发 r16381)
  const dead = new Set(locks.filter((l) => lockOutlived(l, lockNowStart(l, startOf), mac))), deadIds = new Set([...dead].map((l) => l.sessionId));
  for (const lock of locks) dirGroup(encode(lock.cwd)).locks.push(lock);
  // B-fb3d: the holder of the very process a lock names (its number AND the start that machine reads under it now) — the row then says which
  // (`heldSid`: a way back into the running program, src/lib/session-card.js). Never `keeperSid`: that is another road's, and its card reads STOPPED
  // `chatSid`: the same of a chat's program (the agent's own record of it); never beside a `heldSid`, one process has one keeper; a fork whose lock still names the conversation it
  // was made from is none of that one's (its own card names it from its first message on)
  const heldOf = (l) => { const now = lockNowStart(l, startOf), sid = now && heldByProc.get(`${Number(l.pid)} ${now}`), chat = now && !sid && chatByProc.get(`${Number(l.pid)} ${now}`); return sid ? { heldSid: sid } : chat && !(chat.fork && chat.fork === l.sessionId) ? { chatSid: chat.sid } : {}; };
  const claimed = new Set(); // jsonl paths
  const runningIds = new Set();
  const sessions = [];
  for (const [, g] of byDir) {
    if (!g.locks.length) continue;
    const jmetas = g.jsonls.map(j => ({ id: path.basename(j.path, '.jsonl'), mtime: j.mtime, path: j.path }));
    const claims = claimJsonls(
      g.locks.map(l => ({ sessionId: dead.has(l) ? null : l.sessionId || null, exactOnly: dead.has(l), startedAt: l.startedAt, lock: l })),
      jmetas,
      (j) => tailIds.get(j.path) || (deadIds.has(j.id) && !tailRead.has(j.path) ? [j.id] : null),
    );
    const matchedLocks = new Set();
    for (const [jid, w] of claims) {
      const jm = jmetas.find(j => j.id === jid);
      claimed.add(jm.path);
      runningIds.add(jid);
      matchedLocks.add(w.lock);
      // pid rides to the card so Terminate can reach killRemotePid (2.191.0
      // — without it the EXTERNAL card's confirm ended in a silent no-op)
      sessions.push({ sessionId: jid, cwd: w.lock.cwd, status: 'remote-running', host: hostId, hostName: hostName, mtime: jm.mtime, pid: Number(w.lock.pid) || undefined, pidStart: lockStart(w.lock, startOf) || undefined, keeperSid: (keeperBySession.get(jid) || keeperBySession.get(w.lock.sessionId))?.sid, ...(w.lock.sessionId === jid ? heldOf(w.lock) : {}) });   // …a lock matched by its transcript's end or time names another id: the press asks the machine for THIS one, and would hear of none
    }
    // Locks with no JSONL yet (brand-new session, nothing flushed): list by
    // the lock's own sessionId instead of dropping them (or, before this fix,
    // stealing another session's transcript) — parity with local Step 3.
    for (const l of g.locks) {
      if (dead.has(l) || matchedLocks.has(l) || !l.sessionId || runningIds.has(l.sessionId)) continue;
      runningIds.add(l.sessionId);
      sessions.push({ sessionId: l.sessionId, cwd: l.cwd || null, status: 'remote-running', host: hostId, hostName: hostName, mtime: l.startedAt || Date.now(), pid: Number(l.pid) || undefined, pidStart: lockStart(l, startOf) || undefined, keeperSid: keeperBySession.get(l.sessionId)?.sid, ...heldOf(l) });
    }
  }
  for (const j of jsonls) {
    if (claimed.has(j.path)) continue;
    const sid = path.basename(j.path, '.jsonl');
    if (runningIds.has(sid)) continue; // already listed via a lock
    const head = heads.get(j.path);
    sessions.push({ sessionId: sid, cwd: head?.cwd || null, name: head?.name || null, cliTitle: titleFromText(titleText.get(j.path), { first: head?.name, folder: head?.cwd }) || null, projDir: path.basename(path.dirname(j.path)), status: 'remote-stopped', host: hostId, hostName: hostName, mtime: j.mtime });
  }
  // Codex rollouts → resumable cards (B-10ed). threadId = the uuid tail of
  // the rollout filename (CODEX_TID_RE, .jsonl or .jsonl.zst — the same rule
  // codex-session-store uses). S3: a rollout held OPEN by a codex process on
  // the host (CO line) is RUNNING there → 'remote-running' (the client shows
  // it EXTERNAL and Resume refuses to double-write); names come from the NC
  // lines through the codex naming rule.
  // A .jsonl and its .jsonl.zst TWIN list ONCE, and the PLAIN twin's facts
  // win: "first in mtime order" (both producers sort newest-first —
  // hosts.js `sort -rn`, agentd.js `b.mtimeMs - a.mtimeMs`) actually picked
  // the COMPRESSED twin, because compression happens AFTER the last write, so
  // the .zst is always the newer file. The ssh scanner can only read a
  // compressed head where the host has zstd(1), so the card silently lost the
  // cwd/name its plain twin's HC/NC lines carried. Facts are MERGED (either
  // twin fills what the other lacks) and mtime is the newer of the two — the
  // pair is one thread.
  // B-437e unit 1 A: a conversation taken back has TWO files (codexTakenBack) and lists once too: its own first file's facts win
  // (the later file opens with what came after the take-back, so it would name the card by a later message), its time is the newer
  // one's, and it runs where either is held open. One rank for both rules: the first file before the later one, then plain before .zst.
  const byTid = new Map(); // tid(lower) -> merged rollout facts
  for (const r of codexRollouts) {
    const tid = codexThreadIdOf(r.path);
    if (!tid) continue;
    const key = tid.toLowerCase();
    const rank = (codexTakenBack(r.path) ? 0 : 2) + (isZstPath(r.path) ? 0 : 1);
    const cwd = codexCwd.get(r.path) || null;
    const name = codexNames.get(r.path) || null;
    const sc = codexAgent.has(r.path) ? codexAgent.get(r.path) : null;
    const cur = byTid.get(key);
    if (!cur) { byTid.set(key, { tid, rank, cwd, name, sc, mtime: r.mtime }); continue; }
    cur.mtime = Math.max(cur.mtime, r.mtime);
    if (rank > cur.rank) { cur.rank = rank; cur.tid = tid; if (cwd) cur.cwd = cwd; if (name) cur.name = name; if (sc != null) cur.sc = sc; }
    if (!cur.cwd && cwd) cur.cwd = cwd;
    if (!cur.name && name) cur.name = name;
    if (cur.sc == null && sc != null) cur.sc = sc;
  }
  for (const [key, r] of byTid) {
    const running = codexOpen.has(key);
    const card = { sessionId: r.tid, backend: 'codex', cwd: r.cwd || null, name: r.name || null, status: running ? 'remote-running' : 'remote-stopped', host: hostId, hostName: hostName, mtime: r.mtime };
    if (running && heldByConv.has(key)) card.heldSid = heldByConv.get(key);   // B-fb3d: codex keeps no lock of its own — the conversation its holder was started to resume, as FIND reads it
    else if (running && chatByConv.has(key)) card.chatSid = chatByConv.get(key);   // …and of a chat: the one its start line went on with (startedToGoOn)
    // A SUB-AGENT (or review) thread says so, with its parent — the listing
    // and the sidebar's agent-kind filter treat it exactly like a local one.
    // Its NC name would be the PARENT's first message (a v2 child copies the
    // inherited context below its own history), so it is named by the codex
    // agent rule instead. Primary cards keep their shape byte-for-byte.
    if (r.sc != null) {
      const c = classifyCodexThread(codexMetaFromAgentFields(codexAgentFieldsFromScTokens(r.sc)));
      if (c.agentKind !== 'primary') {
        card.sourceKind = c.sourceKind;
        card.agentKind = c.agentKind;
        card.agentRole = c.agentRole || '';
        card.agentNickname = c.agentNickname || '';
        card.parentThreadId = c.parentThreadId || null;
        if (c.agentPath) card.agentPath = c.agentPath;
        card.name = deriveCodexAgentName(c.agentKind, c.agentRole, c.agentNickname) || card.name;
      }
    }
    const title = card.agentKind ? null : codexTitles.get(key); if (title && !nobodysName(title.name, card.name, card.cwd)) card.cliTitle = title.name;   // (a helper keeps the name of its role)
    sessions.push(card);
  }
  // B-16d7: a row whose cwd THAT machine resolved carries it — `hostRealCwd` (equal to the cwd: resolved, no link), never the page's `realCwd`
  // (that one is the HUB's own stamp, src/sessions-assemble.js); task-membership membershipCwds reads it for another machine
  for (const s of sessions) { const r = s.cwd ? realOf.get(s.cwd) : null; if (r) s.hostRealCwd = r; }
  return sessions;
}


/** B-16d7: THE CWDS A MACHINE RESOLVES — ONE list for both roads (主开发's round wz421di05, the parity law): every live lock's
 *  cwd and every listed head cwd (the ssh script's vs_real reads the same two; codex heads on NEITHER road). A cwd whose JSON
 *  spelling holds an escape (a backslash) is resolved on neither: its row keeps the H rule's raw spelling, so a decoded real
 *  folder would never match it. Absolute only, at most 200 distinct. */
function cwdsToResolve(snap) {
  const out = [];
  for (const c of [...(snap?.locks || []).map((l) => l && l.cwd), ...(snap?.jsonls || []).map((j) => j && j.headCwd)]) {
    if (typeof c !== 'string' || !c.startsWith('/') || c.includes('\\') || /[\x00-\x1f\x7f]/.test(c) || out.includes(c) || out.length >= 200) continue;
    out.push(c);
  }
  return out;
}
/** B-16d7: THE DEVICE'S RESOLVER — run ONLY in the discovery snapshot's child process (agentd.js), off the loop and bounded: each
 *  folder 1 s, all of them 3 s. Every RESOLVED folder is said, its real path equal or not (an equal one tells the hub the folder
 *  is no link — a link replaced by a folder leaves the hub's map); a folder that does not answer, or one past the budget, says
 *  nothing. → [[cwd, real], …] — the ssh script's vs_real prints the same «R <cwd>\t<real>» for the same list. */
async function realCwdsOf(snap, { eachMs = 1000, budgetMs = 3000, fsp = fs.promises } = {}) {
  const out = [], end = Date.now() + budgetMs;
  for (const c of cwdsToResolve(snap)) {
    const left = end - Date.now();
    if (left <= 0) break;
    let t = null;
    // (a folder, as the script's «cd -P» needs one: a cwd that is a file resolves on neither road)
    const work = (async () => { const r = await fsp.realpath(c); return (await fsp.stat(r)).isDirectory() ? r : null; })().catch(() => null);
    const r = await Promise.race([work, new Promise((res) => { t = setTimeout(() => res(null), Math.min(eachMs, left)); })]);
    clearTimeout(t);
    if (typeof r === 'string' && r.startsWith('/') && !/[\x00-\x1f\x7f]/.test(r)) out.push([c, r]);
  }
  return out;
}

/**
 * synthesizeDiscoveryLines — device SNAPSHOT (raw facts) → the LOCK/J/H/N/TT/T/
 * C/HC/NC/SC/CT/CO/HOLD/CHAT line format interpretDiscoveryLines consumes. It was inline in
 * hosts.discoverSessions; extracted with the interpreter (R5) so the whole
 * chain (snapshot → synthesize → interpret) can run ON the device — the
 * `discovery.v2` op — with byte-identical logic. The ssh script emits these
 * same lines directly, which is why the format is the seam.
 */
function synthesizeDiscoveryLines(snap) {
  const lines = [];
  if (snap?.platform === 'darwin') lines.push('OS Darwin'); // B-55ac: as the ssh listing says it (lockOutlived)
  for (const l of (snap?.locks || [])) lines.push('LOCK ' + JSON.stringify(l));
  for (const j of (snap?.jsonls || [])) {
    const fp = `/HOME/.claude/projects/${j.projDir}/${j.file}`;
    lines.push(`J ${(j.mtimeMs / 1000).toFixed(4)} ${j.size} ${fp}`);
    if (j.headCwd !== undefined) lines.push(`H ${fp}\t"cwd":"${j.headCwd || ''}"`);
    for (const u of j.userLines || []) lines.push(`N ${fp}\t${u}`);
    for (const u of j.titleLines || []) lines.push(`TT ${fp}\t${u}`); // the CLI's own title (lane session-title-record)
    if (j.tailIds) lines.push(`T ${fp}\t${j.tailIds.join(',')},`);
  }
  for (const r of (snap?.codexRollouts || [])) {
    lines.push(`C ${(r.mtimeMs / 1000).toFixed(4)} ${r.size} ${r.path}`);
    if (r.headCwd) lines.push(`HC ${r.path}\t"cwd":"${r.headCwd}"`);
    for (const u of r.userLines || []) lines.push(`NC ${r.path}\t${u}`); // S3: name candidates
    if (r.agentTokens) lines.push(`SC ${r.path}\t${r.agentTokens}`); // sub-agent classification (2026-09-24)
  }
  for (const [id, name] of Object.entries((snap && snap.codexTitles) || {})) lines.push(`CT ${JSON.stringify({ id, thread_name: name })}`);   // what Codex calls them
  for (const p of (snap?.codexOpen || [])) lines.push(`CO ${p}`); // S3: open rollouts = running threads
  for (const h of (Array.isArray(snap?.holds) ? snap.holds : [])) if (h && HELD_SID.test(String(h.sid))) lines.push(`HOLD ${h.sid}\t${JSON.stringify({ pid: h.pid, start: h.start, conv: h.conv })}`); // B-fb3d; an older agent's snapshot has no such list: nothing is said
  for (const c of (Array.isArray(snap?.chats) ? snap.chats : [])) if (c && HELD_SID.test(String(c.sid))) lines.push(`CHAT ${c.sid}\t${JSON.stringify({ pid: c.pid, start: c.start, conv: c.conv, ...(c.fork ? { fork: c.fork } : {}) })}`); // …the chats VibeSpace started there; an older HUB reads no such line
  for (const e of (Array.isArray(snap?.realCwds) ? snap.realCwds : [])) { const [c, r] = Array.isArray(e) ? e : []; if (typeof c === 'string' && typeof r === 'string' && !/[\t\n\r]/.test(c + r)) lines.push(`R ${c}\t${r}`); } // B-16d7: the device's own real paths
  return lines.join('\n');
}

// B-5278 unit 2, its third part (r1044: the agent's parse of a big reply on its own loop): THE REPLY IS BOUNDED — each kind of row
// where it is made, and the whole by the child's DISCOVERY_CHILD_MAX_BYTES (their worst sum passes it: that bound, with its named
// refusal, is the true cap; a real home answers about 100 KB), so
// its parse (snapshotChildVerdict) and its re-serialization (the reply line) on the agent's loop are bounded too. Measured on the test
// machine at load 44 (probe run e02fea655-20261121054147-box): a 4 MiB answer = parse 15 ms, reply 41 ms, the claims road 93 ms; the
// old 64 MiB bound = 192 / 612 / 936 ms. The rows are bounded where they are made: the newest 200 conversations (60 with head facts),
// 100 codex rollouts (30 with head facts), 200 real paths — and now at most DISCOVERY_LOCKS_MAX live locks of at most
// DISCOVERY_LOCK_FILE_MAX each, and DISCOVERY_CODEX_OPEN_MAX open rollouts. What is left out is counted (`left`) and said once by the
// hub. A child's answer past DISCOVERY_CHILD_MAX_BYTES is refused by name (discovery-too-large): the kept snapshot answers.
const DISCOVERY_LOCKS_MAX = 1000, DISCOVERY_LOCK_FILE_MAX = 64 * 1024, DISCOVERY_CODEX_OPEN_MAX = 1000, DISCOVERY_CHILD_MAX_BYTES = 16 * 1024 * 1024;
/** PURE: which lock files a snapshot reads — none over fileMax bytes, the newest first, at most max of them → { take: [entry], left } */
function pickLockFiles(entries, { max = DISCOVERY_LOCKS_MAX, fileMax = DISCOVERY_LOCK_FILE_MAX } = {}) {
  const fit = []; let left = 0;
  for (const e of Array.isArray(entries) ? entries : []) {
    if (!e || typeof e.name !== 'string') continue;
    if (!(Number(e.size) <= fileMax)) { left++; continue; }
    fit.push(e);
  }
  fit.sort((a, b) => (Number(b.mtimeMs) || 0) - (Number(a.mtimeMs) || 0));
  if (fit.length > max) left += fit.length - max;
  return { take: fit.slice(0, max), left };
}

// B-5278 unit 2 (the coordinator's r849, THE LAW): A DISCOVERY WALK NEVER RUNS ON THE DEVICE AGENT's LOOP. The walk runs in a
// CHILD (a slow or network home never holds the agent); the release fell back to the SAME walk INLINE on any end of that
// child — its bound's kill among them — so on a slow home every conversation of that machine stalled for the whole walk, at
// each discovery. Now a child that ends without a snapshot (killed at its bound, failed, could not start, no snapshot)
// answers what the agent already has: its LAST snapshot, its age said (`stale`), or that end BY NAME when it has none.
// PURE: the child is handed in (runChild(cb) → cb(err, stdout)); `kept` is the agent's own {snap, at}.
function snapshotChildVerdict(err, stdout) {
  if (!err) {
    let r = null; try { r = JSON.parse(stdout); } catch { }
    return r && r.jsonls ? { snap: r } : { error: 'the discovery walk answered no snapshot', code: 'discovery-child-failed' };
  }
  if (err.spawnFailed || (typeof err.code === 'string' && /^E[A-Z0-9]+$/.test(err.code) && err.syscall !== undefined)) return { error: `the discovery walk could not start (${err.code || 'spawn'})`, code: 'discovery-child-unstarted' };
  // (r908 (4)) a child ended for TOO MUCH OUTPUT is said as that (Node kills it at its buffer — a kill, not its time bound)
  if (err.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') return { error: `the discovery walk answered more than its bound (${DISCOVERY_CHILD_MAX_BYTES / 1024 / 1024} MiB)`, code: 'discovery-too-large' };
  if (err.killed || err.signal) return { error: `the discovery walk did not finish (${err.signal || 'killed'} at its bound)`, code: 'discovery-timeout' };
  return { error: `the discovery walk failed (${String((err && err.message) || err).split('\n')[0].slice(0, 160)})`, code: 'discovery-child-failed' };
}
// (r908 (1)) THE ANSWER GOES BY DISCOVERY_ANSWER_MS, UNDER THE HUB's WAIT (it stops at 12 s for the snapshot, 15 s for the
// claims): a slow walk is not a hung one — the child walks on to its own bound (30 s), and what it lands is KEPT for the
// next ask, while this ask is answered the kept snapshot with its age (or «still walking», by name). (r908 (2)) ONE WALK
// CHILD AT A TIME a machine: an ask that meets a walk in flight JOINS it; a walk older than DISCOVERY_STUCK_MS (its bound
// and a hold window — a child stuck in an uninterruptible read outlives its kill) is let go and said, so at most one stuck
// child a window is left behind, never one an ask.
// (round wl11e5xw6) 8 s, not 10: the hub's 12 s covers the connect, the send and the kept snapshot's transfer too
const DISCOVERY_ANSWER_MS = 8 * 1000, DISCOVERY_STUCK_MS = 60 * 1000;
async function snapshotReply({ runChild, kept, now = Date.now, answerBy = DISCOVERY_ANSWER_MS, stuckAfter = DISCOVERY_STUCK_MS, timers = { setTimeout, clearTimeout }, log = () => { } }) {
  if (kept.inflight && now() - kept.inflight.startedAt > stuckAfter) {
    try { log(`[discovery] the walk started ${Math.round((now() - kept.inflight.startedAt) / 1000)} s ago never ended (past its bound and a hold window): ended, a new one walks`); } catch { }
    // (round wl11e5xw6) the let-go child is ENDED by its held handle, never only forgotten (a home that never answers piled one up
    // a minute); a child truly stuck in an uninterruptible read may outlive even this — at most one a window, said
    try { if (kept.inflight.child && typeof kept.inflight.child.kill === 'function') kept.inflight.child.kill('SIGKILL'); } catch { }
    kept.inflight = null;
  }
  if (!kept.inflight) {
    // (round wl11e5xw6) each walk has its own number: a landing older than the one kept never replaces it — by a guard of its own
    const walk = (kept.walks = (kept.walks || 0) + 1);
    let child = null;
    const p = new Promise((resolve) => {
      try { child = runChild((err, stdout) => resolve(snapshotChildVerdict(err, stdout))); } catch (e) { resolve(snapshotChildVerdict(Object.assign(e instanceof Error ? e : new Error(String(e)), { spawnFailed: true }), '')); }
    }).then((v) => {
      if (kept.inflight && kept.inflight.promise === p) kept.inflight = null;
      if (v.snap && walk > (kept.landed || 0)) { kept.snap = v.snap; kept.at = now(); kept.landed = walk; }
      return v;
    });
    kept.inflight = { promise: p, startedAt: now(), child, walk };
  }
  let timer = null;
  const byDeadline = new Promise((resolve) => { timer = timers.setTimeout(() => resolve({ slow: true }), answerBy); if (timer && timer.unref) timer.unref(); });
  const v = await Promise.race([kept.inflight.promise, byDeadline]);
  timers.clearTimeout(timer);
  if (v.snap) return { snap: v.snap };
  const why = v.slow ? 'discovery-slow' : v.code;
  if (kept.snap) return { snap: kept.snap, stale: { ageMs: Math.max(0, now() - kept.at), why } };
  if (v.slow) return { error: `the discovery walk is still running (past ${Math.round(answerBy / 1000)} s); what it finds is kept for the next ask`, code: 'discovery-slow' };
  return { error: v.error, code: v.code };
}

module.exports = {
  snapshotChildVerdict, snapshotReply, DISCOVERY_ANSWER_MS, DISCOVERY_STUCK_MS,
  pickLockFiles, DISCOVERY_LOCKS_MAX, DISCOVERY_LOCK_FILE_MAX, DISCOVERY_CODEX_OPEN_MAX, DISCOVERY_CHILD_MAX_BYTES, // B-5278 unit 2, part 3
  cwdsToResolve, realCwdsOf, // B-16d7: one list for both roads, the device's bounded resolver
  heldProgramsOf, HELD_MARKS_MAX, chatRunsOf, ownAgentOf, CHAT_RECORDS_MAX, startedToGoOn, startedAsForkOf, // B-fb3d: the programs held for a paired terminal, the chats VibeSpace started there (the snapshot child's reads)
  extractTailIds, nameFromUserRecord, nameFromUserLine, nameFromText, titleFromRecord, titlesFromText, titleFromText, titleLinesOf, codexTitlesOf, codexTitlesIn, CODEX_INDEX, TITLE_NEEDLE, TITLE_NEEDLES, TITLE_HEAD_BYTES, TITLE_TAIL_BYTES, pidLooksClaude, lockStart, interpretDiscoveryLines, synthesizeDiscoveryLines, NAME_MAX,
  // S3 (codex facts + zstd rollouts)
  deriveCodexSessionName, codexAppFront, nameFromCodexUserLine,
  // codex thread classification (2026-09-24): ONE rule for local/daemon/ssh
  classifyCodexThread, formatCodexRoleLabel, deriveCodexAgentName, codexAgentFieldsFromScTokens, codexMetaFromAgentFields, codexScTokensFromHead, SC_KEYS, listOpenCodexRolloutPaths, listOpenRolloutPathsViaLsof, listOpenCodexRolloutHolders, ownThreadOf, frontAnswer, frontPartOf, FRONT_IDS_MAX, codexAnswerFor, ownCodexThread, ownThreadAnswerOf, rootBirthAsync, holderRowOf, holdersForJudge, holdersAnswerOf, ownWalkKeeper, ownRootsTable, LSOF_BUDGET_MS, isCliProcess, CODEX_TID_RE, CODEX_ROLLOUT_RE, codexThreadIdOf, codexTakenBack, codexFileIdOf, isCodexId, codexLaterFile,
  ZSTD_SUPPORTED, ZSTD_MAGIC, isZstPath, isZstBuffer, zstdDecompressFrames, zstdDecompressHead, readHeadText,
  ZSTD_CUT_OK, isSkippableFrame, // the walk over a record's frames (src/zst-plain.js)
};
