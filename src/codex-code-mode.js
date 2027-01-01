'use strict';
/**
 * codex-code-mode.js — ONE THING THAT CODEX DID IS ONE CARD, IN EVERY READING OF IT ⇒ kb-file-structure «WHAT A SCRIPT OF CODEX's DID».
 *
 * In its code mode the model writes a script, the custom tool `exec`, and the script runs the commands and changes the files (`tools.exec_command`, `tools.apply_patch` …). The program numbers each of them by itself, `exec-<uuid>`, and that is what a chat is told as it happens:
 * one card for the command, none for the script. Its file has the script's call under another number (`call_…`), and, where it keeps its threads in pages (0.153 on), a line for each thing the script did (`item_completed`, the same `exec-<uuid>`). Read again after a start of the hub,
 * the list had both: the command, and the script around it.
 *   · WHAT IT DID is drawn from that line as the chat was told it (`commandOf`, `changeOf`), whoever tells it first.
 *   · THE SCRIPT's OWN CARD goes where all that stands on it stands on other cards (`told`): each tool it names has a card of its own here, as many as it names; each line that it printed is a line of those cards; no picture is over; and it came to its end. In any doubt it stays: nothing
 *     goes from a page that is not on it.
 *   · A COMMAND THAT OUTLIVES ITS SCRIPT is told at its end, turns of a clock later: its card takes the script's place, and the scripts that only looked at how it goes on (`write_stdin` with nothing typed) are judged with it.
 *   · A FILE WITHOUT THOSE LINES (an older program's, or a thread kept the old way) is read as ever.
 * All of it is of one turn: `over` empties the table. PURE: no file, no clock; who draws is src/codex-message-manager.js.
 */

const INNER = /^exec-[\w-]+$/;
/** the number that the program gives to what a script does */
const isInner = (id) => typeof id === 'string' && INNER.test(id);
const str = (v) => (typeof v === 'string' ? v : '');

// ── what it did, as the chat was told it ──
/** a word as the program's own joining writes it (the Rust crate shlex, 1.3: bare, else in single quotes, else in double ones, a new piece where no one way will do) */
function quoted(w) {
  if (!w) return "''";
  let out = '';
  for (let i = 0, j = 0; i < w.length; i = j) {
    let bare = true, one = true, two = true; j = i; if (w[i] === '^') { bare = two = false; j++; }
    for (; j < w.length; j++) { const c = w[j], a = bare && /[-+./:@\]_0-9A-Za-z]/.test(c), b = one && !"'^\\".includes(c), d = two && !'`$!^'.includes(c); if (!a && !b && !d) break; bare = a; one = b; two = d; }
    const part = w.slice(i, j); out += bare ? part : one ? `'${part}'` : `"${part.replace(/["\\]/g, '\\$&')}"`;
  }
  return out;
}
const joined = (argv) => (argv.some((w) => w.includes('\0')) ? '<command included NUL byte>' : argv.map(quoted).join(' '));
const failed = (it) => !!it.status && it.status !== 'completed';
/** a `CommandExecution` line → the call and its end as data/bin/codex-chat-wrapper.js records them. `cwd` comes as it stands there, a file:// address */
const commandOf = (it) => ({ name: 'exec_command', input: { command: Array.isArray(it.command) ? joined(it.command.map(String)) : str(it.command), cwd: str(it.cwd) }, output: str(it.aggregated_output), isError: failed(it) });
/** …and a `FileChange` line: its changes stand by their paths, in the order of those */
function changeOf(it) {
  const of = it.changes && typeof it.changes === 'object' ? it.changes : {}, changes = Object.keys(of).sort().map((path) => {
    const c = of[path] || {}, type = c.type === 'add' || c.type === 'delete' ? c.type : 'update';
    return { path, kind: type === 'update' ? { type, move_path: c.move_path ?? null } : { type }, diff: type === 'update' ? str(c.unified_diff) + (c.move_path ? `\n\nMoved to: ${c.move_path}` : '') : str(c.content) };
  });
  return { name: 'apply_patch', input: { reason: '', changes, grantRoot: null }, output: '', isError: failed(it) };
}

