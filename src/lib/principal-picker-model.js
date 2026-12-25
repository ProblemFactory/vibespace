// THE PRINCIPAL PICKER'S ARITHMETIC (2026-09-27, lane channel-polish — the
// owner: "如果 session 特别多的话，你现在的那个选择 session/group 的 dropdown
// 交互会很不友好"). Every place a person picks an agent session or a Task
// Group — Grant access…, Notify…, Reach & policy's "Grant reach to…", a
// group's New group / Invite…, a desktop-app window's Share with agents /
// Ask an agent — draws ONE picker (src/lib/principal-picker.js) over this
// PURE module (imports only the PURE avatar rule — ONE initials
// implementation, re-exported as `initialsOf` for a chip):
//
//  · A ROW = `{key, kind: 'agent'|'group', id, name, folder, backend, live,
//    groupIds: [], groupNames: [], hint, disabled}` — the caller's roster
//    mapped once; `key` is the caller's own value (the wire never changes).
//  · FILTER: every whitespace-separated token of the query must match the
//    row — a substring of its name, folder, Task Group name(s) or backend, or
//    a PREFIX of its id — case- and accent-insensitive (NFKD, marks
//    dropped), CJK by substring. RANK: name prefix < a word of the name
//    starting with it < name substring < a Task Group's name < the folder <
//    the backend < an id prefix; ties keep the roster's order.
//  · GROUP: "Task Groups" first (the group principals), then "Sessions" —
//    each session under its (first) Task Group, sorted by title, then
//    "Other" (no Task Group).
//  · RECENT: the keys this device picked last (newest first, ≤ 8) pinned on
//    top as their own section when they match.
//  · KEYBOARD: `moveActive` walks the visible, enabled keys (↑/↓, clamped).
//  · ALL AGENTS (lane everyone-principal, 2026-10-02 — the owner: "所有配置权限的地方都加入"所有"这个选项"): a row of
//    kind `everyone` (`everyoneRow`) is THE principal "every conversation, now and later". It is the FIRST row of the
//    list (its own section, above Recent), a query never hides it, it is never a recent pick, its chip comes first,
//    and Enter's first-row fallback never lands on it (`armableFirst`) — it is picked by a click, or highlighted with
//    ↑ / ↓ and then Enter. The caller maps it to its own model's spelling (a list model stores `{kind:'everyone',
//    id:'*'}`; exit reach's `everyone` mode and a browser profile's `all` are the same row — never a second spelling).

import { laidOver, sameField } from '../list-stamp.js';   // PURE (rows B-acf4, B-708a)
export { initialsOf } from './channel-avatar.js';

export const RECENT_MAX = 8;
/** The principal kinds a row may be (`everyone` = every conversation, now and later). */
export const PRINCIPAL_KINDS = Object.freeze(['everyone', 'group', 'agent']);
export const EVERYONE_KIND = 'everyone';
/** The ONE id of the everyone principal in every list model (`{kind:'everyone', id:'*'}`). */
export const EVERYONE_ID = '*';
export const isEveryone = (row) => !!row && row.kind === EVERYONE_KIND;

/** THE ALL-AGENTS ROW — `key` = the caller's wire value for it; `name` / `hint` the caller's words (the device's
 *  language: "All agents" / "every conversation, now and later"). Never disabled (a greyed All row is the hint the
 *  owner's rule forbids — a surface that cannot grant everyone does not offer the row at all). */
export function everyoneRow({ key = 'everyone:*', name = 'All agents', hint = '' } = {}) {
  return { key: String(key), kind: EVERYONE_KIND, id: EVERYONE_ID, name: String(name || 'All agents'), hint: String(hint || ''), groupIds: [], groupNames: [] };
}

/** A row's IDENTITY — `agent:<id>` / `group:<id>` / `everyone:*` — what the recent list remembers across every dialog
 *  (each caller's `key` is its own wire value). */
export function identityOf(row) {
  if (isEveryone(row)) return `${EVERYONE_KIND}:${EVERYONE_ID}`;
  return `${row && row.kind === 'group' ? 'group' : 'agent'}:${row && row.id != null ? row.id : ''}`;
}

