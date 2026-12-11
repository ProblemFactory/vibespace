'use strict';
// THE CONNECTION DECLARATION (row B-2565 «Connections», unit U1 — lane bl-tests-chrome, 主开发 r6781 / r6784). PURE: imports only
// secret-shapes (PURE). A CONNECTION is a command-line tool that holds its OWN sign-in, DECLARED once by the person: the hub never
// reads, copies or seals that sign-in (it stays in the tool's own folder); it only reads what the tool SAYS of it, by the rule the
// person declared. THE LAW OF THIS FILE: NOTHING A TOOL SAYS OF ITSELF IS TYPED HERE — no verb, no field name of its answers, no
// period, no host, no word of any real tool: every such thing is a FIELD OF THE DECLARATION. A reading this file cannot make from
// the declaration is «unknown», never a guess (scripts/test-connection-model.mjs ① reads this file's own literals).
//   · validateDeclaration(input, { existing }) → { ok, row } | { ok: false, code, field, why } — the person's declaration: its
//     words, bounded; the runtime facts (the last reading, the waiters) are NEVER taken from a request (`runtime_fact`)
//   · readingKept(before, after) — may an edit keep the last reading? Only when what produces it did not change (the command,
//     a verb, the reading rule, the plain names handed to a run); a label (or the approval host / line) alone keeps it
//   · readStatus(decl, { exit, stdout }) → { signedIn: true | false | 'unknown', expiresAt, account, pendingLink, why }
//   · linkVerdict(url, decl) → { ok, url } | { ok: false, code, why } — https, no user part, and the host AND port EQUAL to the
//     declared approval host (a declared host without a port admits only the default port)
//   · REFUSALS (the runtime's, closed), DECLARE_REFUSALS, LINK_REFUSALS; useLine(…) — the shape of one use line
//   · approvalOf(line, decl) → { link, code, address, refusal } | null — U2: ONE line of the hub-started child's own output read by
//     the declared approval form; the link only through linkVerdict. SHELLS / LAUNCHERS / ENV_REFUSED(_PREFIXES): refused by name
//     in a declaration (主开发 r6825 (d): U2 is the first unit that hands a declaration to a child)
const { secretName } = require('./secret-shapes.js');

const KIND = 'cli-login';
/** The declaration's bounds — lengths and counts only (no period of any tool lives in this file). */
const LIMITS = Object.freeze({ label: 120, word: 200, argv: 32, after: 8, fields: 16, exits: 8, env: 16, host: 253, line: 120, waiters: 64, head: 200, connections: 32, answer: 65536, account: 200 });
/** The runtime's refusals — CLOSED; each names its cure where it is said. */
const REFUSALS = Object.freeze(['connections_off', 'no_such_connection', 'not_granted', 'approval_needed', 'tool_not_found', 'connection_hub_only']);
/** The declaration's refusals — CLOSED. */
const DECLARE_REFUSALS = Object.freeze(['bad_declaration', 'runtime_fact', 'too_many']);
/** The link verdict's refusals — CLOSED. */
const LINK_REFUSALS = Object.freeze(['not_a_link', 'not_https', 'user_part', 'trailing_dot', 'another_host', 'another_port', 'no_declared_host']);
/** U2 (主开发 r6825 (d)) — the first unit that hands a declaration to a child refuses, BY NAME: a SHELL as the declared command, or a
 *  program whose words start another program (its declared verbs would be the program, not the tool); and the LOADER's and the
 *  PATH's names as declared plain names (the hub gives a run its PATH from the person's login shell; a loader name changes what
 *  every program of the run loads). The person's own declaration: this guards against a mistake, it is not a wall. */
const SHELLS = Object.freeze(['sh', 'ash', 'bash', 'dash', 'ksh', 'mksh', 'zsh', 'csh', 'tcsh', 'fish', 'busybox']);
const LAUNCHERS = Object.freeze(['env', 'sudo', 'doas', 'su', 'nohup', 'setsid', 'nice', 'timeout', 'stdbuf', 'xargs', 'script', 'exec']);
const ENV_REFUSED = Object.freeze(['PATH', 'NODE_OPTIONS']);
const ENV_REFUSED_PREFIXES = Object.freeze(['LD_', 'DYLD_']);
/** r10799 (主开发): VibeSpace's OWN names — its two prefixes — are never a tool's: refused at the write, by name. A path, a socket or a
 *  config folder the tool needs (its config file's name, HOME) is what a connection is for: the declaration is the person's own and no
 *  wall (law 2 — a plain command of the same user reads those files anyway). */
