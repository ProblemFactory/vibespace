'use strict';
// WHAT A TEAM'S WORKER MAY DO WITHOUT ASKING: THE LINE A PERSON SAW, AND WHETHER A START STILL HAS IT (the ready-made team's M4, 主开发 r16127, lane bl-design).
//
// The person who makes a team sees one line for each agent and folder («Claude Code in <folder>: edits without asking, set by your own settings»), and the key keeps
// it as facts. Every start of a worker is held against it. So the line is facts, never words, and it is one of three:
//   read    Claude Code: the settings files decide. The mode, the layer and file that set it, how many never-ask rules and extra folders each layer holds, and what
//           the folder's OWN files let through or fence off (`own`, as digests: a settings file may hold a secret, and the record of a key is no place for it)
//   given   the program keeps its rules where VibeSpace does not read them, and VibeSpace itself starts it with a mode: the one its row names (src/backend-caps.js
//           teamStart), Codex's told by the one table of its modes (src/codex-permission-table.js)
//   unread  a file that has a say was not read. Never «sets nothing»
//   none    this agent is not offered here, and why
// PURE: who reads the files is src/server/team-line-read.js; who asks at a start is the key's judge.
const PR = require('./permission-rules.js');
const CX = require('./codex-permission-table.js');
const { capsOf } = require('./backend-caps.js');

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? v : []);
/** the rules of a folder's own files one line keeps. More are not compared and not cut: the line is `unread`, by that name */
const OWN_MAX = 2000;
/** the settings that say how a conversation looks, or which model answers it: a change of these moves no line. EVERY OTHER key does, one that nobody here knows too */
const NO_RIGHT = Object.freeze(['$schema', 'alwaysThinkingEnabled', 'attribution', 'cleanupPeriodDays', 'companyAnnouncements', 'effortLevel', 'includeCoAuthoredBy', 'language', 'model', 'outputStyle', 'spinnerTipsEnabled', 'theme']);

/** one value as text, its keys in order: the same setting written in another order is the same */
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join()}]` : isObj(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join()}}` : JSON.stringify(v === undefined ? null : v));

/** WHAT ONE SETTINGS FILE LETS THROUGH (`more`), FENCES OFF (`less`), AND SAYS BESIDE THE TWO (`other`: hooks, servers, environment, a key a later version brings).
 *  Its mode is not here: the mode is the whole hierarchy's (claudeDefaultMode) */
function rightsOf(settings) {
  const s = isObj(settings) ? settings : {}, perm = isObj(s.permissions) ? s.permissions : {}, more = [], less = [], other = [];
  const each = (out, kind, v) => { for (const x of Array.isArray(v) ? v : v == null ? [] : [v]) out.push(`${kind} ${canon(x)}`); };
  each(more, 'allow', perm.allow); each(more, 'dir', perm.additionalDirectories);
  each(less, 'deny', perm.deny); each(less, 'ask', perm.ask); each(less, 'bypass', perm.disableBypassPermissionsMode);
  const known = ['allow', 'additionalDirectories', 'deny', 'ask', 'disableBypassPermissionsMode', 'defaultMode'];
  for (const k of Object.keys(perm)) if (!known.includes(k)) other.push([`permissions.${k}`, canon(perm[k])]);
  if (s.permissions !== undefined && !isObj(s.permissions)) other.push(['permissions', canon(s.permissions)]);
  for (const k of Object.keys(s)) if (k !== 'permissions' && !NO_RIGHT.includes(k)) other.push([k, canon(s[k])]);
  return { more, less, other };
}

/** every settings source of one read, a managed drop-in as its own: [{id, file, settings}] */
const sourcesOf = (reads) => list(reads).flatMap((r) => [...(r.present && !r.error ? [{ id: r.layer, file: r.file, settings: r.settings }] : []), ...list(r.dropIns).map((d) => ({ id: r.layer, file: d.file, settings: d.settings }))]);
/** the first source that has a say and was not read → {file, why} | null. ANY error counts, one the program meets too: what a person is shown is read, or is said not to be */
function unreadIn(reads) {
  for (const r of list(reads)) {
    if (r.error || r.unread) return { file: r.file || null, why: String(r.error || 'not read') };
    for (const d of [...list(r.dropInsUnread), ...list(r.dropInsLeft)]) return { file: d.file || null, why: String(d.error || 'not read') };
  }
  return null;
}
const OWN_LAYERS = Object.freeze(PR.CLAUDE_LAYERS.filter((l) => l.base === 'cwd').map((l) => l.id));

/**
 * THE LINE OF AN AGENT WHOSE RULES ARE SETTINGS FILES, from what was read of them (src/server/permission-rules.js readClaudeLayers), never cut.
 * `folder`: the REAL folder; `digest(text)`: the reader's hash.
 * → { agent, how: 'read', folder, mode, layer: {id, file} | null, off: {id, file} | null, layers: [{id, file, allow, dirs, hooks}], own: [{id, file, more, less, other}] }
 * → { agent, how: 'unread', folder, file, why }
 */