/** Case- and accent-insensitive form of a string (NFKD, combining marks dropped, lowercased). */
export function foldText(s) {
  return String(s == null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const tokensOf = (q) => foldText(q).trim().split(/\s+/).filter(Boolean).slice(0, 8);

/** The rank of ONE token against ONE row (lower = better), or -1 when it does not match. */
function tokenRank(row, tok) {
  const name = foldText(row.name);
  if (name.startsWith(tok)) return 0;
  if (name.split(/[\s\-_.·/:]+/).some((w) => w && w.startsWith(tok))) return 1;
  if (name.includes(tok)) return 2;
  if ((row.groupNames || []).some((g) => foldText(g).includes(tok))) return 3;
  if (foldText(row.folder).includes(tok)) return 4;
  if (foldText(row.backend).includes(tok)) return 5;
  if (foldText(row.id).startsWith(tok)) return 6;
  return -1;
}

/** The rows the query keeps, best first (ties keep the roster's order). An empty query keeps every row, in order.
 *  The ALL-AGENTS row is never filtered out and always comes first — a search narrows the named rows only. */
export function filterPrincipals(roster, query) {
  const all = Array.isArray(roster) ? roster.filter((r) => r && r.key != null) : [];
  const head = all.filter(isEveryone);
  const rows = all.filter((r) => !isEveryone(r));
  const toks = tokensOf(query);
  if (!toks.length) return [...head, ...rows];
  const scored = [];
  rows.forEach((row, i) => {
    let score = 0;
    for (const tok of toks) { const r = tokenRank(row, tok); if (r < 0) return; score += r; }
    scored.push({ row, score, i });
  });
  scored.sort((a, b) => a.score - b.score || a.i - b.i);
  return [...head, ...scored.map((x) => x.row)];
}

/** THE SECTIONS: `[{key, kind: 'everyone'|'groups'|'sessions-group'|'sessions-other', title?, rows}]`, empty ones
 *  dropped — the All-agents row first, in its own section. The order of `rows` inside a section is the order it
 *  arrived in (a filter's rank). */
export function groupPrincipals(rows) {
  const everyone = [], groups = [], byTg = new Map(), other = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r) continue;
    if (isEveryone(r)) { everyone.push(r); continue; }
    if (r.kind === 'group') { groups.push(r); continue; }
    const gid = Array.isArray(r.groupIds) && r.groupIds.length ? String(r.groupIds[0]) : null;
    if (gid === null) { other.push(r); continue; }
    if (!byTg.has(gid)) byTg.set(gid, { key: `tg:${gid}`, kind: 'sessions-group', id: gid, title: (Array.isArray(r.groupNames) && r.groupNames[0]) || gid, rows: [] });
    byTg.get(gid).rows.push(r);
  }
  const out = [];
  if (everyone.length) out.push({ key: 'everyone', kind: 'everyone', rows: everyone });
  if (groups.length) out.push({ key: 'groups', kind: 'groups', rows: groups });
  const tgs = [...byTg.values()].sort((a, b) => String(a.title).localeCompare(String(b.title)));
  out.push(...tgs);
  if (other.length) out.push({ key: 'other', kind: 'sessions-other', rows: other });
  return out;
}

/** Split rows into the RECENT ones (in recency order) and the rest (in their own order). The All-agents row is never
 *  a recent pick (it is always first already). */
export function rankRecent(rows, recentKeys) {
  const list = Array.isArray(rows) ? rows : [];
  const byKey = new Map(list.map((r) => [String(r.key), r]));
  const recent = [];
  for (const k of Array.isArray(recentKeys) ? recentKeys : []) { const r = byKey.get(String(k)); if (r && !isEveryone(r) && !recent.includes(r)) recent.push(r); }
  const set = new Set(recent);
  return { recent, rest: list.filter((r) => !set.has(r)) };
}

