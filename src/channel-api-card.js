'use strict';
/**
 * ONE RAW-API PROPOSAL = ONE CARD (B-2198 part 2, docs/design-channel-raw-api.md §7; the house grammar of
 * docs/design-communication-panel.zh.md §9 — "answerable where it appears", keyed rows patched in place).
 *
 * PURE (no DOM, no I/O): the chat card at the agent's call row, the Outbox row + its card, the For-you item and the
 * receipt the agent reads on its next turn are all drawn from ONE record (src/server/channel-api-cards.js `records()`,
 * the orchestrator's proposal + its frozen headers / body sha256 / tier / shape) — so a decision on one surface is
 * the same words on the other two. Words are i18n keys + params (the caller's `t` renders them; zh/ja in i18n-*.js).
 */

const W = require('./api-call-words.js');
const HC = require('./hidden-chars.js');               // PURE: a character that is not drawn as what it does
/** r5730 / r5731: a call's words — the answer the hub filed with it through the registry's contract (`p.words`, src/api-call-words.js
 *  describeCall: the kind's own describer, else the table), else the table itself. Never a branch on a kind. */
const wordsOfCall = (p) => { const d = p && p.words && p.words.row === W.DESCRIBED_ROW ? W.describedOk(p.words) : null; return d || W.wordsOf(p); };
// r14162: for a storage's command (method RCLONE) the card's own words come FIRST — a credential's describer never replaces them
const callWords = (p) => (String((p && p.method) || '').toUpperCase() === 'RCLONE' ? W.wordsOf(p) : wordsOfCall(p));

const TTL_MS = 24 * 60 * 60 * 1000;     // a pending proposal expires after 24 h unanswered (said on the card and to the agent)
const BODY_LAID_ROOM = 16 * 1024;       // a body laid out on lines may be this much longer than four times its text; past it, it is drawn as it is written
const BODY_LAID_LINES = 20000;          // …and stand on so many lines (a page lays each of them out, a long list's too)
const NOTE_MAX = 200;                   // the agent's own `--why`, quoted under the title
const WHO_MAX = 24;
/** THE POLICY'S WORD as a chip (card grammar ③) — why it always asks, never a sentence. */
const SENSITIVE_CHIP = Object.freeze({ delete: 'Delete · always asks', path: 'Sensitive path · always asks', 'large-body': 'Large body · always asks', upload: 'Upload · always asks' });
const FATES = Object.freeze(['pending', 'running', 'ran', 'failed', 'rejected', 'expired', 'withdrawn']);
// r14146 R1 / R4 (B-1e09): A STORAGE'S DIRECT COMMAND (method RCLONE) — its chip says why it asks, its technical line is the command and
// the folder it runs in (never a URL), and a command that STARTED has its own fate: «Ran · exit N» or «Ran · ended: why» (never «Not run»,
// never an HTTP word). The ended words by the hub's code (src/mounts.js runDirect / src/server/channel-api.js).
const isRclone = (p) => String((p && p.method) || '').toUpperCase() === 'RCLONE';
const RCLONE_CHIP = Object.freeze({ command: 'Sensitive · rclone {command} · always asks', leaves: 'Sensitive · a move not plainly into the storage · always asks' });
const RCLONE_ENDED = Object.freeze({
  bound: 'Ran · ended at its time bound', 'vault-locked': 'Ran · ended by the vault\'s lock', 'output-bound': 'Ran · ended at its output bound',
  restart: 'Ran · ended by a restart of VibeSpace — what it had done by then stays done', 'hub-exit': 'Ran · ended by a restart of VibeSpace — what it had done by then stays done',
  'access-ended': 'Ran · ended: the access was taken away', 'storage-removed': 'Ran · ended: the storage was removed', 'caller-gone': 'Ran · ended: the asking call ended',
});
const rcloneFirst = (p) => String((p && p.path) || '').split(' ')[0] || 'rclone';
const rcloneChip = (p) => (p && p.sensitive ? { key: RCLONE_CHIP[p.sensitive] || RCLONE_CHIP.command, params: { command: rcloneFirst(p) } } : null);
function rcloneOutcome(p) {
  const r = (p && p.result) || {};
  if (r.ended) return { key: RCLONE_ENDED[r.ended] || 'Ran · ended: {why}', params: { why: String(r.ended) } };
  return { key: 'Ran · exit {exit}', params: { exit: r.exitCode == null ? '?' : r.exitCode } };
}
const rcloneCwd = (p) => (p && p.headers && typeof p.headers['x-rclone-cwd'] === 'string' ? p.headers['x-rclone-cwd'] : null);
// WHAT A PERSON ALLOWS IS SEEN WHOLE (row B-60d4): a technical line is the record's own, never cut here, and ONE line — a line end, a tab
// or a character that is not drawn stands as its code, so no part of a command reads as a line of the card's own
const techLine = (s) => HC.revealHidden(String(s)).replace(/[\t\n\ud800-\udfff]/gu, (c) => `⟦${HC.codeOf(c)}⟧`);
/** a vendor call's address, the same line on the card and in the item (a decoded line end or a direction mark in it stands as its code) */
/** a query's name or value as the address line draws it: a sign that would read as the address's own (another parameter, its end) as the address sends it */
const inQuery = (s, signs) => String(s).replace(signs, (c) => encodeURIComponent(c));
const addressOf = (p, query) => techLine(`${p.method} https://${p.host}${p.path}${query ? `?${query}` : ''}`);
const rcloneTech = (p) => [techLine(`rclone ${String((p && p.path) || '')}`), ...(rcloneCwd(p) ? [techLine(`in ${rcloneCwd(p)}`)] : []), ...(p && p.headers && typeof p.headers['x-rclone-lands'] === 'string' ? [techLine(`lands at ${p.headers['x-rclone-lands']}`)] : [])];   // B-b9e9: a download that asks says where it lands, links followed
/** THE CARD's OWN TWO WORDS IN A COMMAND's LINES, in the page's language (`t`): made where a line is DRAWN, never where it is kept. The model and
 *  the For-you item hold each line in one spelling (an item filed before reads the same; the number it says of a line's length is made for
 *  the drawn line: src/lib/user-todos-row.js drawnLength); the command and the paths are never touched. `techSaid` = a command's lines, `placeSaid` = one of those under the command */