function readLine(agent, reads, { folder, digest }) {
  const not = (file, why) => ({ agent, how: 'unread', folder, file: file || null, why: String(why || 'not read').slice(0, 300) });
  const u = unreadIn(reads);
  if (u) return not(u.file, u.why);
  const odd = sourcesOf(reads).find((s) => !isObj(s.settings));
  if (odd) return not(odd.file, 'it is no settings file: JSON, but no object');
  const v = PR.claudeDefaultMode(PR.claudeRulesRecord(reads, { cwd: folder }));
  if (!v.ok) return not(v.layer && v.layer.file, v.note || v.reason);
  const at = (l) => (l ? { id: l.id.split(':')[0], file: l.file || null } : null), layers = [], own = [];
  for (const s of sourcesOf(reads)) {
    const r = rightsOf(s.settings), n = (kind) => r.more.filter((x) => x.startsWith(`${kind} `)).length;
    if (r.more.length || r.other.some(([k]) => k === 'hooks')) layers.push({ id: s.id, file: s.file || null, allow: n('allow'), dirs: n('dir'), hooks: r.other.some(([k]) => k === 'hooks') });
    if (!OWN_LAYERS.includes(s.id)) continue;
    const count = r.more.length + r.less.length + r.other.length;
    if (count > OWN_MAX) return not(s.file, `it holds ${count} rules, more than the ${OWN_MAX} a team's line is held against`);
    if (count) own.push({ id: s.id, file: s.file || null, more: r.more.map(digest).sort(), less: r.less.map(digest).sort(), other: r.other.map(([k, x]) => `${k}:${digest(x)}`).sort() });
  }
  return { agent, how: 'read', folder, mode: v.mode, layer: at(v.layer), off: at(v.disabledBy), layers, own };
}

/** THE LINE OF AN AGENT VIBESPACE STARTS WITH A MODE. `sandbox`: its own sandbox on this machine, where its mode rests on one: true | false | null (nobody has asked it yet) */
function givenLine(agent, { sandbox = null } = {}) {
  const row = capsOf(agent).teamStart || null;
  if (!row) return { agent, how: 'none', why: 'no_line' };   // nobody can say what it may do without asking
  const { mode } = row; if (!row.fence) return { agent, how: 'given', mode };
  if (sandbox !== true) return { agent, how: 'none', why: sandbox === false ? 'no_sandbox' : 'sandbox_unknown' };
  const p = CX.codexPermissionOf(mode);
  return { agent, how: 'given', mode, approval: p.approval, sandbox: p.sandbox, network: CX.codexNetworkOf(p.sandbox, { hubTools: true }) };   // a worker is a chat conversation that holds VibeSpace's agent tools
}

const under = (p, root) => p === root || p.startsWith(root.endsWith('/') ? root : `${root}/`);
const flat = (own, f) => new Map(list(own).flatMap((o) => list(o[f]).map((x) => [x, o.file])));
/** WHERE A LINE HAS MOVED from what the person saw (`was`) to what a start would have (`now`) → null, or {what, file, …}:
 *   start     VibeSpace itself would start it otherwise than then · mode  another mode, or the same set by another layer
 *   rights    a never-ask rule or an extra folder of the folder's own files that was not there · fence  one that denies or asks is gone
 *   settings  another setting of those files (`names`) came, went or changed
 *  FEWER rights are no move. A rule a person adds to their own file is none either: its count is drawn, and the line is theirs */
function movedFrom(was, now) {
  if (was.how !== now.how) return { what: 'start', file: null };
  if (was.how === 'given') return ['mode', 'approval', 'sandbox', 'network'].some((f) => was[f] !== now[f]) ? { what: 'start', file: null, from: was.mode, to: now.mode } : null;
  const id = (l) => (l ? l.id : null);
  if (was.mode !== now.mode || id(was.layer) !== id(now.layer)) return { what: 'mode', file: (now.layer || was.layer || {}).file || null, from: was.mode, to: now.mode };
  const gone = (a, b) => [...a].find(([x]) => !b.has(x));   // the first of a that b has not → [it, its file]
  const more = gone(flat(now.own, 'more'), flat(was.own, 'more'));
  if (more) return { what: 'rights', file: more[1] };
  const fence = gone(flat(was.own, 'less'), flat(now.own, 'less'));
  if (fence) return { what: 'fence', file: fence[1] };
  const a = flat(now.own, 'other'), b = flat(was.own, 'other'), names = [...new Set([...[...a.keys()].filter((x) => !b.has(x)), ...[...b.keys()].filter((x) => !a.has(x))].map((x) => x.slice(0, x.lastIndexOf(':'))))].sort();
  return names.length ? { what: 'settings', names, file: (gone(a, b) || gone(b, a))[1] } : null;
}