/** The recent list after picking `key`: it moves to the front, the list stays ≤ RECENT_MAX. */
export function pushRecent(recentKeys, key, max = RECENT_MAX) {
  const k = String(key);
  return [k, ...(Array.isArray(recentKeys) ? recentKeys.map(String) : []).filter((x) => x !== k)].slice(0, max);
}

/**
 * WHAT ENTER PICKS (verify round 3, 2026-09-27). Enter picked "the highlighted row, else the first visible row" — and
 * the first visible row is whatever the LAST redraw put there: the person typed "pag" and saw pager-01 first, pager-01's
 * session died, the roster broadcast patched the list in place, and Enter granted ACCESS to pager-02, a principal they
 * never saw. So the first-row fallback is ARMED by the person's own act only (typing, ↑ ↓, a pick — `armedFirst` = the
 * first row they were shown), and Enter takes it only while that row is still first; a roster patch that moved another
 * row to the top disarms it — Enter picks nothing until the person acts again. A highlighted row (↑ ↓) is taken as
 * itself wherever the patch left it (kept by KEY; gone ⇒ nothing). The keyboard arithmetic is unchanged: nothing is
 * highlighted until ↓ / ↑, so "↓ ↓ Enter" is still the second row.
 */
export function enterTarget({ active = null, visibleKeys = [], armedFirst = null, skip = [] } = {}) {
  const keys = Array.isArray(visibleKeys) ? visibleKeys.map(String) : [];
  if (active != null && keys.includes(String(active))) return String(active);
  // "still first" = still the first ARMABLE row: the All-agents row (`skip`) sits above every list and is never armed
  // (lane everyone-principal — without `skip` the armed row could never be first again and Enter picked nothing)
  const first = armableFirst(keys, skip);
  if (armedFirst != null && first != null && first === String(armedFirst)) return first;
  return null;
}

/** The row Enter's fallback ARMS after the person's own redraw: the first visible key that is not the All-agents row
 *  (`everyoneKeys` — the keys of the `everyone` rows). Typing "pag" and pressing Enter picks the first MATCH, never
 *  "every conversation"; All is picked by a click, or by ↑ / ↓ then Enter (the highlighted-row rule). */
export function armableFirst(visibleKeys, everyoneKeys = []) {
  const skip = new Set((Array.isArray(everyoneKeys) ? everyoneKeys : []).map(String));
  for (const k of Array.isArray(visibleKeys) ? visibleKeys : []) if (!skip.has(String(k))) return String(k);
  return null;
}

/** The chips in the order they are drawn: the All-agents chip first, then the picks in the order they were made. */
export function chipOrder(selected, everyoneKeys = []) {
  const skip = new Set((Array.isArray(everyoneKeys) ? everyoneKeys : []).map(String));
  const sel = (Array.isArray(selected) ? selected : []).map(String);
  return [...sel.filter((k) => skip.has(k)), ...sel.filter((k) => !skip.has(k))];
}

/** The next active key for ↑ (delta −1) / ↓ (+1) over the visible keys; clamped; none active ⇒ the first / last.
 *  `skip` (the All-agents keys): the FIRST ↓ lands on the first row that is not All — typing "pag" then ↓ highlights a
 *  match; All is one ↑ above it (the walk itself never skips it). */
export function moveActive(keys, active, delta, { skip = [] } = {}) {
  const list = Array.isArray(keys) ? keys : [];
  if (!list.length) return null;
  const i = list.indexOf(active);
  if (i < 0) { if (delta < 0) return list[list.length - 1]; const f = armableFirst(list, skip); return f != null ? f : list[0]; }
  return list[Math.max(0, Math.min(list.length - 1, i + (delta < 0 ? -1 : 1)))];
}

/** The last segment of a folder path ("…/work/api" → "api"); a host label "box: /a/b" keeps its host. */
export function folderTail(cwd) {
  const s = String(cwd == null ? '' : cwd).trim();
  if (!s) return '';
  const m = s.match(/^([^/:]+):\s*(\/.*)$/);
  const host = m ? m[1] : '';
  const p = (m ? m[2] : s).replace(/\/+$/, '');
  const tail = p.split('/').filter(Boolean).pop() || p || '/';
  return host ? `${host}: ${tail}` : tail;
}

