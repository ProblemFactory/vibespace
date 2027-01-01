'use strict';
// WHAT OF A TASK GROUP'S RECORD IS A DECISION, AND WHAT CHANGED BETWEEN TWO SAVES (the book of decisions, src/trail.js) — PURE. The store hands its records and the copy of its last save (src/task-groups.js _save, its one place),
// so none of its many callers can forget the line: who is on the list, who was taken out, which groups stand above it, which folders bring conversations in, its title, and whether it is put away.
//   · THE COPY IS SHALLOW, for a record is changed in place: its lists, and what is compared at each save is those lists as they stand. Only a group in which something moved is taken apart (`partOf`).
//   · A CHANGED ID IS NO DIFFERENCE: the copy goes along with it (`renames`), for the book has it as one line of its own.
//   · A GROUP THAT IS DELETED says that alone: whoever was in it, and what was above it, ended with it (src/trail.js standsBy, newest). The groups under it lose that parent, and that `fell`.
//   · A TEAM'S OWN RECORD (`led`) says its keys in a file of its own (src/trail-team.js) and is laid in here. WHAT A CHANGE OF IT IS ABOUT is said by the one writer of that record (`meant`); all else of it that moves in a save went along with something else, and that `fell`:
//     whoever left took its rights with it, and what hung on a right that is gone is gone.
const { K, partsOf, idsIn, withId, TEAM_HEADS } = require('./trail.js');
const TR = require('./team-record.js');
const TEAM = require('./trail-team.js'), { convOf } = TEAM;
const { leftMarks } = require('./task-membership.js');
const { redactSecrets } = require('./secret-shapes.js');

/** EVERY FIELD OF A GROUP'S RECORD: the head of the keys that say it, or why no line does. A field that src/task-groups.js sets and that is not here is red (test-architecture §116) */
const FIELDS = Object.freeze({
  title: 'group', archived: 'group', sessions: 'in', left: 'out', parents: 'parent', ctx: 'folder',
  led: 'lead',   // (…and each other field of a team's record: src/trail-team.js FIELDS)
  id: 'NONE it stands in every key', createdAt: 'NONE the line has its time', archivedAt: 'NONE the line that puts it away has its time', away: 'NONE from when to when it was put away: those lines say it', updatedAt: 'NONE the line has its time', contentUpdatedAt: 'NONE when its agents are told again', ctxUpdatedAt: 'NONE when its agents are told again',
  objective: 'NONE words for its agents, no right', kind: 'NONE a word of older versions', attention: 'NONE a mark that somebody should look', backlog: 'NONE its items name who added and who finished them', progress: 'NONE each line names who wrote it', archiveClearedAt: 'NONE when older lines of its log were cleared',
  plan: 'NONE a list of older versions, shown nowhere', color: 'NONE how it is drawn', pattern: 'NONE how it is drawn', colorSeq: 'NONE how it is drawn', muted: 'NONE whether a page blinks', injectContext: 'NONE whether its agents are told of it by themselves: no right',
  jobNotify: 'NONE whether the end of a job is told', browserProfileId: 'NONE where a new conversation\'s browser starts; who may use that profile is a grant', browserCap: 'NONE how many browsers one conversation may have open: a bound of this computer',
  status: 'NONE a field of older versions, taken away as it is read', folders: 'NONE the rows of older versions, held aside', contextDir: 'NONE the rows of older versions, held aside',
});

const list = (l) => (Array.isArray(l) ? l : []), bare = (x) => String(x).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 1100);
/** the folder rows of a record that bring conversations in, as they were written (`<machine>::/path`, `~/…`, a relative one) */
const gathers = (r) => !!r && !r.ref && typeof r.path === 'string' && r.path !== '' && Array.isArray(r.tags) && r.tags.includes('discover'), foldersOf = (t) => (Array.isArray(t.folderRows) ? t.folderRows : list(t.ctx).filter(gathers).map((r) => r.path));
/** WHAT ONE GROUP'S RECORD DECIDES → { key: value } */
function partOf(t) {
  const out = { [K.group(t.id)]: { title: redactSecrets(bare(t.title || '')).text.slice(0, 120), archived: !!t.archived } };
  for (const k of list(t.sessions)) out[K.in(t.id, convOf(k))] = true;
  for (const m of leftMarks(t.left)) out[K.out(t.id, convOf(m.k))] = m.by;
  for (const p of list(t.parents)) if (typeof p === 'string' && p !== t.id) out[K.parent(t.id, bare(p))] = true;
  for (const f of foldersOf(t)) out[K.folder(t.id, bare(f))] = { recursive: true };
  if (TR.isTeam(t)) Object.assign(out, TEAM.trailPart(t.led, t.id));
  return out;
}
/** …of it, the keys that name this conversation: what goes along where its window goes on as another one */
const keysWith = (t, cid) => Object.keys(partOf(t)).filter((k) => idsIn(k).includes(cid));
/** …the copy of a record, and whether it stands as that has it */
const copyOf = (t) => ({ id: t.id, title: t.title, archived: !!t.archived, sessions: list(t.sessions).slice(), left: list(t.left).slice(), parents: list(t.parents).slice(), folderRows: foldersOf(t), led: t.led });
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
const sameFolders = (t, c) => { let i = 0; for (const r of list(t.ctx)) if (gathers(r) && r.path !== c.folderRows[i++]) return false; return i === c.folderRows.length; };
const stands = (t, c) => t.title === c.title && !!t.archived === c.archived && same(list(t.sessions), c.sessions) && same(list(t.left), c.left) && same(list(t.parents), c.parents) && t.led === c.led && sameFolders(t, c);
const copies = (tasks) => new Map(Object.entries(tasks || {}).filter(([, t]) => t && typeof t === 'object' && t.id).map(([id, t]) => [id, copyOf(t)]));

