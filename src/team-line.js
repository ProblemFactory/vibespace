'use strict';
// WHAT A FOLDER'S OWN FILES GIVE THE PROGRAM THAT IS OPENED IN IT (row B-5418, 主开发 r16127 / r18278, lane bl-design). PURE: who reads the files is src/server/team-line-read.js.
//
// In which mode a member of a team runs is src/team-ceiling.js. This is what stands beside the mode: a program that keeps its rules in files takes them from the folder it is opened in too. Rules that are never
// asked about, extra folders, hooks, servers that are started, an agent file with a mode of its own. (Claude Code's manual, read 2026-12-27: a session with nobody at its terminal starts the servers of `.mcp.json` unasked, and takes
// a skill's `allowed-tools` in a folder nobody ever trusted.) Each program guards its own files alone, so somebody of ANOTHER program who works there may be able to write
// them, and whoever is opened there next would do more than the team lets it. So the person is asked for them once, and again when they change (src/server/team-asks.js). One of two:
//   read    what the folder's OWN files set, counted and named, and one mark of all of it (`is`; '' = nothing). What stands in the person's own file, or in a machine's managed one, is no other program's to write in that
//           folder and is not here. Never the text of a rule: a settings file may hold a secret, and a record and a card are no place for it
//   unread  a file that has a say was not read. Never «sets nothing»
const PR = require('./permission-rules.js');

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? v : []);
/** the settings that say how a conversation looks, or which model answers it. EVERY OTHER key counts, one that nobody here knows too */
const NO_RIGHT = Object.freeze(['$schema', 'alwaysThinkingEnabled', 'attribution', 'cleanupPeriodDays', 'companyAnnouncements', 'effortLevel', 'includeCoAuthoredBy', 'language', 'model', 'outputStyle', 'spinnerTipsEnabled', 'theme']);
/** …and what the head of an agent's, a skill's or a command's file says of itself, or takes away. By the program's own table of these heads */
const NO_RIGHT_HEAD = Object.freeze(['agent', 'argument-hint', 'arguments', 'autoCompactWindow', 'background', 'color', 'compatibility', 'context', 'description', 'disable-model-invocation', 'disallowed-tools', 'disallowedTools', 'effort', 'isolation', 'license',
  'maxTurns', 'metadata', 'model', 'name', 'omitClaudeMd', 'paths', 'shell', 'skills', 'tools', 'user-invocable', 'version', 'when_to_use']);
/** the layers of the settings that stand in the folder itself */
const OWN_LAYERS = Object.freeze(PR.CLAUDE_LAYERS.filter((l) => l.base === 'cwd').map((l) => l.id));

/** one value as text, its keys in order: the same setting written in another order is the same */
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join()}]` : isObj(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join()}}` : JSON.stringify(v === undefined ? null : v));

/** WHAT ONE SETTINGS FILE SETS → { facts: [text], rules, names }. A fence (a rule that denies, or asks) is a fact too: one that goes lets something through. Its MODE is none: each start of a member names its own */
function settingsFacts(settings) {
  const s = isObj(settings) ? settings : {}, perm = isObj(s.permissions) ? s.permissions : {}, facts = [], names = [], each = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
  const allow = each(perm.allow); for (const x of allow) facts.push(`allow ${canon(x)}`);
  for (const k of Object.keys(perm)) if (!['allow', 'defaultMode'].includes(k)) { const l = each(perm[k]); if (l.length) names.push(k); for (const x of l) facts.push(`${k} ${canon(x)}`); }
  if (s.permissions !== undefined && !isObj(s.permissions)) { names.push('permissions'); facts.push(`permissions ${canon(s.permissions)}`); }
  for (const k of Object.keys(s)) if (k !== 'permissions' && !NO_RIGHT.includes(k)) { names.push(k); facts.push(`${k} ${canon(s[k])}`); }
  return { facts, rules: allow.length, names };
}
/** …A FILE OF SERVERS (.mcp.json): every key of it */
const serverFacts = (json) => ({ facts: Object.keys(json).map((k) => `servers ${k} ${canon(json[k])}`), rules: 0, names: Object.keys(json) });
/** …AND THE HEAD OF AN AGENT'S, A SKILL'S OR A COMMAND'S FILE (between its two lines of dashes): each entry at its first column that is not one of NO_RIGHT_HEAD, with the lines under it. A head without its end goes to the end */
function headFacts(text) {
  const lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/); if (lines[0].trim() !== '---') return { facts: [], rules: 0, names: [] };
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---'), out = []; let at = null;
  for (const l of lines.slice(1, end < 0 ? undefined : end)) { const m = /^([A-Za-z_][\w-]*)\s*:/.exec(l); if (m) out.push(at = { key: m[1], text: l }); else if (/^\S/.test(l) && !/^[-#]/.test(l)) out.push(at = { key: '?', text: l }); else if (at) at.text += `\n${l}`; }
  const count = out.filter((e) => !NO_RIGHT_HEAD.includes(e.key)); return { facts: count.map((e) => `head ${e.text.trimEnd()}`), rules: 0, names: count.map((e) => e.key) };
}

/**
 * THE LINE of an agent in a folder, from what was read. `layers`: as src/server/permission-rules.js readClaudeLayers answers them. `files`: the others, [{ file, kind: 'servers', json } | { file, kind: 'head', text } | { file, error }]
 * `folder`: the REAL folder; `digest(text)`: the reader's hash.
 * → { agent, how: 'read', folder, rules, names, files, is } | { agent, how: 'unread', folder, file, why }
 */
function readLine(agent, { layers, files = [] }, { folder, digest }) {
  const not = (file, why) => ({ agent, how: 'unread', folder, file: file || null, why: String(why || 'not read').slice(0, 300) });
  const person = (list(layers).find((r) => r.layer === 'userSettings') || {}).file, own = list(layers).filter((r) => OWN_LAYERS.includes(r.layer) && r.file !== person);   // opened in the home folder itself, the person's own file stands in both places
  const torn = own.find((r) => r.error || r.unread) || list(files).find((f) => f.error); if (torn) return not(torn.file, torn.error || 'not read');
  const parts = [...own.filter((r) => r.present).map((r) => ({ file: r.file, json: r.settings, kind: 'settings' })), ...list(files)], odd = parts.find((p) => p.kind !== 'head' && !isObj(p.json)); if (odd) return not(odd.file, 'it is no settings file: JSON, but no object');
  const said = parts.map((p) => ({ file: p.file, ...(p.kind === 'head' ? headFacts(p.text) : p.kind === 'servers' ? serverFacts(p.json) : settingsFacts(p.json)) })).filter((p) => p.facts.length), facts = [...new Set(said.flatMap((p) => p.facts))].sort();
  return { agent, how: 'read', folder, rules: said.reduce((n, p) => n + p.rules, 0), names: [...new Set(said.flatMap((p) => p.names))].sort(), files: said.map((p) => p.file), is: facts.length ? digest(facts.join('\n')) : '' };
}

module.exports = { NO_RIGHT, NO_RIGHT_HEAD, settingsFacts, headFacts, readLine };