const ENV_HUB_PREFIXES = Object.freeze(['VIBESPACE_', 'VS_']);
/** r10800 / r10802 — why a declared name's value was held back at a hand-out (closed; the row's runtime fact `heldBack`) */
const HELD_WHY = Object.freeze(['value_reads_as_secret']);
/** The declared fields (a declaration carries nothing else); the runtime facts beside them, never from a request. */
const DECLARED = Object.freeze(['kind', 'label', 'command', 'verbs', 'statusReading', 'approvalLine', 'approvalHost', 'env']);
const RUNTIME = Object.freeze(['lastReading', 'waiters', 'heldBack']);
const VERBS = Object.freeze(['status', 'signIn', 'renew', 'afterSignIn']);
const READING = Object.freeze(['signedIn', 'signedOut', 'expiresAt', 'account', 'pendingLink']);
/** How an expiry field states its instant: an ISO text, or a number of seconds or of milliseconds since the epoch. */
const INSTANT_UNITS = Object.freeze(['iso', 's', 'ms']);
const BY = Object.freeze(['agent', 'job']);
/** U4 (r10857 (8)): the door's other refusals a JUDGED ask can meet — each a record line's verdict by its code */
const RECORD_REFUSALS = Object.freeze(['store_unreadable', 'grants_unreadable', 'value_held_back', 'unavailable']);
const VERDICTS = Object.freeze(['used', 'requested', ...REFUSALS, ...RECORD_REFUSALS]);
/** What may produce a reading: an edit of any of these makes the last reading another command's (主开发 r6784 (4)). */
const READING_SOURCES = Object.freeze(['command', 'verbs', 'statusReading', 'env']);

/** THE ONE RULE FOR A DECLARED NAME (主开发 r10800 R2): the write, the status run, the sign-in run and the hand-out ask it — a name it
 *  accepts is carried by all four (a cloud tool's profile name is exactly what a person declares) → null, or why not (the write says it) */
function declaredName(n) {
  if (typeof n !== 'string' || !ENV_RE.test(n)) return 'a plain environment name (letters, digits and _)';
  if (secretName(n)) return `«${n}» names a secret: the hub hands a run no secret (a plain name only)`;
  const u = n.toUpperCase();
  if (ENV_REFUSED.includes(u) || ENV_REFUSED_PREFIXES.some((x) => u.startsWith(x))) return `«${n}» is the hub's to set: the run's PATH comes from your login shell, and a loader name changes what every program of the run loads`;
  if (ENV_HUB_PREFIXES.some((x) => u.startsWith(x))) return `«${n}» is one of VibeSpace's own names (${ENV_HUB_PREFIXES.join(' / ')}): never a tool's`;
  return null;
}
/** the declared names a run carries, each through declaredName, and their values as `env` (the hub's environment) holds them — a
 *  name `env` lacks is left out (r10800 R2: the status run, the sign-in run and the hand-out read THIS) → { values: { NAME: value } } */
function declaredValues(row, env) {
  const values = {};
  for (const n of (row && Array.isArray(row.env) ? row.env : [])) if (!declaredName(n) && env && Object.prototype.hasOwnProperty.call(env, n) && typeof env[n] === 'string') values[n] = env[n];
  return { values };
}