// ── what a script names ──
/** its text without its words: a string as "." (an empty one as "", one that is a name of `tools[…]` as it is), no comment, no pattern → null where that cannot be told */
function bareCode(src) {
  let tail = '', last = '', i = 0, deep = 0; const out = [], holes = [], n = src.length;
  const put = (s) => { out.push(s); tail = (tail + s).slice(-40); const t = s.trim(); if (t) last = t[t.length - 1]; };   // (`tail`: what stands just in front, for the whole is not asked at each word)
  const template = () => { for (; i < n; i++) { if (src[i] === '\\') i++; else if (src[i] === '`') { i++; return true; } else if (src[i] === '$' && src[i + 1] === '{') { i += 2; holes.push(0); put('('); return true; } } return false; };
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); i = e < 0 ? n : e; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) return null; i = e + 2; put(' '); continue; }
    if (c === '"' || c === "'") {
      let j = i + 1; for (; j < n && src[j] !== c; j++) { if (src[j] === '\\') j++; else if (src[j] === '\n') return null; }
      if (j >= n) return null; const s = src.slice(i + 1, j); put(!s ? '""' : /\btools\s*(?:\?\.\s*)?\[\s*$/.test(tail) && /^[\w$.:-]+$/.test(s) ? `"${s}"` : '"."'); i = j + 1; continue;
    }
    if (c === '`') { i++; put('"."'); if (!template()) return null; continue; }
    if (c === '/' && (!last || '(,=:[!&|?{};+-*%~^<>'.includes(last) || /\b(?:return|typeof|case|of|in)\s*$/.test(tail))) {
      let j = i + 1, set = false; for (; j < n && (set || src[j] !== '/'); j++) { if (src[j] === '\\') j++; else if (src[j] === '\n') return null; else if (src[j] === '[') set = true; else if (src[j] === ']') set = false; }
      if (j >= n) return null; put('"."'); i = j + 1; continue;
    }
    if (holes.length && c === '{') holes[holes.length - 1]++;
    if (holes.length && c === '}') { if (holes[holes.length - 1] === 0) { holes.pop(); i++; put(')'); if (!template()) return null; continue; } holes[holes.length - 1]--; }
    if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) deep--; put(c); i++;
  }
  return holes.length || deep ? null : out.join('');   // (one that does not close was cut)
}
/** the kind of card that a tool's doing has here (src/codex-message-manager.js `collapseKindOf`) → null: none that we know */
const kindOf = (name) => (/^(?:exec_command|shell_command|local_shell|shell)$/.test(name) ? 'bash' : name === 'apply_patch' ? 'write' : name === 'view_image' ? 'image' : /^web_+(?:search|run|fetch)$/.test(name) ? 'search' : /^mcp__/.test(name) ? 'mcp' : null);
/** a script → { wants: how many cards of each kind it names, looks: the processes it only looks at } | null: it names something that has no card here, or what it names cannot be told */
function namesOf(code) {
  const out = typeof code === 'string' ? bareCode(code) : null; if (out === null) return null;
  const wants = new Map(), looks = [];
  for (const m of out.matchAll(/(?<![\w$.])tools\b/g)) {
    const t = /^\s*\??\.\s*([A-Za-z_$][\w$]*)|^\s*(?:\?\.\s*)?\[\s*"([^"]+)"\s*\]/.exec(out.slice(m.index + 5, m.index + 300)), name = t && (t[1] || t[2]); if (!name) return null;
    if (name === 'write_stdin') { const a = /^\s*\(\s*\{([^{}]*)\}/.exec(out.slice(m.index + 5 + t[0].length)), id = a && /(?:^|[,\s])"?session_id"?\s*:\s*(\d+)\s*(?:,|$)/.exec(a[1]); if (!id || /chars"?\s*:(?!\s*"")/.test(a[1])) return null; looks.push(id[1]); continue; }
    const kind = kindOf(name); if (!kind) return null; wants.set(kind, (wants.get(kind) || 0) + 1);
  }
  return wants.size || looks.length ? { wants, looks } : null;
}

// ── what it printed ──
const HEAD = /^Script (?:(completed|failed|terminated)|running with cell ID (\S+))\n(?:Wall time [^\n]*\n)?(?:Output:\n?)?/;
/** the output of a script, or of a look at one → { how: completed · failed · terminated · running · cut · null (a word of it on its way), cell, texts, pictures } | null: something else stands in it */
function saidOf(output) {
  const parts = Array.isArray(output) ? output : [{ type: 'input_text', text: output }], texts = []; let pictures = 0;
  for (const p of parts) { if (p && typeof p.text === 'string') texts.push(p.text); else if (p && p.type === 'input_image') pictures++; else return null; }
  const head = HEAD.exec(texts[0] || ''); if (head) { texts[0] = texts[0].slice(head[0].length); return { how: head[2] ? 'running' : head[1], cell: head[2] || null, texts, pictures }; }
  return /^(?:Wall time:? [^\n]*\n)?aborted by user\b/.test(texts[0] || '') ? { how: 'cut', cell: null, texts: [], pictures } : { how: null, cell: null, texts, pictures };
}
/** an end that tells nothing: the person stopped it, or it printed nothing */
const saysNothing = (output) => { const r = saidOf(output); return !!r && !r.pictures && (r.how === 'cut' || (r.how === 'completed' && r.texts.every((t) => !t.trim()))); };
const blockOf = (card) => (card.content && card.content[0]) || {};
const LINES = new WeakMap();   // the block of a card → the lines of its output (an edit makes another block)
const linesOf = (card) => { const b = blockOf(card); let s = LINES.get(b); if (!s) LINES.set(b, s = new Set(str(b.output).split('\n').map((l) => l.trim()))); return s; };
const RESULT = new Set(['chunk_id', 'wall_time_seconds', 'exit_code', 'session_id', 'original_token_count', 'output']);   // what a script is handed of a command
const CUT = /…\d+ \w+ truncated…/;
/** does all of it stand on these cards? `runs(id)`: is the process of that number on one */
function stands(text, cards, runs) {
  const line = (l) => !/[\p{L}\p{N}]/u.test(l) || cards.some((c) => linesOf(c).has(l)) || /^(?:Warning: truncated output \(original token count: \d+\)|Total output lines: \d+)$/.test(l)
    || (/^(?:Success\. Updated the following files:|[AMD] \S.*)$/.test(l) && cards.some((c) => c.collapseKind === 'write'))
    || (CUT.test(l) && l.split(CUT).every((p) => !p.trim() || cards.some((c) => str(blockOf(c).output).includes(p.trim()))));
  const all = (s) => s.split('\n').every((l) => line(l.trim()));
  const value = (v) => v === null || (typeof v === 'string' ? all(v) : Array.isArray(v) ? v.every(value) : typeof v === 'object' && Object.keys(v).every((k) => RESULT.has(k)) && (v.session_id === undefined || runs(String(v.session_id))) && (v.output === undefined || (typeof v.output === 'string' && all(v.output))));
  const t = text.trim(); if (!t) return true;
  if (t[0] === '{' || t[0] === '[') { let v; try { v = JSON.parse(t); } catch { return all(t); } return value(v); }
  return all(t);
}

/** THE SCRIPTS OF THE TURN THAT IS READ. Each: { id: its call, card, names, code, at, until, said, texts, pictures, did: [{ id, card, at, live }] }; an answer names those whose card goes, in the order they began */
class Scripts {
  constructor() { this.over(); }
  /** the turn is over, and nothing of it is known here any more */
  over() { this.list = []; this.byCall = new Map(); this.byInner = new Map(); this.procs = new Map(); this.lookers = new Map(); }
  begins(id, card, code, at) { const s = { id, card, code: str(code), names: namesOf(code), at, until: Infinity, said: null, texts: [], pictures: 0, did: [], gone: false }; this.list.push(s); this.byCall.set(id, s); for (const p of s.names ? s.names.looks : []) this.lookers.set(p, [...(this.lookers.get(p) || []), s]); }
  /** did the card of this call go? */
  went(id) { const s = this.byCall.get(id); return !!s && s.id === id && s.gone; }
  /** a look at a script that went on behind its first answer: what comes of that call is of it */
  looksAt(callId, cell) { const s = cell != null && this.list.find((x) => x.said && x.said.cell === String(cell)); if (s) this.byCall.set(callId, s); }
  /** whose it is: the one script that ran when it began. Where two ran at once, the one whose text has the words of it; else nobody's. The chat's own clock is a little behind the program's: what it was told of just after a script's end is that one's */
  _ownerOf(at, live, words) {
    const ran = this.list.filter((s) => s.at <= at + 50 && at <= s.until + 50); if (!ran.length) return (live && this.list.filter((s) => s.at <= at && at <= s.until + 2000).pop()) || null;
    const of = ran.length > 1 && words ? ran.filter((s) => s.code.includes(words) || s.code.includes(JSON.stringify(words).slice(1, -1))) : ran; return of.length === 1 ? of[0] : null;
  }
  /** something that has a card was done. `proc`: its process; `live`: the chat was told of it · `words`: of its command → { behind: the card it stands behind, in the order they began, its: its script, gone } */
  did(id, card, { at, proc = null, live = false, words = '' } = {}) {
    let s = this.byInner.get(id) || null, x = s && s.did.find((d) => d.id === id); if (proc) this.procs.set(String(proc), card);
    if (!live || !s) { const o = this._ownerOf(at, live, words); if (o && o !== s) { if (x) s.did.splice(s.did.indexOf(x), 1); s = o; x = { id, card, at, live: live || !!(x && x.live) }; s.did.push(x); this.byInner.set(id, s); } else if (x) x.at = at; if (s) s.did.sort((a, b) => a.at - b.at); }
    const before = s ? s.did[s.did.indexOf(x) - 1] : null;
    return { behind: before ? before.card : s && !s.gone ? s.card : null, its: s, gone: this._judge([s, ...(proc ? this.lookers.get(String(proc)) || [] : [])]) };
  }
  /** the end of something that it did came */
  again(id) { return this._judge([this.byInner.get(id)]); }
  /** what came of a call → { its: a script's, gone: is its card gone, by this or before }, or null */
  says(callId, output, at) {
    const s = this.byCall.get(callId); if (!s) return null;
    const r = saidOf(output); s.said = r ? { how: r.how || (s.said && s.said.how) || null, cell: r.cell } : { how: 'odd', cell: null }; if (r) { s.texts.push(...r.texts); s.pictures += r.pictures; }
    if (s.said.how && s.said.how !== 'running') s.until = at;
    return { its: s, gone: this._judge([s]) };
  }
  /** the list, or the turn, ends here: of a script whose end is not in it, what is known */
  rest() { return this._judge(this.list.filter((s) => !s.said), true); }
  _judge(of, ends = false) { const out = []; for (const s of new Set(of)) if (s && !s.gone && this.told(s, ends)) { s.gone = true; out.push(s); } return out; }
  /** does all that stands on the script's own card stand on other ones? */
  told(s, ends = false) {
    const { names, did, said } = s; if (!names) return false;
    const looked = names.looks.map((p) => this.procs.get(p)); if (looked.some((c) => !c)) return false;
    const has = (kind) => did.filter((d) => d.card.collapseKind === kind).length, open = !said && ends && did.length > 0;
    for (const [kind, n] of names.wants) if (has(kind) < n && !(open && did.some((d) => d.live))) return false;   // (a chat that goes on is told of the next ones too)
    if (open) return true; if (!said || (said.how !== 'completed' && said.how !== 'cut') || s.pictures > has('image')) return false;
    const cards = [...new Set([...did.map((d) => d.card), ...looked])], runs = (id) => this.procs.has(id) || did.some((d) => d.card.status === 'pending');
    return cards.length > 0 && s.texts.every((t) => stands(t, cards, runs));
  }
}

module.exports = { isInner, joined, commandOf, changeOf, namesOf, saidOf, saysNothing, stands, Scripts };