const NOT_TOLD = 'a place that could not be told when it was asked';   // src/server/channel-download-place.js `where`, src/server/channel-api.js
/** a landing's places as src/server/channel-download-place.js `lands` writes them: the first, then one for each --backup-dir after REPLACED; a place is a
 *  path, two of them (« or »: where the file stands and where a link would send it) or NOT_TOLD. The WHOLE line is said in the page's language or, where it
 *  does not read as such a line (« or /» twice in one place), stays whole as it was kept: never half in one language */
const REPLACED = '; the files it replaces go to ';
const landsSaid = (place, t) => {
  let said = '';
  for (const [i, x] of place.split(REPLACED).entries()) {
    const [a, b, more] = x.split(' or /');
    if (x === NOT_TOLD) said = i ? t('{line}; the files it replaces go to a place that could not be told when it was asked', { line: said }) : t('lands at a place that could not be told when it was asked');
    else if (x[0] !== '/' || more !== undefined) return null;
    else { const at = b === undefined ? a : t('{path} or {other}', { path: a, other: `/${b}` }); said = i ? t('{line}; the files it replaces go to {path}', { line: said, path: at }) : t('lands at {path}', { path: at }); }
  }
  return said;
};
const placeSaid = (line, t) => {
  const [, word, place] = /^(in|lands at) ([^]*)$/.exec(line) || [];
  if (!word) return line;
  return word === 'in' ? t('in {path}', { path: place }) : landsSaid(place, t) || line;
};
const techSaid = (lines, t) => (/^rclone /.test(String(lines[0])) ? lines.map((l, i) => (i ? placeSaid(String(l), t) : l)) : lines);
/** row B-60d4: MAY A PRESS FOR MANY COVER THIS CALL? A storage's command: only where its line on the card of many shows the whole of it, the
 *  command in its words and the folder and the landing place under them (`underOf`). A longer one, or one with a line end or another control character in it, asks alone, on its own card */