// ── «除了» — THE EXCEPTION ROW (lane grants-unify, 2026-10-23; the owner: «权限系统要 unify 一下» — the only two
// concepts are 「给谁」 and 「除了」). After a Task Group (or All agents) is ticked, the picker folds open ONE more row,
// «除了（可选）», over the SAME searchable list: the members to leave out of what was given. The arithmetic:
//  · OFFERED only while a Task Group or All agents is among the picks (a list of named conversations has nobody to
//    leave out); the exceptions picked before stay put while it is not offered and are not saved (`exceptSaved`);
//  · the CANDIDATES (`exceptCandidates`): under All agents every conversation (and every Task Group not picked); else the
//    conversations in a picked Task Group (the roster's own membership); a conversation picked ITSELF is greyed —
//    `disabled`, `own:true`, the caller's hint «有自己的授权» — its own grant still counts (rows add; it cannot be left
//    out of a list that names it);
//  · the grant model's ONE row shape is what a pick writes (`pickToRow`) and what a stored row draws (`rowToPick`) —
//    every door maps its picker through these two, never a hand-made spelling;
//  · r10 (lane vault-standing-request, 主开发's acceptance of r9 — the «谁可以用…» Save sent `except: []` whenever no Task
//    Group / All agents was picked, so an except-only row lost its 除了 to a Save that only set the judge policy): a door
//    that passes `held` (the STORED row's exception keys) keeps them VERBATIM while the «除了» row is not offered — a dialog
//    never drops an exception it did not SHOW as removed; one the owner picked ITSELF still leaves (it cannot be both —
//    `except_conflicts`), and the door says so before Save;
//  · r11 (主开发's acceptance of r10, MAJOR — the vault-use row published a Task Group member with the GRANT id in its `id`,
//    so the «谁可以用…» Save rewrote it to `group:vg-…`, a group that does not exist): a stored entry that carries its
//    principal's KEY (`principal`: `group:<id>` | `conversation:<key>` | `everyone`) is drawn BY that key — the identity is
//    the principal, never a field a publisher may spell otherwise.

/** Is the «除了» row offered for these picks (a Task Group or All agents picked)? */
export function exceptOffered(rows, selected) {
  const sel = new Set((Array.isArray(selected) ? selected : []).map(String));
  return (Array.isArray(rows) ? rows : []).some((r) => r && sel.has(String(r.key)) && (isEveryone(r) || r.kind === 'group'));
}
/** The rows the «除了» list offers for these picks (see above). */
export function exceptCandidates(rows, selected, { ownHint = '' } = {}) {
  const list = (Array.isArray(rows) ? rows : []).filter((r) => r && r.key != null);
  const sel = new Set((Array.isArray(selected) ? selected : []).map(String));
  const picked = list.filter((r) => sel.has(String(r.key)));
  const all = picked.some(isEveryone);
  const groups = new Set(picked.filter((r) => r.kind === 'group').map((r) => String(r.id)));
  const out = [];
  for (const r of list) {
    if (isEveryone(r)) continue;
    if (r.kind === 'group') { if (all && !sel.has(String(r.key))) out.push(r); continue; }
    if (!(all || (Array.isArray(r.groupIds) ? r.groupIds : []).some((g) => groups.has(String(g))))) continue;
    out.push(sel.has(String(r.key)) ? { ...r, disabled: true, own: true, hint: ownHint || r.hint || '' } : r);
  }
  return out;
}
/** The exceptions a SAVE writes: the picked ones while the row is offered, minus any picked itself; else none — lane
 *  held-except-doors: else, with `held` (the STORED row's exception keys), those VERBATIM minus any picked itself (a dialog
 *  never drops an exception it did not SHOW as removed: the row is folded away, so nothing there was shown). */