/** WHAT CHANGED SINCE THE LAST SAVE → [{ k, from, to, fell? }], in the order of the groups, and the copies (`was`, written) are those of now. `renames`: [[id, id]] of the conversations that have another one since · `fell`: Set of the keys that went for
 *  another reason than this act (a mark that a bound pushed out) · `meant`: Set of the keys of a team that this act is about (src/trail-team.js meantBy), 'all': it is about all of it (a file, a backup), null: it is about none of them · `along`: it is VibeSpace's own rule that carries all of it over, by its name */
function changed(was, tasks, { renames = [], fell = null, meant = null, along = false } = {}) {
  const sets = [], eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), here = (id) => !!id && Object.prototype.hasOwnProperty.call(tasks, id) && !!tasks[id];
  const said = (k, from, to, known = true) => { const p = partsOf(k); sets.push({ k, from, to, ...((to === null && ((fell && fell.has(k)) || (p.head === 'parent' && !here(p.rest)))) || (known && !along && TEAM_HEADS.includes(p.head) && meant !== 'all' && !(meant && meant.has(k))) ? { fell: true } : {}) }); };
  for (const [id, c] of [...was]) if (!here(id)) { said(K.group(id), partOf(c)[K.group(id)], null); was.delete(id); }
  for (const [id, t] of Object.entries(tasks)) {
    if (!t || typeof t !== 'object' || !t.id) continue;
    const c = was.get(id); if (c && stands(t, c)) continue;
    const a = c ? moved(partOf(c), renames) : {}, b = partOf(t);
    for (const k of Object.keys(b)) if (!(k in a)) said(k, null, b[k], !!c); else if (!eq(a[k], b[k])) said(k, a[k], b[k]);
    for (const k of Object.keys(a)) if (!(k in b)) said(k, a[k], null);
    for (const s of sets) if (s.fell && s.from === null && s.to !== null && !s.was) { const out = TEAM.cameOutOf(s.k, sets); if (out) s.was = out; }
    was.set(id, copyOf(t));
  }
  return sets;
}
/** …a part with its conversations under the ids they have now */
function moved(part, renames) {
  if (!renames.length) return part;
  const out = {}; for (const [k, v] of Object.entries(part)) { let x = k; for (const [from, to] of renames) x = withId(x, from, to); out[x] = v; }
  return out;
}
/** ALL THAT STANDS, for the book's beginning (src/server/trail.js held) → [[key, value, when: 0 = nobody wrote it down, the record's own word]] */
function standing(tasks) {
  const out = [];
  for (const t of Object.values(tasks || {})) {
    if (!t || typeof t !== 'object' || !t.id) continue; const marks = new Map(leftMarks(t.left).map((m) => [K.out(t.id, convOf(m.k)), m])), led = new Map(TR.isTeam(t) ? TEAM.rowsOf(t.led, t.id).map(([k, , at, word]) => [k, { at, by: word }]) : []);
    for (const [k, v] of Object.entries(partOf(t))) { const m = marks.get(k) || led.get(k), head = partsOf(k).head; out.push([k, v, head === 'group' ? Number(t.createdAt) || 0 : m ? Number(m.at) || 0 : 0, m ? m.by : '']); }
  }
  return out;
}

module.exports = { FIELDS, partOf, keysWith, copies, changed, standing, convOf, HEADS: Object.freeze(['group', 'in', 'out', 'parent', 'folder', ...TEAM_HEADS]) };