const LINE_WHOLE_MAX = W.RCLONE_LINE_SHOWN;
const underOf = (p) => (isRclone(p) ? rcloneTech(p).slice(1) : []);
const wholeOnLine = (p) => !isRclone(p) || (!/[\u0000-\u001f\u007f]/.test(String(p.path || '')) && [String(p.path || ''), ...underOf(p)].every((l) => techLine(l).length <= LINE_WHOLE_MAX));
/** WHY A VENDOR REDIRECT WAS NOT FOLLOWED (src/channel-api.js REDIRECT_WHY + `loop`) — the card's 技术细节 words (B-fc37). */
const REDIRECT_WHY_WORDS = Object.freeze({
  approval: 'it would need your approval',
  heavier: 'it does more than the call you approved',
  tier: 'it is beyond the agent\'s API tier',
  'off-host': 'it points to another host — the account\'s token never goes there',
  unreadable: 'its address cannot be read',
  'bad-path': 'its path breaks the API fence\'s rules',
  loop: 'more than 5 redirects, or back to an address already asked',
});
const REDIRECT_CODES = Object.freeze(['api_redirect_unjudged', 'api_redirect_loop']);
const redirectOf = (p) => { const r = (p && p.result) || {}; return REDIRECT_CODES.includes(r.code) && r.to ? r : null; };
/** `decidedBy` words the sweeper stamps through the orchestrator's own reject (status stays `rejected`, the fate is named). */
const SWEEP_BY = Object.freeze({ expired: 'expired', withdrawn: 'withdrawn' });