export function exceptSaved(rows, selected, except, { held = null } = {}) {
  const sel = new Set((Array.isArray(selected) ? selected : []).map(String));
  if (!exceptOffered(rows, selected)) return Array.isArray(held) ? held.map(String).filter((k) => !sel.has(k)) : [];
  return (Array.isArray(except) ? except : []).map(String).filter((k) => !sel.has(k));
}
/** lane held-except-doors: the stored exceptions (`held`) a Save takes away (`saved` = what it writes) — each one the
 *  dialog SAYS («X will no longer be excluded») and names on the wire (`removeExcept`; the ONE writer refuses one left out
 *  unnamed, `except_unnamed`). Picker keys in, picker keys out. */
export function exceptRemoved(held, saved) {
  const s = new Set((Array.isArray(saved) ? saved : []).map(String));
  return [...new Set((Array.isArray(held) ? held : []).map(String))].filter((k) => !s.has(k));
}
/** row B-708a: WHO, READ AGAIN after a Save that was refused because the list was changed elsewhere (PURE src/list-stamp.js laidOver, tick by tick). `read` = what the form drew, `mine` = what
 *  it holds, `now` = what stands, each { selected, except, only } in picker keys. One the person moved from one list to the other stands where they put it. → the three lists to draw; `same`:
 *  what the form holds is what stands; `beside`: their picks differ from it */
export function picksOver(read, mine, now) {
  const F = ['selected', 'except', 'only'], of = (x) => Object.fromEntries(F.map((f) => [f, ((x && x[f]) || []).map(String)])), r = of(read), m = of(mine), n = of(now);
  const over = Object.fromEntries(F.map((f) => [f, laidOver(r[f], m[f], n[f]).value])), out = m.except.filter((k) => !r.except.includes(k));
  const selected = over.selected.filter((k) => !out.includes(k)), got = { selected, except: over.except.filter((k) => !selected.includes(k)), only: over.only.filter((k) => selected.includes(k)) };
  return { ...got, same: F.every((f) => sameField(m[f], n[f])), beside: !F.every((f) => sameField(got[f], n[f])) };
}
/** row B-708a, round 802: …BY A FORM WITH A SAVE OF ITS OWN BEHIND IT that may have gone in, its answer lost. `sent` = the picks of each such Save, as they were sent ([]: none). A Save writes a list
 *  WHOLE: what stands is this form's own work only where it is, whole, what was read or what one of them sent (`as(picks)`). Where it is a part of that, somebody else changed it since. An exception
 *  nobody carries any more (no Task Group and not All agents stand) is no word of anybody. Whoever the form holds otherwise than its reading did, or than one of its Saves, was changed in it: the
 *  person's. → `read`: the picks to lay the form's over (picksOver's own answers beside it) · `theirs`: somebody else changed it · `as` */
export function seenAgain(read, sent, mine, now) {
  const own = [read, ...sent], has = (p, f, k) => p[f].includes(k), of = (f) => [...new Set([...own, mine, now].flatMap((p) => p[f]))], wide = now.selected.some((k) => !k.startsWith('agent:'));
  const off = (p, f) => of(f).filter((k) => has(p, f, k) !== has(now, f, k)), changed = (f, k) => own.some((p) => has(p, f, k) !== has(mine, f, k)), was = (f) => of(f).filter((k) => has(mine, f, k) !== changed(f, k));
  const as = (p) => !off(p, 'selected').length && !off(p, 'except').some((k) => wide || has(now, 'except', k)) && !off(p, 'only').some((k) => has(now, 'selected', k));
  const known = { ...read, selected: was('selected'), except: was('except'), only: was('only') };
  return { ...picksOver(known, mine, now), read: known, theirs: !own.some(as), as };
}
/** 主开发 r11396 (lane bl-vault): does a leave-out list — what a Save writes, in the grant model's spelling (pickToRow's `except`) —
 *  hold a CONVERSATION? The vault-use door's «Who may use it…» draws its one true sentence only then (src/lib/vault-use-row.js):
 *  on that door a grant names the id it was given to. No other door asks it: there the grant goes with the conversation (row B-9bf6). */