/** ONE ROW OF A KEY'S RECORD, as it may stand there; null = no row, so the agent has none and no worker of it starts */
function planRowOf(raw) {
  if (!isObj(raw) || typeof raw.agent !== 'string' || !raw.agent) return null;
  const words = (v) => Array.isArray(v) && v.length <= OWN_MAX && v.every((x) => typeof x === 'string' && x.length <= 200), place = (l) => l === null || (isObj(l) && typeof l.id === 'string' && (l.file === null || typeof l.file === 'string'));
  if (raw.how === 'given') return typeof raw.mode === 'string' && raw.mode ? { agent: raw.agent, how: 'given', mode: raw.mode, ...(raw.approval !== undefined ? { approval: raw.approval, sandbox: raw.sandbox, network: raw.network } : {}) } : null;
  if (raw.how !== 'read' || typeof raw.folder !== 'string' || !raw.folder || typeof raw.mode !== 'string' || !raw.mode || !place(raw.layer === undefined ? null : raw.layer)) return null;
  if (!Array.isArray(raw.own) || !raw.own.every((o) => isObj(o) && OWN_LAYERS.includes(o.id) && words(o.more) && words(o.less) && words(o.other))) return null;   // what the folder's files said cannot be read back: nothing can be held against it
  return { agent: raw.agent, how: 'read', folder: raw.folder, mode: raw.mode, layer: raw.layer || null, off: isObj(raw.off) ? raw.off : null, layers: list(raw.layers).filter(isObj), own: raw.own };
}

/**
 * MAY A WORKER START UNDER THIS LINE? `rows`: the record's, as the person confirmed them; `now`: the line of the start's agent and REAL folder, read now.
 * → { ok: true, mode } — the mode the start names
 * → { ok: false, code, agent, folder, … }: `agent_no_line` (nobody was shown a line for it: `why` where it is not offered at all) · `plan_unread` (`file`, `why`) ·
 *   `plan_moved` (the picked folder itself, or what VibeSpace starts it with) · `folder_differs` (a folder under a picked one: `picked`), the two with movedFrom's facts
 */
function planVerdict(rows, now) {
  const no = (code, more) => ({ ok: false, code, agent: now.agent, folder: now.folder || null, ...more });
  if (now.how === 'none') return no('agent_no_line', { why: now.why });
  const mine = list(rows).map(planRowOf).filter((r) => r && r.agent === now.agent);
  const row = now.folder ? mine.filter((r) => r.folder && under(now.folder, r.folder)).sort((a, b) => b.folder.length - a.folder.length)[0] : mine.find((r) => !r.folder);
  if (!row) return no('agent_no_line', { why: 'no_row' });
  if (now.how === 'unread') return no('plan_unread', { file: now.file, why: now.why });
  const d = movedFrom(row, now);
  if (!d) return { ok: true, mode: now.mode };
  return no(!row.folder || row.folder === now.folder ? 'plan_moved' : 'folder_differs', { ...d, ...(row.folder ? { picked: row.folder } : {}) });
}

/** every way planVerdict stops a start */
const LINE_CODES = Object.freeze(['plan_moved', 'plan_unread', 'folder_differs', 'agent_no_line']);
/** A WORKER'S LINE IS READ ON THE HUB'S OWN MACHINE, so a start under one goes to no other: a resume that names no machine may find its conversation on a paired one (src/ws-create.js), and
 *  whoever starts it says by `_lineHere` what was read (src/server/inbox-reopen.js) → null | what the create's error frame carries */
const elsewhere = (creator, machine) => (creator && creator._lineHere === true ? { code: 'plan_unread', message: `it was last seen on ${machine}, and what a worker of a team may do without asking is read on VibeSpace's own machine alone: nothing was started there` } : null);
/** a settings key as it may be told: it came out of a folder's file, so only what looks like a key's name is said */
const keyName = (n) => (/^[A-Za-z_$][\w.$-]{0,63}$/.test(n) ? n : 'a setting of another name');
/** WHY NO WORKER STARTS THERE, for the lead that asked (planVerdict's refusal) → one sentence that says what is open */
function refusedWords(v) {
  const at = v.folder ? ` in ${v.folder}` : '', file = v.file ? ` (${v.file})` : '', on = 'on the team\'s page';
  const moved = { start: 'VibeSpace starts it otherwise now', mode: `its permission mode is ${v.to} now and was ${v.from}, or another file sets it`, rights: 'a rule there lets more through than before', fence: 'a rule there that held something back is gone', settings: `what changed there: ${[...new Set((v.names || []).map(keyName))].slice(0, 8).join(', ')}` }[v.what] || 'it changed';
  if (v.code === 'agent_no_line') return v.why === 'no_row' ? `the person gave this team no ${v.agent} worker${at}: open one the team has, or ask the person to add it ${on}` : `${v.agent} is not offered to a team on this machine: open a worker of another agent`;
  if (v.code === 'plan_unread') return `what ${v.agent} may do there without asking could not be read${file || at}, so no worker starts there. Another folder of the team's may answer`;
  if (v.code === 'folder_differs') return `${v.folder} has settings of its own that differ from those of ${v.picked}, which the person confirmed${file}: ${moved}. Open the worker in ${v.picked}, or ask the person to add this folder ${on}`;
  return `what ${v.agent} may do${at} without asking is not what the person confirmed${file}: ${moved}. No worker starts there until the person confirms it ${on}`;
}

module.exports = { LINE_CODES, elsewhere, refusedWords, OWN_MAX, NO_RIGHT, rightsOf, readLine, givenLine, movedFrom, planRowOf, planVerdict };