function fateOf(p) {
  if (!p) return null;
  if (p.status === 'rejected' && p.decidedBy === SWEEP_BY.expired) return 'expired';
  if (p.status === 'rejected' && p.decidedBy === SWEEP_BY.withdrawn) return 'withdrawn';
  return FATES.includes(p.status) ? p.status : 'failed';
}
function sizeText(n) {
  const b = Math.max(0, Number(n) || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}
const whoOf = (p) => (p && p.principal && (p.principal.name || p.principal.id)) || '';
/** row B-46db: A JSON BODY ON LINES, FROM ITS OWN TEXT: every key as often and every number as it is written (never from a
 *  parse, which keeps neither), a string's escapes read as their characters; null for anything but an object or a list in JSON, and for one
 *  whose lines would grow far past its text (a deep nest) or be more than BODY_LAID_LINES (a long list) */
function laidOut(s) {
  try { const j = JSON.parse(s); if (!j || typeof j !== 'object') return null; } catch { return null; }
  const tk = s.match(/"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g) || [], max = s.length * 4 + BODY_LAID_ROOM, line = (d) => { lines++; return `\n${'  '.repeat(d)}`; };
  let out = '', d = 0, lines = 0;
  for (let i = 0; i < tk.length; i++) {
    const c = tk[i];
    if (c === '{' || c === '[') { if (tk[i + 1] === '}' || tk[i + 1] === ']') out += c + tk[++i]; else out += c + line(++d); }
    else if (c === '}' || c === ']') out += line(--d) + c;
    else if (c === ',') out += c + line(d);
    else if (c === ':') out += ': ';
    else out += c[0] === '"' ? JSON.stringify(JSON.parse(c)) : c;
    if (out.length > max || lines > BODY_LAID_LINES) return null;
  }
  return out;
}
/** A BODY AS A PERSON READS IT, its start on the card and the whole of it when it is asked for: a character that is not drawn as what it does
 *  stands as its code, one an escape of the JSON spelled too */
const TEXT_MARKS = Object.freeze({ allowCR: true, allowJoiners: true });   // a text's line ends and an emoji's joiners are what they look like
const bodyWords = (b) => { const s = String(b == null ? '' : b); return HC.revealHidden(laidOut(s) || s, TEXT_MARKS); };
const noteOf = (p) => { const s = p && typeof p.note === 'string' ? p.note.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim() : ''; return s ? s.slice(0, NOTE_MAX) : null; };

/** THE TITLE (card grammar ①②): actor + verb + NAMED object — `{name} wants to {what}`, `what` from the PURE words
 *  table (src/api-call-words.js); `object` = the named thing (the record's resolved name / conversation, else the id
 *  shortened to 8 chars). Never the raw path. */
/** The always-allow button's phrase: the title's verb + object, or "call the <vendor> API" (no method, no path). */
function alwaysWhat(p) {
  const w = callWords(p);
  return w.row ? { key: w.key, params: w.params, text: w.text || null } : { key: 'call the {vendor} API', params: { vendor: w.params.vendor } };
}
function titleOf(p) {
  const w = callWords(p);
  const who = String(whoOf(p)); const name = who.length > WHO_MAX ? `${who.slice(0, WHO_MAX - 1)}…` : who;
  return { key: '{name} wants to {what}', params: { name }, what: { key: w.key, params: w.params, text: w.text || null }, row: w.row,
    object: W.objectView(w.object, { name: p.objectName || null, conv: p.objectConv || null }) };
}

/** THE TITLE AS PLAIN TEXT — the card's tooltip / Outbox row (src/lib/channel-api-card-view.js titleText), the For-you
 *  row's sentence (src/lib/user-todos-actions.js wordsOf) and the agent's English item text: `{object}` = its name, else
 *  its id shortened. `t` = the surface's translator (the default fills the English key), `lang` picks a generated row's
 *  own phrase. PURE. */
const fill = (s, params = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m));
function titleWords(h, { t = fill, lang = 'en' } = {}) {
  const o = h.object;
  const what = t(h.what.text ? h.what.text[lang] || h.what.text.en : h.what.key, { ...h.what.params, object: o ? o.name || o.short || '' : '' });
  return t(h.key, { ...h.params, what });
}

/** The outcome line — the SAME words on the card, the Outbox row, the resolved For-you row. `{key, params}`. */
function outcomeOf(p, { now = Date.now() } = {}) {
  const f = fateOf(p);
  const r = (p && p.result) || {};
  if (f === 'pending' && p && p.result && p.result.notStarted) return { key: 'Not started — {reason} · approve it again', params: { reason: String(p.result.error || p.result.code || '') } };   // r14162: back to pending after «it runs», said
  if (f === 'pending') return { key: 'Waiting for you · expires in {h} h', params: { h: Math.max(1, Math.ceil(((p.at || 0) + TTL_MS - now) / 3600000)) } };
  if (f === 'running') return { key: 'Running…', params: {} };
  if (f === 'ran' && isRclone(p)) return rcloneOutcome(p);
  if (f === 'ran') return { key: 'Ran · {status} · {size}', params: { status: r.status || 0, size: sizeText(r.bytes) } };
  if (f === 'rejected') return p.decidedBy === 'user' || !p.decidedBy ? { key: 'Rejected by you', params: {} } : { key: 'Rejected by {who}', params: { who: String(p.decidedBy) } };
  if (f === 'expired') return { key: 'Expired — unanswered for 24 h, nothing ran', params: {} };
  if (f === 'withdrawn') return { key: 'Withdrawn — {reason}', params: { reason: p.reason || '' } };
  // the vendor answered with a redirect the fence did not follow (B-fc37): said by name, where it pointed in 技术细节
  if (f === 'failed' && redirectOf(p)) {
    if (p.resubmittedAs) return { key: 'The vendor redirected it — resubmitted as a new card', params: {} };
    return r.code === 'api_redirect_loop' ? { key: 'The vendor kept redirecting it — stopped', params: {} } : { key: 'The vendor redirected it — not followed', params: {} };
  }
  return { key: 'Not run — {reason}', params: { reason: (r && r.error) || p.reason || '' } };
}

/** THE OUTBOX ROW'S STATUS (lane outbox-window-scroll-filter, the owner's card law 2026-10-13: «the outcome a short
 *  status») — one word for a decided call («已执行» / «已拒绝» / «已过期» / «已撤回» / «未执行»); a waiting one keeps its
 *  expiry, a redirect its own short sentence. The answer's HTTP status and size ride the card's 技术细节 fold
 *  (`answerOf`), a reason the card's meta line (`outcomeMore`). `{key, params}`. */
function statusOf(p, { now = Date.now() } = {}) {
  const f = fateOf(p);
  if (f === 'pending' || f === 'running') return outcomeOf(p, { now });
  if (f === 'ran' && isRclone(p)) return rcloneOutcome(p);   // r14146 R4: a command's exit (or why it was ended) IS its short status
  if (f === 'ran') return { key: 'Ran', params: {} };
  if (f === 'rejected') return p.decidedBy === 'user' || !p.decidedBy ? { key: 'Rejected', params: {} } : { key: 'Rejected by {who}', params: { who: String(p.decidedBy) } };
  if (f === 'expired') return { key: 'Expired', params: {} };
  if (f === 'withdrawn') return { key: 'Withdrawn', params: {} };
  if (f === 'failed' && redirectOf(p)) return outcomeOf(p, { now });
  return { key: 'Not run', params: {} };
}
/** What the Outbox's opened card adds to the row's short status: a ran call's answer (HTTP status · size) as a 技术细节
 *  line — `answerOf` —, and the full sentence when it carries a reason the one word does not (`outcomeMore`; null when
 *  the row already said everything). */
function answerOf(p) {
  if (fateOf(p) !== 'ran') return null;
  const r = (p && p.result) || {};
  if (isRclone(p)) return { key: 'Output: {size}', params: { size: sizeText(r.bytes) } };   // r14146 R4: no HTTP word on a command
  return { key: 'Answer: HTTP {status} · {size}', params: { status: r.status || 0, size: sizeText(r.bytes) } };
}
function outcomeMore(p, { now = Date.now() } = {}) {
  const o = outcomeOf(p, { now }), s = statusOf(p, { now });
  return ['ran', 'rejected', 'pending', 'running'].includes(fateOf(p)) || o.key === s.key ? null : o;
}
const CJK = '　-〿぀-ヿ㐀-鿿豈-﫿＀-￯';
const CJK_GAP = new RegExp(`([${CJK}])\\s+(?=[${CJK}])`, 'g');
/** THE OUTBOX ROW (lane outbox-window-scroll-filter): the actor · the action · the object only when it has a NAME — an
 *  object known by its id alone (a vendor message id, a folder token) is never on the row: it is the card's 技术细节
 *  line «Object id: …» (`objectId`). An unknown call says "call the <vendor> API" (its method + path ride the fold). The
 *  policy is the chip, the outcome the short status (`statusOf`). `runKey` = what the row SAYS: consecutive rows with
 *  the same key are drawn as ONE row «×n» (a waiting proposal is never grouped — its key is its own id). PURE. */
function rowModel(p, { now = Date.now() } = {}) {
  const fate = fateOf(p);
  const w = callWords(p);
  const o = W.objectView(w.object, { name: p.objectName || null, conv: p.objectConv || null });
  const named = !!(o && o.name);
  const what = !w.row ? { key: 'call the {vendor} API', params: { vendor: w.params.vendor }, text: null, object: null }
    : named ? { key: w.key, params: w.params, text: w.text || null, object: o.name }
      : { ...W.bareWords(w), object: null };
  const who = String(whoOf(p)); const name = who.length > WHO_MAX ? `${who.slice(0, WHO_MAX - 1)}…` : who;
  const status = statusOf(p, { now });
  const chip = isRclone(p) ? rcloneChip(p) : p.sensitive ? { key: SENSITIVE_CHIP[p.sensitive] || 'Sensitive · always asks', params: {} } : null;
  const objectId = w.object && w.object.id ? String(w.object.id) : null;
  return { id: p.id, fate, actionable: fate === 'pending', who: name, what, status, chip, objectId,
    runKey: fate === 'pending' ? `pending:${p.id}` : JSON.stringify([name, what, fate === 'running' ? 'running' : status.key, status.params, chip]) };
}
/** The row's words: «<actor> · <action>» — a Chinese / Japanese phrase loses the generator's space between two CJK
 *  words («删除 消息» → «删除消息»). `t` / `lang` as titleWords. PURE. */
function rowWords(rm, { t = fill, lang = 'en' } = {}) {
  const raw = rm.what.text ? rm.what.text[lang] || rm.what.text.en : rm.what.key;
  const said = String(t(raw, { ...rm.what.params, object: rm.what.object || '' })), what = rm.what.params && rm.what.params.command != null ? said : said.replace(CJK_GAP, '$1');   // row B-60d4: a storage's command keeps every space of its own (between two names it parts them)
  return rm.who ? `${rm.who} · ${what}` : what;
}

/** r5789 must 1 (lane bl-proposals): A FORM's PARTS as the card draws them — a text field's name and text (the hub kept at most
 *  PART_TEXT_MAX bytes of it, belted), a PICTURE by its index (its route draws it: the owner's page only), any other file by its name,
 *  kind and size. Nothing here decodes a body: the hub read the parts once, at the filing. PURE. */
const PARTS_SHOWN = 20;
const nameWords = (s) => HC.revealHidden(HC.headAt(String(s), 200), { allowJoiners: true });   // a field's or a file's name: a character that is not drawn stands as its code
function partsOf(p) {
  return (Array.isArray(p && p.bodyParts) ? p.bodyParts : []).slice(0, PARTS_SHOWN).filter((x) => x && typeof x === 'object').map((x) => ({
    n: Number(x.n) || 0, name: nameWords(x.name || ''), file: x.file == null ? null : nameWords(x.file),
    kind: x.kind ? String(x.kind).slice(0, 100) : null, bytes: Number(x.size) || 0, size: sizeText(x.size),
    ...(x.text != null ? { text: HC.revealHidden(String(x.text), TEXT_MARKS), cut: !!x.cut, m: Number.isInteger(x.m) ? x.m : String(x.text).length, ...(x.signs ? { signs: true } : {}) } : {}), ...(x.picture ? { picture: String(x.picture).slice(0, 40) } : {}),
  }));
}

/** THE CARD MODEL — everything a surface draws; `sig` changes iff a drawn word changes (the keyed patch's test). */
function cardModel(p, { now = Date.now() } = {}) {
  const fate = fateOf(p);
  const q = (p.query || []).map(([k, v]) => `${inQuery(k, /[%&#=]/g)}=${inQuery(v, /[%&#]/g)}`).join('&');
  const body = p.body == null ? null : bodyWords(p.body);
  const m = {
    id: p.id, fate, actionable: fate === 'pending', conv: p.conv || null,
    head: titleOf(p), note: noteOf(p), cred: p.credLabel || p.cred || null,
    request: { method: p.method, host: p.host, path: p.path, query: q }, address: isRclone(p) ? null : addressOf(p, q),
    headers: isRclone(p) ? [] : Object.entries(p.headers || {}).map(([k, v]) => techLine(`${k}: ${v}`)),
    tech: isRclone(p) ? rcloneTech(p) : null,   // r14146 R1: a command's technical line is «rclone <command line>» and the folder it runs in
    body, bodyCut: p.body != null ? Number(p.bodyCut) || 0 : 0,   // row B-46db: 0 = the whole body stands in `body`, else how many of its characters do (the hub's count)
    bodySigns: p.body != null && !!p.bodySigns,   // …and some of its bytes are no text: what is drawn of them is a sign
    bodyBytes: Number(p.bodyBytes) || 0, bodySha: p.bodySha || null,
    bodyKind: p.bodyKind ? String(p.bodyKind).slice(0, 100) : null,   // r5729: a body that is not text — drawn as its kind and size, never as text
    parts: partsOf(p), partsMore: Number(p.bodyPartsMore) || 0,   // r5789 must 1: a form drawn by its parts
    tier: p.tier || null,
    sensitive: isRclone(p) ? rcloneChip(p) : p.sensitive ? { key: SENSITIVE_CHIP[p.sensitive] || 'Sensitive · always asks', params: {} } : null,
    // D2: "always allow" only for a non-sensitive write. Its BUTTON says the plain phrase (the words table's, or "call the
    // <vendor> API" for an unknown call); the exact shape it will allow is drawn in the 技术细节 fold (card grammar ④)
    always: p.offersAlways && !p.sensitive && p.shape ? { key: 'Run and never ask again ({what})', params: { shape: p.shape }, what: alwaysWhat(p) } : null,
    expiresAt: (p.at || 0) + TTL_MS,
    outcome: outcomeOf(p, { now }),
    // B-fc37: where the vendor pointed (method + host + path — the 技术细节 fold) and why it was not followed; the door
    // 「重新提交」 only while the target is one the user may still choose and the card was not resubmitted yet
    redirect: redirectOf(p) ? { status: Number(p.result.status) || null, to: String(p.result.to), why: { key: REDIRECT_WHY_WORDS[p.result.why] || REDIRECT_WHY_WORDS['bad-path'], params: {} } } : null,
    resubmit: fate === 'failed' && !!redirectOf(p) && p.result.resubmit === true && !p.resubmittedAs,
  };
  m.sig = JSON.stringify([m.fate, m.head, m.note, m.request, m.headers, m.tech, m.body, m.bodyCut, m.bodySigns, m.bodyBytes, m.bodySha, m.bodyKind, m.parts, m.partsMore, m.tier, m.sensitive, m.always, m.outcome, m.redirect, m.resubmit]);
  return m;
}

/** THE LINES THE FOR-YOU ITEM CARRIES (row B-60d4): the store takes no string past ITEM_LINE_MAX (src/user-todos.js normalizeCard), so a
 *  longer line keeps its start and the cut mark, and `cut` says it by number: line `line` is `n` characters long, `m` of them stand here.
 *  The item says so above its Approve and names the fold that draws the whole when it is opened (src/lib/user-todos-row.js apiCutHtml). PURE. */
const ITEM_LINE_MAX = 2000;
function itemLines(lines) {
  const tech = lines.map((l) => (l.length > ITEM_LINE_MAX ? `${HC.headAt(l, ITEM_LINE_MAX - 1)}…` : l));
  return { tech, cut: lines.flatMap((l, line) => (l.length > ITEM_LINE_MAX ? [{ line, n: l.length, m: tech[line].length - 1 }] : [])) };
}
const cutTitle = (head, n) => ({ ...head, what: { key: 'run: rclone {command}… (cut: {n} characters in all)', params: { command: head.what.params.command, n }, text: null } });

/** THE FOR-YOU ITEM (origin `channels`) — one per proposal (ACTION_IDENTITY `id`); its Approve names the frozen digest.
 *  Card grammar (lane card-grammar-exceptions): its sentence is the CARD's title — `card.head`, worded on each device
 *  (titleWords) —, its plan line the account + the expiry, its policy a chip (`card.chip`); the raw call (method + URL,
 *  the body's size + sha256) rides `card.tech`, drawn under ONE collapsed 技术细节 fold. `text` / `detail` are the
 *  agent's English (the store's dedupe key); `i18n.text` the fallback of a device that cannot word the card. */
function forYouOf(p) {
  const call = isRclone(p) ? `rclone ${p.path}` : `${p.method} ${p.host}${p.path}`, cred = p.credLabel || p.cred;
  const m = cardModel(p);
  const { tech, cut } = itemLines(isRclone(p) ? m.tech : [m.address, ...(m.bodyBytes || m.bodySha ? [`body ${sizeText(m.bodyBytes)}${m.bodySha ? ` · sha256 ${m.bodySha}` : ''}`] : [])]);
  const head = isRclone(p) && cut.some((c) => c.line === 0) ? cutTitle(titleOf(p), cut[0].n) : titleOf(p);
  return {
    origin: 'channels', urgency: 'normal', by: 'agent', sessionName: 'Channels',
    text: titleWords(head),
    detail: `${call}${p.bodyBytes ? ` · body ${sizeText(p.bodyBytes)}` : ''}${p.sensitive ? ` · sensitive: ${p.sensitive}` : ''} — expires 24 h after it was asked`,
    i18n: {
      text: { key: head.key, params: { ...head.params, what: titleWords({ ...head, key: '{what}', params: {} }) } },
      detail: [{ key: '{cred} · expires 24 h after it was asked', params: { cred } }],
      source: { key: 'Channels' },
    },
    card: { kind: 'api-call', head, chip: m.sensitive, tech, ...(cut.length ? { cut } : {}) },
    action: { type: 'channel-api-proposal', id: String(p.id), shown: p.digest || null },
  };
}

/** The resolved For-you row's fact (user-todos resolveAnswered) — the outcome, not "done". */
function resolvedFactOf(p) { const o = outcomeOf(p); return { apiOutcome: { key: o.key, params: o.params } }; }

/** THE RECEIPT the agent reads on its next turn (the outbox receipts' stash) — `api wait` is a convenience, not the only way.
 *  `inline` (lane inline-receipts-compose-api): the SAME words read by the CLI that waited on it (`api … --wait`), which
 *  prints the full answer beside them — so no pointer to `api wait`. */
// B-c507: the receipt reads a rejection's reason WHOLE up to this many characters (the store keeps up to 500,
// src/server/channel-api.js) — the page's reason box stops here and says so, so the agent reads every character typed.
// ONE number on both roads (主开发 r7611): the Outbox's receipt reads the same 400 (src/channel-policy.js REASON_READ_MAX)
const REASON_READ_MAX = 400;
// r11877 S4 (lane card-door-in-chat, B-574d family 2's second follow): THE RECEIPT MESSAGE carries the owed word as the waited outcome
// does (G2) — `owed`: this card's line in the account's API log is not on disk yet (src/server/channel-api.js lineOwedOf)
const RECEIPT_LOG_OWED = 'Its line in the API log is not on disk yet (the storage did not write it in time); it is kept and the store writer writes it.';
function receiptText(p, { inline = false, owed = false } = {}) {
  const text = receiptWords(p, { inline });
  return text && owed ? `${text} ${RECEIPT_LOG_OWED}` : text;
}
function receiptWords(p, { inline = false } = {}) {
  const f = fateOf(p), r = p.result || {};
  const what = isRclone(p) ? `API proposal ${p.id} (rclone ${p.path} on ${p.credLabel || p.cred})` : `API proposal ${p.id} (${p.method} ${p.host}${p.path} on ${p.credLabel || p.cred})`;
  const tail = `\`vibespace-channels api wait ${p.id}\` prints the full answer`;
  // r14146 R4: a command that STARTED says it ran, with its exit or why it was ended — never «NOT run», never an HTTP word
  if (f === 'ran' && isRclone(p)) return `${what}: the user approved it and it RAN — ${r.ended ? `it was ended (${r.ended}); what it did before that stands` : `exit ${r.exitCode == null ? '?' : r.exitCode}`}${r.bytes ? `, ${sizeText(r.bytes)} of output` : ''}.${inline ? '' : ` ${tail}.`}`;
  if (f === 'ran') return `${what}: the user approved it and it RAN — HTTP ${r.status || 0}, ${sizeText(r.bytes)}.${inline ? '' : ` ${tail}.`}`;
  if (f === 'rejected') return `${what}: REJECTED by ${p.decidedBy && p.decidedBy !== 'user' ? p.decidedBy : 'the user'}${p.reason ? ` — "${String(p.reason).slice(0, REASON_READ_MAX)}"` : ''}. Nothing ran.`;
  if (f === 'expired') return `${what}: EXPIRED — unanswered for 24 h. Nothing ran; ask again if it is still needed.`;
  if (f === 'withdrawn') return `${what}: WITHDRAWN — ${p.reason || 'access ended'}. Nothing ran.`;
  if (f === 'failed' && redirectOf(p)) return `${what}: approved, but the vendor redirected it — ${r.error}.${p.resubmittedAs ? ` The user resubmitted it there as proposal ${p.resubmittedAs}.` : ''}`;
  if (f === 'failed') return `${what}: approved but NOT run — ${(r && r.error) || p.reason || 'failed'}.`;
  return null;   // pending / running: nothing to tell yet
}

/** THE CHAT'S CARDS of a call row: its own proposals + every card resubmitted from them (重新提交, any depth) — the new
 *  card sits under the one the vendor redirected. */
function chainIds(ids, recs) {
  const out = new Set(ids || []);
  for (let grew = true; grew;) { grew = false; for (const r of recs || []) if (r && r.resubmitOf && out.has(r.resubmitOf) && !out.has(r.id)) { out.add(r.id); grew = true; } }
  return [...out];
}

/** THE SWEEP'S VERDICTS (PURE): which pending proposals end now, and how. `live(p)` → null | a reason the access ended. */
function sweepVerdicts(list, { now = Date.now(), live = () => null } = {}) {
  const out = [];
  for (const p of list || []) {
    if (!p || p.status !== 'pending') continue;
    const gone = live(p);
    if (gone) out.push({ id: p.id, by: SWEEP_BY.withdrawn, reason: String(gone) });
    else if (now - (Number(p.at) || 0) >= TTL_MS) out.push({ id: p.id, by: SWEEP_BY.expired, reason: 'unanswered for 24 h' });
  }
  return out;
}

module.exports = { TTL_MS, bodyWords, NOTE_MAX, REASON_READ_MAX, SENSITIVE_CHIP, RCLONE_CHIP, RCLONE_ENDED, FATES, SWEEP_BY, REDIRECT_WHY_WORDS, fateOf, sizeText, outcomeOf, statusOf, answerOf, outcomeMore, titleOf, titleWords, rowModel, rowWords, cardModel, underOf, placeSaid, techSaid, wholeOnLine, forYouOf, resolvedFactOf, receiptText, chainIds, sweepVerdicts };