export function exceptHoldsConversation(except) {
  return (Array.isArray(except) ? except : []).some((e) => !!e && typeof e === 'object' && e.kind === 'conversation');
}
/** A picker row → the grant model's principal (`{kind:'everyone'}` | `{kind:'group', id}` | `{kind:'conversation',
 *  key}` — a conversation row's `id` IS its key, the conversation id), or null. */
export function principalOfRow(r) {
  if (!r) return null;
  if (isEveryone(r)) return { kind: 'everyone' };
  if (r.kind === 'group') return r.id != null && r.id !== '' ? { kind: 'group', id: String(r.id) } : null;
  if (r.kind === 'agent') return r.id != null && r.id !== '' ? { kind: 'conversation', key: String(r.id) } : null;
  return null;
}
/** What a pick WRITES: `{to, except}` in the grant model's spelling (rows by key; unknown keys dropped). `held` (r10): the
 *  stored row's exception keys — kept verbatim while the «除了» row is not offered (minus a member picked itself). */
/** the chain's cure (B1 — the owner's «what the page says a grant admits equals what the verdict admits»): what a picked entry
 *  ADMITS, as the grant model (src/grant-model.js admits) judges it — 'children' (a Task Group AND every group under it: the
 *  default, rule ②), 'only' (marked «仅本组»), 'always' (an exception on a group: it covers every group under it, always — rule ③),
 *  'own' (a door whose group entries never reach down: the group's visibility, rule ④); null for an entry that is no Task Group. */
export function entryReach(row, { except = false, only = false, own = false } = {}) {
  if (!row || row.kind !== 'group') return null;
  if (except) return 'always';
  if (own) return 'own';
  return only ? 'only' : 'children';
}

export function pickToRow(rows, selected, except = [], { held = null, only = null, onlyWas = null } = {}) {
  const byKey = new Map((Array.isArray(rows) ? rows : []).filter((r) => r && r.key != null).map((r) => [String(r.key), r]));
  const map = (keys) => (Array.isArray(keys) ? keys : []).map((k) => principalOfRow(byKey.get(String(k)))).filter(Boolean);
  // lane lg-group-parents U5b: «仅本组» — a picked group whose key is in `only` is written `only: true`; one the stored row had
  // «仅本组» (`onlyWas`) and the person switched off is written `only: false` (the ONE writer widens only on an explicit false);
  // `only` null = the door does not offer the switch (nothing written about it — the writer keeps a stored flag)
  const on = only ? new Set([...only].map(String)) : null, was = onlyWas ? new Set([...onlyWas].map(String)) : null;
  const to = (Array.isArray(selected) ? selected : []).map((k) => { const p = principalOfRow(byKey.get(String(k))); if (!p || p.kind !== 'group' || !on) return p; return on.has(String(k)) ? { ...p, only: true } : was && was.has(String(k)) ? { ...p, only: false } : p; }).filter(Boolean);
  return { to, except: map(exceptSaved([...byKey.values()], selected, except, { held })) };   // lane held-except-doors: the one rule, exceptSaved's
}
/** r11: an entry carrying its principal's KEY (`principal` — a published member) → that principal (its name kept); else the
 *  entry as it is. */
export function principalOfEntry(p) {
  const k = p && typeof p === 'object' && typeof p.principal === 'string' ? p.principal : '';
  if (k === 'everyone') return { kind: 'everyone' };
  const m = /^(group|conversation):(.+)$/.exec(k);
  if (!m) return p;
  return m[1] === 'group' ? { kind: 'group', id: m[2], ...(p.name ? { name: p.name } : {}) } : { kind: 'conversation', key: m[2], ...(p.name ? { name: p.name } : {}) };
}
/**
 * What a STORED row draws: `{selected, except, extra}` — the picker keys of its `to` and `except` entries over the live
 * roster (`rows`), and an `extra` row for every entry the roster does not hold (a conversation not running now, a Task
 * Group deleted — kept and saved again as it is, the caller's hint words). `everyoneKey` = the caller's All row key. r11: an
 * entry with a `principal` key is read by it (`principalOfEntry`). lane held-except-doors r2: `storedKey` = picker key → the
 * principal key the entry is STORED under (a pending fork's `conversation:webui:<id>` drawn as its live row `agent:<cid>`) —
 * what a door names a removal by and sends a kept entry as (never re-resolved: the machine dialog named it
 * `conversation:<cid>` and every Save was refused except_unnamed).
 */