const CTRL = /[\u0000-\u001f\u007f]/;
const COMMAND_RE = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/;              // ONE plain program name: no path, no space (its path is the login shell's)
const FIELD_RE = /^[A-Za-z_][A-Za-z0-9_-]{0,63}(?:\.[A-Za-z_][A-Za-z0-9_-]{0,63}){0,3}$/;   // a JSON field name, dotted for a nested one
const ENV_RE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const LABEL_RE = /^\S(?:.*\S)?$/s;
const NAME_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;   // a host name, lower case, no trailing dot
const V4_RE = /^(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const V6_RE = /^\[[0-9a-f:.]{2,45}\]$/;
const ID_RE = /^cn-[0-9a-f]{12}$/;

const str = (v) => (typeof v === 'string' ? v : '');
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const bad = (field, why) => ({ ok: false, code: 'bad_declaration', field, why });
const words = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= max && !CTRL.test(s);

/** An argv list: words the person declared, each bounded, none with a control character. */
function argvOf(v, field) {
  if (!Array.isArray(v) || !v.length || v.length > LIMITS.argv) return { err: bad(field, `a list of 1 to ${LIMITS.argv} words`) };
  for (const w of v) if (!words(w, LIMITS.word)) return { err: bad(field, `each word is text of 1 to ${LIMITS.word} characters with no control character`) };
  return { argv: v.map(String) };
}
const fieldOf = (v, field, required = false) => {
  if (v === undefined || v === null) return required ? { err: bad(field, 'a field name is required') } : { name: null };
  if (typeof v !== 'string' || !FIELD_RE.test(v)) return { err: bad(field, 'a field name of the answer (letters, digits, _ and -, dotted for a nested one)') };
  return { name: v };
};

/** The declared host: a name (lower case, no trailing dot) or an address literal, with an optional port; 443 is the default
 *  and is dropped (the same server). → { hostPort } | { err } */
function hostOf(v, field = 'approvalHost') {
  const s = str(v).trim();
  const one = () => ({ err: bad(field, 'one host (a name or an address), with an optional port') });
  if (!s || s.length > LIMITS.host + 8 || /[\s/?#@\\]/.test(s)) return one();
  // the URL parser's own form of it (U1's round: an IPv6 literal compressed, a Unicode name in punycode, the default port dropped),
  // so the declared host and a link's host are compared in ONE spelling
  let u; try { u = new URL(`https://${s}`); } catch { return one(); }
  if (u.username || u.password || u.pathname !== '/' || u.search || u.hash) return one();
  const host = u.hostname, port = u.port ? Number(u.port) : null;
  if (!(NAME_RE.test(host) || V4_RE.test(host) || V6_RE.test(host))) return { err: bad(field, 'one host: a name of letters, digits, hyphens and dots (no trailing dot), or an address') };
  if (port !== null && !(port >= 1 && port <= 65535)) return { err: bad(field, 'a port is 1 to 65535') };
  return { hostPort: port === null ? host : `${host}:${port}` };
}

/** The person's declaration → a row of declared fields only. `existing` = the row an edit changes (its declared fields are
 *  the base; the input's fields replace them). The runtime facts are never taken from a request. */
function validateDeclaration(input, { existing = null } = {}) {
  if (!isObj(input)) return bad('', 'a declaration is an object of its declared fields');
  for (const k of Object.keys(input)) {
    if (RUNTIME.includes(k)) return { ok: false, code: 'runtime_fact', field: k, why: `«${k}» is what the hub reads and keeps, never what a request declares` };
    if (!DECLARED.includes(k)) return bad(k, `not a field of a declaration (${DECLARED.join(', ')})`);
  }
  const base = existing ? declaredOf(existing) : {};
  const d = { ...base, ...input };
  if (d.kind !== undefined && d.kind !== KIND) return bad('kind', `the one kind is «${KIND}»`);
  if (!words(d.label, LIMITS.label) || !LABEL_RE.test(d.label)) return bad('label', `a label of 1 to ${LIMITS.label} characters`);
  if (typeof d.command !== 'string' || !COMMAND_RE.test(d.command)) return bad('command', 'ONE plain program name (no path, no space): its place is found by the login shell');
  { const base = d.command.toLowerCase().replace(/[-.]?\d[\d.]*$/, '');
    if (SHELLS.includes(base)) return bad('command', `«${d.command}» is a shell: declare the tool itself (a shell runs whatever its words say)`);
    if (LAUNCHERS.includes(base)) return bad('command', `«${d.command}» starts the program its words name: declare the tool itself`); }
  if (!isObj(d.verbs)) return bad('verbs', `the verbs: ${VERBS.join(', ')}`);
  for (const k of Object.keys(d.verbs)) if (!VERBS.includes(k)) return bad(`verbs.${k}`, `not a verb of a declaration (${VERBS.join(', ')})`);
  const verbs = {};
  for (const k of ['status', 'signIn']) { const a = argvOf(d.verbs[k], `verbs.${k}`); if (a.err) return a.err; verbs[k] = a.argv; }
  if (d.verbs.renew !== undefined && d.verbs.renew !== null) { const a = argvOf(d.verbs.renew, 'verbs.renew'); if (a.err) return a.err; verbs.renew = a.argv; }
  const after = d.verbs.afterSignIn === undefined || d.verbs.afterSignIn === null ? [] : d.verbs.afterSignIn;
  if (!Array.isArray(after) || after.length > LIMITS.after) return bad('verbs.afterSignIn', `a list of at most ${LIMITS.after} commands`);
  verbs.afterSignIn = [];
  for (let i = 0; i < after.length; i++) { const a = argvOf(after[i], `verbs.afterSignIn.${i}`); if (a.err) return a.err; verbs.afterSignIn.push(a.argv); }
  const r = d.statusReading;
  if (!isObj(r)) return bad('statusReading', `the reading rule: ${READING.join(', ')}`);
  for (const k of Object.keys(r)) if (!READING.includes(k)) return bad(`statusReading.${k}`, `not a part of the reading rule (${READING.join(', ')})`);
  if (!isObj(r.signedIn) || !Array.isArray(r.signedIn.fields) || !r.signedIn.fields.length || r.signedIn.fields.length > LIMITS.fields) return bad('statusReading.signedIn', `the fields a zero exit must carry to read «signed in» (1 to ${LIMITS.fields})`);
  const signedIn = { fields: [] };
  for (const f of r.signedIn.fields) { const x = fieldOf(f, 'statusReading.signedIn.fields', true); if (x.err) return x.err; signedIn.fields.push(x.name); }
  let signedOut = null;
  if (r.signedOut !== undefined && r.signedOut !== null) {
    if (!isObj(r.signedOut) || !Array.isArray(r.signedOut.exits) || !r.signedOut.exits.length || r.signedOut.exits.length > LIMITS.exits) return bad('statusReading.signedOut', `the exit codes that read «signed out» (1 to ${LIMITS.exits})`);
    for (const c of r.signedOut.exits) if (!Number.isInteger(c) || c < 1 || c > 255) return bad('statusReading.signedOut.exits', 'an exit code that reads «signed out» is 1 to 255 (a zero exit is «signed in» or «unknown»)');
    signedOut = { exits: [...new Set(r.signedOut.exits)] };
  }
  let expiresAt = null;
  if (r.expiresAt !== undefined && r.expiresAt !== null) {
    if (!isObj(r.expiresAt)) return bad('statusReading.expiresAt', `{ field, unit } — the unit one of ${INSTANT_UNITS.join(', ')}`);
    const x = fieldOf(r.expiresAt.field, 'statusReading.expiresAt.field', true); if (x.err) return x.err;
    if (!INSTANT_UNITS.includes(r.expiresAt.unit)) return bad('statusReading.expiresAt.unit', `one of ${INSTANT_UNITS.join(', ')}`);
    expiresAt = { field: x.name, unit: r.expiresAt.unit };
  }
  const account = fieldOf(r.account, 'statusReading.account'); if (account.err) return account.err;
  const pendingLink = fieldOf(r.pendingLink, 'statusReading.pendingLink'); if (pendingLink.err) return pendingLink.err;
  // the ONE line a tool prints when an approval is needed: its fixed form (the words before the address, the word before the
  // code), DECLARED and validated here; its reader is approvalOf below (U2)
  let approvalLine = null;
  if (d.approvalLine !== undefined && d.approvalLine !== null) {
    const a = d.approvalLine;
    if (!isObj(a) || Object.keys(a).some((k) => !['before', 'codeWord'].includes(k))) return bad('approvalLine', '{ before, codeWord }: the words before the address and the word before the code');
    if (!words(a.before, LIMITS.line)) return bad('approvalLine.before', `the words before the address, 1 to ${LIMITS.line} characters`);
    if (!words(a.codeWord, LIMITS.line) || /\s/.test(a.codeWord)) return bad('approvalLine.codeWord', 'ONE word: the word before the code');
    approvalLine = { before: a.before, codeWord: a.codeWord };
  }
  const host = hostOf(d.approvalHost); if (host.err) return host.err;
  const env = d.env === undefined || d.env === null ? [] : d.env;
  if (!Array.isArray(env) || env.length > LIMITS.env) return bad('env', `a list of at most ${LIMITS.env} plain names`);
  for (const n of env) { const why = declaredName(n); if (why) return bad('env', why); }   // THE ONE RULE (r10800 R2)
  const row = {
    kind: KIND, label: d.label, command: d.command, verbs,
    statusReading: { signedIn, signedOut, expiresAt, account: account.name, pendingLink: pendingLink.name },
    approvalLine, approvalHost: host.hostPort, env: [...new Set(env)],
  };
  return { ok: true, row };
}
/** The declared fields of a row (no id, no runtime fact). */
function declaredOf(row) { const o = {}; for (const k of DECLARED) if (row && row[k] !== undefined) o[k] = row[k]; return o; }
/** May an edit keep the last reading? Only when nothing that produces a reading changed. */
function readingKept(before, after) { return READING_SOURCES.every((k) => JSON.stringify(before && before[k]) === JSON.stringify(after && after[k])); }

const at = (obj, dotted) => { let v = obj; for (const p of String(dotted).split('.')) { if (!isObj(v) || !Object.prototype.hasOwnProperty.call(v, p)) return undefined; v = v[p]; } return v; };   // own fields only (U1's round: an inherited name is never «present»)
const present = (v) => v !== undefined && v !== null && v !== '';
function instantOf(v, unit) {
  if (unit === 'iso') { if (typeof v !== 'string') return null; const t = Date.parse(v); return Number.isFinite(t) ? t : null; }
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+(?:\.\d+)?$/.test(v) ? Number(v) : NaN;
  if (!Number.isFinite(n) || n <= 0) return null;
  return unit === 's' ? Math.round(n * 1000) : unit === 'ms' ? Math.round(n) : null;
}
/** ONE status answer read by the DECLARED rule: «signed in» = a zero exit AND every declared field present in the JSON
 *  answer; «signed out» = an exit the declaration names; anything else «unknown». The expiry, the account and a pending link
 *  only from their declared fields — none declared, or absent, or not an instant ⇒ null (never a guess, never a period). */
function readStatus(decl, { exit, stdout } = {}) {
  const r = (decl && decl.statusReading) || {};
  const out = (signedIn, why, j = null) => {
    const exp = signedIn === true && j && r.expiresAt ? instantOf(at(j, r.expiresAt.field), r.expiresAt.unit) : null;
    const acc = j && r.account ? at(j, r.account) : undefined;
    const link = j && r.pendingLink ? at(j, r.pendingLink) : undefined;
    return { signedIn, expiresAt: exp, account: typeof acc === 'string' && acc ? acc.slice(0, LIMITS.account) : null, pendingLink: typeof link === 'string' && link ? link.slice(0, LIMITS.word * 4) : null, why };
  };
  if (!Number.isInteger(exit)) return out('unknown', 'the tool gave no exit code');
  let j = null;
  const text = str(stdout).slice(0, LIMITS.answer).trim();
  if (text) { try { const v = JSON.parse(text); j = isObj(v) ? v : null; } catch { j = null; } }
  if (exit === 0) {
    if (!j) return out('unknown', 'a zero exit with no answer the reading rule can read');
    const missing = ((r.signedIn && r.signedIn.fields) || []).filter((f) => !present(at(j, f)));
    if (!missing.length && r.signedIn && r.signedIn.fields && r.signedIn.fields.length) return out(true, 'a zero exit and every declared field present', j);
    return out('unknown', `a zero exit without the declared field${missing.length === 1 ? '' : 's'} ${missing.join(', ')}`, j);
  }
  if (r.signedOut && Array.isArray(r.signedOut.exits) && r.signedOut.exits.includes(exit)) return out(false, `exit ${exit}, declared as signed out`, j);
  return out('unknown', `exit ${exit}, not one the declaration names`);
}

/** May this link open as the approval page? https, no user part, and its host AND port equal the declared host's (a declared
 *  host without a port admits the default port only; a name differing in letter case is the same name). */
function linkVerdict(url, decl) {
  const declared = hostOf(decl && decl.approvalHost);
  if (declared.err) return { ok: false, code: 'no_declared_host', why: 'the connection declares no approval host: no link opens' };
  let u;
  try { u = new URL(str(url).trim()); } catch { return { ok: false, code: 'not_a_link', why: 'not a whole link' }; }
  if (u.protocol !== 'https:') return { ok: false, code: 'not_https', why: 'only an https link opens' };
  if (u.username || u.password) return { ok: false, code: 'user_part', why: 'a link carrying a user part never opens' };
  const host = u.hostname.toLowerCase(), port = u.port;
  if (host.endsWith('.')) return { ok: false, code: 'trailing_dot', why: 'a host written with a trailing dot is refused by its own name' };
  const want = declared.hostPort, wantHost = want.replace(/:\d+$/, ''), wantPort = /:(\d+)$/.exec(want);
  if (host !== wantHost) return { ok: false, code: 'another_host', why: 'the link is on another host than the declared one' };
  if ((wantPort ? wantPort[1] : '') !== port) return { ok: false, code: 'another_port', why: 'the link is on another port than the declared one: another server' };
  return { ok: true, url: u.href };
}

/** U2 — THE APPROVAL LINE's READER: ONE line of the hub-started child's OWN output read by the DECLARED form (the words before the
 *  address, then the address, the declared code word, the code) — nothing in it is typed here, and a line of any other process is
 *  never handed to it. → { link, code, address, refusal } | null. `link` is the address only when it passes linkVerdict (else
 *  null, `refusal` its code: the line is shown as the tool said it, never as a button); the code is text, never a link. */
function approvalOf(line, decl) {
  const form = decl && decl.approvalLine;
  if (!form || !form.before || !form.codeWord) return null;
  const text = str(line).slice(0, LIMITS.word * 4).replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (!text.startsWith(form.before)) return null;
  const rest = text.slice(form.before.length).trim().split(/\s+/);
  if (rest.length !== 3 || rest[1] !== form.codeWord || !rest[0] || !rest[2] || rest[2].length > LIMITS.word) return null;
  const v = linkVerdict(rest[0], decl);
  return { link: v.ok ? v.url : null, code: rest[2], address: rest[0].slice(0, LIMITS.word * 2), refusal: v.ok ? null : v.code };
}

/** ONE line of the record of use (U4, 主开发 r10857 (8)): when, which connection, which conversation (its id) or job (its id), the
 *  verdict by its code (VERDICTS). NO word of the command (U3's law: none reaches the hub) and no name (the hub's own names are read
 *  live where the record is drawn). → the line, or null (a field out of its shape) */
function useLine({ at: t, connection, conversation = null, job = null, verdict } = {}) {
  if (!Number.isFinite(t) || !ID_RE.test(str(connection)) || !VERDICTS.includes(verdict)) return null;
  const c = conversation == null ? '' : str(conversation).slice(0, LIMITS.word), j = job == null ? '' : str(job).slice(0, LIMITS.word);
  if (!c && !j) return null;
  return { at: t, connection, conversation: c || null, job: j || null, verdict };
}

/** The list's row for the person's own page: the declaration, its last reading, how many conversations wait, and the declared names
 *  a hand-out held back (r10802: which name and why — NEVER the value; served with the row, drawn by U4's page) */
function publicRow(row) {
  if (!row) return null;
  return { id: row.id, ...declaredOf(row), lastReading: row.lastReading || null, waiting: Array.isArray(row.waiters) ? row.waiters.length : 0,
    waiterIds: Array.isArray(row.waiters) ? [...row.waiters] : [], lastWake: wakeOf(row.lastWake),   // U5: the ids the button counts (the owner's page only), the last wake
    heldBack: Array.isArray(row.heldBack) ? row.heldBack.map((h) => ({ name: h.name, why: h.why, at: h.at })) : [] };
}
/** U5 (r11266 (d)): the last wake's result as the row keeps it — counts and when, nothing else (a shape not read whole is none) */
function wakeOf(w) {
  if (!w || typeof w !== 'object' || !Number.isFinite(w.at)) return null;
  const n = (x) => (Number.isInteger(x) && x >= 0 ? Math.min(x, LIMITS.waiters) : 0);
  return { at: w.at, gated: w.gated === true, woken: n(w.woken), nextTurn: n(w.nextTurn), stays: n(w.stays), later: n(w.later), dropped: n(w.dropped), unwritten: n(w.unwritten) };   // r11274 (g): `unwritten` — stayed because the leaving could not be written
}
/** A fresh id from 6 random bytes the caller drew (PURE: the store hands the randomness). */
function idOf(bytes) { const h = Array.from(bytes || [], (b) => (b & 255).toString(16).padStart(2, '0')).join(''); return /^[0-9a-f]{12}$/.test(h) ? `cn-${h}` : null; }

module.exports = {
  KIND, LIMITS, REFUSALS, DECLARE_REFUSALS, LINK_REFUSALS, DECLARED, RUNTIME, VERBS, READING, INSTANT_UNITS, BY, VERDICTS, READING_SOURCES, ID_RE,
  SHELLS, LAUNCHERS, ENV_REFUSED, ENV_REFUSED_PREFIXES, ENV_HUB_PREFIXES, HELD_WHY, RECORD_REFUSALS, declaredName, declaredValues,
  validateDeclaration, declaredOf, readingKept, readStatus, linkVerdict, approvalOf, useLine, publicRow, idOf, hostOf, wakeOf,
};