export function rowToPick(row, rows, { everyoneKey = 'everyone:*', notRunning = '', deletedGroup = '', archivedGroup = null } = {}) {   // row B-96a4: archivedGroup(id) → the name an ARCHIVED group is drawn by, null = the caller knows none of that id
  const list = (Array.isArray(rows) ? rows : []).filter((r) => r && r.key != null);
  const extra = [];
  const storedKey = {};
  const keyOf = (p0) => {
    const k = drawnKeyOf(p0);
    const p = principalOfEntry(p0);
    const sk = !p || typeof p !== 'object' ? null : p.kind === 'everyone' ? 'everyone' : p.kind === 'group' ? `group:${p.id}` : p.kind === 'conversation' ? `conversation:${p.key}` : null;
    if (k && sk && !(k in storedKey)) storedKey[k] = sk;
    return k;
  };
  const drawnKeyOf = (p0) => {
    const p = principalOfEntry(p0);
    if (!p || typeof p !== 'object') return null;
    if (p.kind === 'everyone') return String(everyoneKey);
    if (p.kind === 'group') {
      const hit = list.find((r) => r.kind === 'group' && String(r.id) === String(p.id));
      if (hit) return String(hit.key);
      const k = `group:${p.id}`;
      const kept = typeof archivedGroup === 'function' ? archivedGroup(String(p.id)) : null;
      if (!extra.some((x) => x.key === k)) extra.push({ key: k, kind: 'group', id: String(p.id), name: kept || p.name || String(p.id), hint: kept ? '' : deletedGroup, groupIds: [], groupNames: [] });
      return k;
    }
    if (p.kind === 'conversation') {
      const key = String(p.key);
      const hit = list.find((r) => r.kind === 'agent' && (String(r.id) === key || (r.webuiId != null && `webui:${r.webuiId}` === key)));
      if (hit) return String(hit.key);
      const k = `agent:${key}`;
      if (!extra.some((x) => x.key === k)) extra.push({ key: k, kind: 'agent', id: key, name: p.name || key.replace(/^webui:/, '').slice(0, 8), hint: notRunning, groupIds: [], groupNames: [] });
      return k;
    }
    return null;
  };
  const r = row && typeof row === 'object' ? row : {};
  const selected = (Array.isArray(r.to) ? r.to : []).map(keyOf).filter(Boolean);
  const except = (Array.isArray(r.except) ? r.except : []).map(keyOf).filter(Boolean);
  // lane lg-group-parents U5b: the picker keys of the group entries stored «仅本组»
  const only = (Array.isArray(r.to) ? r.to : []).filter((e) => e && e.kind === 'group' && e.only === true).map(keyOf).filter(Boolean);
  return { selected: [...new Set(selected)], except: [...new Set(except)], extra, storedKey, only: [...new Set(only)] };
}

/** LOCKED SELECTIONS (the owner 2026-11-17 — «who may have a web login filled»): subjects a WIDER grant already admits, shown GRANTED
 *  here but not this picker's to take back. `locked` = [{ key, why, door? }] (the caller's words; `door` = {label, run}) → a Map key →
 *  entry (the last wins), unknown shapes dropped. A locked key is never picked or unpicked by a press; its chip has no ✕. */
export function lockedMap(locked) {
  const m = new Map();
  for (const x of Array.isArray(locked) ? locked : []) if (x && x.key != null && x.key !== '') m.set(String(x.key), { key: String(x.key), why: String(x.why || ''), door: x.door && typeof x.door.run === 'function' ? { label: String(x.door.label || ''), run: x.door.run } : null });
  return m;
}
