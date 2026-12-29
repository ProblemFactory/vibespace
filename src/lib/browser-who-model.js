// "WHO CAN USE IT" — THE CLIENT'S ARITHMETIC (PURE, DOM-free, `t` injected; 2026-09-27, the owner: give a browser
// profile to several conversations and/or Task Groups). The server sends STRUCTURE (GET /api/browser/housekeeping's
// `use` per row, GET /api/browser/profiles/:id/use for the dialog); this module turns it into the rows the Agent
// browser panel draws and the dialog's picker starts from, and into the words each surface prints — in the device's
// language, never the server's sentence. Nothing here fetches or touches the DOM (src/lib/browser-trace-view.js draws
// the panel row, src/lib/browser-who-dialog.js the dialog).
//
//   · whoChips   — the panel's chips: one per row of the list, KEYED (`session:<key>` / `task:<id>`), named from the
//                  server's live name, else the client's own session rows by conversation id, else "A conversation
//                  that is not running now"; a Task Group by its title, "a deleted Task Group" (amber) when the store
//                  no longer lists it; `nobody` = the amber sentence when every row can no longer admit anyone.
//   · foldChips  — the first N shown, the rest folded into "+N more" (N = 4 at the panel's width, 2 at ≤ 768 px).
//   · pickerRows — the dialog's picker rows: every Task Group, every live LOCAL agent session, then every row of the
//                  current list the roster does not cover (a stopped conversation, a deleted Task Group) and the
//                  conversation that made the profile — with the keys the save maps back to the wire.
//   · draftWho   — the picker's selection → the PATCH's `who` rows (a row the list already had by KEY, a live session
//                  picked now by its webui id — the server resolves it to its browser key).
//   · loseCount  — how many conversations using it now the draft would take it from (a lease holder neither in the
//                  draft by key nor by any of its Task Groups).
//   · saveWords / refusalWords — the toasts.
//   · ALL AGENTS (lane everyone-principal, 2026-10-02): the picker's first row (`EVERYONE_KEY`) IS `use.mode:'all'` —
//     never a second spelling; the rows picked beside it are KEPT (`use.who` under `all`, restored when All is taken
//     away), the panel shows "All agents" first ("All agents (N more rows)" when rows are kept).
import { whoRowAs } from '../who-rows.js'; // PURE → PURE (主开发 r7813): THE ONE MAP — where the dialog and the panel draw each kind
import { capsOf } from '../backend-caps.js'; // PURE → PURE (lane dc-harness-tail): caps.terminalOnly — a plain shell has no agent to hold a browser

/** The picker key of ALL AGENTS — the dialog's first row (it maps to `use.mode:'all'`). */
export const EVERYONE_KEY = 'everyone:*';
/** lane chrome-157 (the owner's law 2026-11-13): the «All agents» sentence says what is TRUE on the road an agent's lease of this
 *  profile takes — the server's own road verdict (`road`: 'mediated' | 'shared' = the scope road ⇒ each conversation in its own
 *  tab, on this machine or a paired one — B-19a9; 'external' ⇒ an outside endpoint, said by name; 'no-proxy' | anything else ⇒ the raw
 *  endpoint, every conversation sees and drives every tab). Never a second
 *  «is there a proxy» test here. */
export function allAgentsSentence(road, t = (s) => s) {
  // lane chrome-157 (the .401 read, L2b): a mediated profile on a hub with no proxy — every agent lease there is refused by name
  if (road === 'unavailable') return t("Agents cannot use this browser on this computer right now — it is shared with separate tabs, and VibeSpace's browser proxy is not running here.");
  if (road === 'mediated' || road === 'shared') return t('Any of your conversations can use this browser and its logins — one browser, each conversation in its own tab.');   // B-19a9: a paired machine's shared profile too (the same scope road, its forward behind the proxy)
  // B-19a9 (the coordinator's r1846 (b)): an outside endpoint says WHICH raw road it is, by its own reason
  if (road === 'external') return t('Any of your conversations can use this browser and its logins — it is a browser VibeSpace did not start, reached at its own address: they all share it, each can see and drive every tab in it.');
  return t('Any of your conversations can use this browser and its logins — they all share it: each can see and drive every tab in it.');
}

/** How many chips the panel row shows before "+N more" (the phone: 2). */
export const CHIPS_WIDE = 4;

/** The key a list row is drawn under (the keyed reconcile's identity). */
export function chipKeyOf(row) {
  return row && row.kind === 'session' ? `session:${row.key}` : `task:${row && row.id}`;
}

/**
 * The panel's chips for one profile row's `use` (server structure). `nameOfConversation(conversationId)` names a
 * stopped conversation from this client's session rows ('' = unknown); `taskOf(id)` = this client's copy of a Task
 * Group ({title, archived} | null). → `{mode, chips:[{key, kind, name, live, dead, amber, tooltip, backend}], nobody}`.
 */
export function whoChips(use, { t = (s) => s, nameOfConversation = () => '', taskOf = () => null, linkNameOf = () => null } = {}) {
  const u = use && typeof use === 'object' ? use : { mode: 'all' };
  // ALL AGENTS: the value is "All agents"; rows kept beside it are counted, never drawn as if they decided anything
  // 主开发 r7853: WHOEVER MAY USE A PROFILE IS DRAWN ON ITS ROW, every kind the model names — THE ONE MAP says where each is drawn:
  // the picker's rows (conversations, Task Groups) as chips, and a LINKED VibeSpace's row as a chip of its own (linkedChip): counted,
  // never folded into «nobody», named by its tooltip. Under «All agents» it stands BESIDE that chip — «all» admits no linked holder,
  // so it is no row «kept» beside All (r7813 drew it nowhere: a person was told wrongly about a way in from another machine)
  const listOf = (list) => (Array.isArray(list) ? list : []).filter((w) => w && typeof w === 'object');
  const pickerOnly = (list) => listOf(list).filter((w) => whoRowAs(w, 'section') === 'picker');
  const linkedOf = (list) => listOf(list).filter((w) => whoRowAs(w, 'section') === 'linked').map((w) => linkedChip(w, { t, linkNameOf, except: u.except }));   // unit 3 P1: the row's exceptions (the leave-outs of each link)
  if (u.mode === 'all') { const kept = pickerOnly(u.who).length; return { mode: 'all', chips: linkedOf(u.who), nobody: '', kept, allText: kept ? t('All agents ({n} more rows)', { n: kept }) : t('All agents') }; }
  const rows = pickerOnly(u.who);
  const pickerChips = rows.map((w) => {
    if (w.kind === 'session') {
      const name = (w.live && w.name) || (w.conversationId ? nameOfConversation(w.conversationId) : '') || '';
      return { key: chipKeyOf(w), kind: 'session', cls: 'is-session', glyph: w.live ? 'backend' : 'dot', stopped: !w.live, name: name || t('A conversation that is not running now'), live: !!w.live, dead: false, amber: false, backend: w.backend || null,
        tooltip: w.live ? '' : t('not running now') };
    }
    const mine = taskOf(w.id);
    const title = w.title || (mine && mine.title) || '';
    const deleted = w.deleted === true || (w.deleted === undefined && !mine && !w.title);
    const archived = !deleted && (w.archived === true || !!(mine && mine.archived));
    // the tooltip says what the chip MEANS (2026-09-28: it repeated the name — "a deleted Task Group — a deleted Task Group")
    // THE STORE HELD UNREAD (lane bl-windows): the hub could not read its Task Groups — the group is UNKNOWN, never «deleted»
    if (w.unreadable === true && !title) return { key: chipKeyOf(w), kind: 'task', cls: 'is-group', glyph: 'users', name: t("a Task Group (the list cannot be read right now)"), live: false, dead: false, amber: true, tooltip: t("Task Groups cannot be read right now — For you says why") };
    if (deleted) return { key: chipKeyOf(w), kind: 'task', cls: 'is-group', glyph: 'users', name: t('a deleted Task Group'), live: false, dead: true, deleted: true, amber: true, tooltip: t('Nobody gets access through it any more — remove it with Change…') };
    // the chain's cure (B1): the chip says what the entry ADMITS (rule ②: the group and its child groups, unless «仅本组»)
    return { key: chipKeyOf(w), kind: 'task', cls: 'is-group', glyph: 'users', name: title || String(w.id), live: false, dead: archived, archived, amber: archived, only: w.only === true,
      tooltip: archived ? t('Task Group — archived: its conversations can’t use this now') : w.only === true ? t('Task Group — only the conversations in this group itself, now or later (its child groups are not included)') : t('Task Group — every conversation in it and in its child groups, now or later') };
  });
  // 主开发 r7996 (4): a row of a kind this version does not read (THE ONE MAP's section «none») is a chip of its own, amber — counted, so
  // the list never reads «Nobody can use it now» beside a deleted group while that row may let someone use the profile
  const unreadOf = (list) => listOf(list).filter((w) => whoRowAs(w, 'section') === 'none').map((w) => ({ key: whoRowAs(w, 'key'), kind: 'unknown', cls: 'is-group', glyph: 'users', name: t('a row this version cannot read'), live: false, dead: false, amber: true, tooltip: t('VibeSpace cannot read this row of the list — it may let someone use the profile; choose Change… to set the list again') }));
  // row B-5418: whoever has it through a team is no row of the list (the dialog names each under it): one chip says that somebody does, so the row never reads as if nobody could use it
  const team = u.team === true ? [{ key: 'team', kind: 'team', cls: 'is-group', glyph: 'users', name: t('Through a team'), live: false, dead: false, amber: false, tooltip: t('Whoever leads a team, or somebody that one of a team lets use it. Where you choose who may use this, each is named.') }] : [];
  const chips = [...pickerChips, ...linkedOf(u.who), ...unreadOf(u.who), ...team];   // 主开发 r7853: a linked grant is a chip of its own, counted
  // NOBODY, said by name (never "everyone"): every row is a Task Group that can no longer admit anyone. A stopped
  // conversation is NOT attrition — it resumes under the same key.
  let nobody = '';
  if (u.mode === 'unknown') nobody = t('Nobody can use it now: its list could not be read — choose Change… to set it again');
  else if (chips.length && chips.every((c) => c.dead)) {
    const deleted = chips.filter((c) => c.deleted).length, archived = chips.length - deleted;
    if (chips.length === 1) nobody = deleted ? t('Nobody can use it now: the Task Group it was limited to was deleted') : t('Nobody can use it now: the Task Group it was limited to is archived');
    else nobody = archived ? t('Nobody can use it now: the Task Groups it was limited to were deleted or archived') : t('Nobody can use it now: the Task Groups it was limited to were deleted');
  }
  return { mode: 'only', chips, nobody, linked: chips.filter((c) => c.kind === 'peer').length };
}
/** 主开发 r7853: a LINKED VibeSpace's row as a chip of its own — ITS NAME (the name the links' list states, drawn as TEXT by the cell;
 *  «a linked VibeSpace» when that list is not read or does not name it) with its reach words «all its conversations» (they yield
 *  first when the row is tight, as a Task Group's do: a narrow row still names the VibeSpace); never dead, never amber: its agents
 *  can drive this browser on this machine (the tooltip says so). Its key is THE ONE MAP's. */
function linkedChip(w, { t = (s) => s, linkNameOf = () => null, except = [] } = {}) {
  let n = null;
  try { n = linkNameOf(w.peer); } catch { n = null; }
  const name = typeof n === 'string' && n ? n : t('a linked VibeSpace');
  // row B-98ea unit 3 M1 (主开发 r11206): the chip says what the row IS — one conversation by the name that VibeSpace gave it, or all of them.
  // One conversation draws ITS name beside ‹B›'s («Ada · Desk B») and says «one conversation of ‹B›» in its tooltip: the cell has no room for
  // a name and those words side by side (the 24e pictures: either half was cut); all of them «‹B› · all its conversations»
  const one = w.of === 'conversation';
  const convName = one && typeof w.name === 'string' && w.name.trim() ? w.name.trim().slice(0, 80) : '';
  const tip = t('A linked VibeSpace: its agents drive this browser on this machine and can open what this machine can reach');
  // line 2 (主开发 r7996): a linked chip has a line of its own in the cell, so «All agents» and the picker's chips keep their words beside it
  // unit 3 P1 (主开发 r11278): «all its conversations» is never wider than the row — under it, the leave-outs of THIS link are said by
  // their count («all but 2»; the tooltip says it whole); the one-conversation chip's tooltip says whose word its name is, as the rows do
  const left = one ? 0 : (Array.isArray(except) ? except : []).filter((x) => x && x.kind === 'peer' && x.of === 'conversation' && x.peer === w.peer).length;
  const reach = one ? name : left ? t('all but {n}', { n: left }) : t('all its conversations');
  const tooltip = one ? t('one conversation of {name}', { name }) + ' · ' + t('as {b} reports it', { b: name }) + ' · ' + tip
    : left ? t('all its conversations but {n} left out', { n: left }) + ' · ' + tip : tip;
  return { key: whoRowAs(w, 'key'), kind: 'peer', cls: 'is-linked', glyph: 'link', name: one ? (convName || t('a conversation with no name')) : name, reach, line: 2, live: false, dead: false, amber: false, tooltip };
}

/** The first `max` chips and the folded rest ("+N more", its tooltip lists them). */
export function foldChips(chips, max = CHIPS_WIDE, { t = (s) => s } = {}) {
  const list = Array.isArray(chips) ? chips : [];
  const n = Math.max(1, Number(max) || CHIPS_WIDE);
  if (list.length <= n) return { shown: list.slice(), more: null };
  const rest = list.slice(n);
  return { shown: list.slice(0, n), more: { n: rest.length, text: t('+{n} more', { n: rest.length }), tooltip: rest.map((c) => c.name).join('\n') } };
}

/**
 * The dialog's picker rows. `view` = GET …/use; `sessions` = the client's live session rows (`sidebar._webuiSessions`);
 * `groups` = its Task Groups (`sidebar._tasks`); `groupsOfSession(s)` = the sidebar's membership rule; `folderTail`.
 * → `{rows, selected, remote, keyOf}` — `keyOf` maps a picker key back to the wire (`{kind:'task', id}` /
 * `{kind:'session', key}` / `{kind:'session', session}`) and to the conversation's browser key when known.
 */
export function pickerRows(view, { sessions = [], groups = [], groupsOfSession = () => [], folderTail = (x) => String(x || ''), nameOfConversation = () => '', t = (s) => s } = {}) {
  const v = view && typeof view === 'object' ? view : {};
  const use = v.use && typeof v.use === 'object' ? v.use : { mode: 'all' };
  // the list's rows — under `all` the rows it KEEPS (picked again beside All agents, restored when All is taken away)
  const listed = ((use.mode === 'only' || use.mode === 'all') && Array.isArray(use.who) ? use.who : []).filter((w) => w && whoRowAs(w, 'section') === 'picker');   // row B-98ea lane A, 主开发 r7813: THE ONE MAP says where a row is drawn (a linked VibeSpace's: its own section), never a picker row
  const rows = [], wire = new Map(), keyOfPick = new Map();
  const titleOf = (g) => String((g && (g.title || g.name)) || (g && g.id) || '');
  const liveGroups = (Array.isArray(groups) ? groups : []).filter((g) => g && g.id && !g.archived);
  for (const g of liveGroups) {
    const key = `task:${g.id}`;
    rows.push({ key, kind: 'group', id: g.id, name: titleOf(g), groupIds: [], groupNames: [] });
    wire.set(key, { kind: 'task', id: g.id });
  }
  let remote = false;
  const liveByKey = new Map(), passed = new Set();   // passed: the browser keys of the copies left out below: such a one runs, so it is no «made it · not running now»
  for (const s of Array.isArray(sessions) ? sessions : []) {
    if (!s || !s.id) continue;
    if (capsOf(s.backend).terminalOnly) continue;
    if (s.host || s.hostId) { remote = true; continue; }
    const cid = s.early?.fork ? null : s.backendSessionId || s.claudeSessionId || null;   // row B-0b2c: a fork that waits for its first message shows its source's id: it is not the source, left out or picked
    const bk = typeof s.browserKey === 'string' && /^bk-[0-9a-f]{8}$/.test(s.browserKey) ? s.browserKey : null;
    // a live session the list already has BY KEY goes back as that key (nothing to resolve); a new pick by its webui id
    const inList = bk && listed.some((w) => w.kind === 'session' && w.key === bk);
    if (s.early?.fork && !inList && !(Array.isArray(use.except) ? use.except : []).some((w) => w && (w.key === `cid:webui:${s.id}` || (bk && w.key === bk)))) { if (bk) passed.add(bk); continue; }   // row B-f7b2: a copy whose own conversation is not known yet is no row to pick until it is (who is left out is kept by a conversation's name, and the name of its page ends with its window); one the list names already is drawn as itself
    let tgs = [];
    try { tgs = groupsOfSession(s) || []; } catch { tgs = []; }
    const key = `session:${s.id}`;
    rows.push({ key, kind: 'agent', id: cid || s.id, name: String(s.webuiName || s.name || s.id), folder: folderTail(s.cwd), backend: s.backend || 'claude', live: true,
      groupIds: tgs.map((g) => g.id), groupNames: tgs.map(titleOf), webuiId: s.id });
    wire.set(key, inList ? { kind: 'session', key: bk } : { kind: 'session', session: s.id });
    if (bk) { keyOfPick.set(key, bk); liveByKey.set(bk, key); }
  }
  // ALL AGENTS: the dialog's first row (the picker draws it) — picked when every conversation may
  const selected = use.mode === 'all' ? [EVERYONE_KEY] : [];
  const titled = (w) => (w.archived ? `${w.title} ${t('(archived)')}` : String(w.title));   // row B-96a4: in the NAME: a chip draws no hint, and its ✕ is what the person looks for
  for (const w of listed) {
    if (w.kind === 'task') {
      const key = `task:${w.id}`;
      if (!wire.has(key)) {
        const held = w.unreadable === true && !w.title;   // THE STORE HELD UNREAD: unknown, never «deleted»
        const dead = !held && (w.deleted || !w.title);
        rows.push({ key, kind: 'group', id: w.id, name: held ? t("a Task Group (the list cannot be read right now)") : dead ? t('a deleted Task Group') : titled(w), hint: held ? t("Task Groups cannot be read right now — For you says why") : dead ? t('nobody gets access through it any more') : '', groupIds: [], groupNames: [] });
        wire.set(key, { kind: 'task', id: w.id });
      }
      selected.push(key);
      continue;
    }
    const liveKey = liveByKey.get(w.key);
    if (liveKey) { selected.push(liveKey); continue; }
    const key = `session:bk:${w.key}`;
    const name = (w.name && w.live ? w.name : '') || (w.conversationId ? nameOfConversation(w.conversationId) : '') || t('A conversation that is not running now');
    rows.push({ key, kind: 'agent', id: w.conversationId || w.key, name, live: false, hint: t('not running now'), groupIds: [], groupNames: [] });
    wire.set(key, { kind: 'session', key: w.key });
    keyOfPick.set(key, w.key);
    selected.push(key);
  }
  // the conversation that MADE it, when it is not running and not listed (the first one a user thinks of)
  const cb = v.createdBy && typeof v.createdBy === 'object' ? v.createdBy : null;
  if (cb && cb.key && !liveByKey.has(cb.key) && !passed.has(cb.key) && !wire.has(`session:bk:${cb.key}`)) {
    const key = `session:bk:${cb.key}`;
    const name = (cb.conversationId ? nameOfConversation(cb.conversationId) : '') || t('A conversation that is not running now');
    rows.push({ key, kind: 'agent', id: cb.conversationId || cb.key, name, live: false, hint: t('made it · not running now'), groupIds: [], groupNames: [] });
    wire.set(key, { kind: 'session', key: cb.key });
    keyOfPick.set(key, cb.key);
  }
  // lane grants-unify — «除了»: the members LEFT OUT (the view's `except`) as the picker's exception keys — a live
  // conversation by its picker row (sent again as a live pick: the server names it by its conversation), one not running
  // now / a deleted Task Group as an extra row of the exception list (sent back as the key / id it has)
  // lane held-except-doors: `exceptPk` = each one's principal key (what a Save that takes it away NAMES — `removeExcept`)
  const exceptSelected = [], exceptExtra = [], exceptWire = new Map(), exceptPk = new Map();
  for (const w of Array.isArray(use.except) ? use.except : []) {
    if (!w || typeof w !== 'object' || whoRowAs(w, 'section') !== 'picker') continue;   // 主开发 r7813: the picker's kinds only (THE ONE MAP)
    if (w.kind === 'task') {
      const key = `task:${w.id}`;
      if (!wire.has(key)) exceptExtra.push({ key, kind: 'group', id: w.id, name: w.title ? titled(w) : t('a deleted Task Group'), hint: w.title ? '' : t('not in the list now'), groupIds: [], groupNames: [] });
      exceptWire.set(key, { kind: 'task', id: w.id });
      exceptSelected.push(key); exceptPk.set(key, `group:${w.id}`);
      continue;
    }
    const pk = w.conversationId ? `conversation:${w.conversationId}` : /^cid:/.test(String(w.key || '')) ? `conversation:${String(w.key).slice(4)}` : null;
    const live = rows.find((r) => r.kind === 'agent' && r.live && ((w.conversationId && String(r.id) === String(w.conversationId)) || (w.key && (keyOfPick.get(r.key) === w.key || w.key === `cid:webui:${r.webuiId}`))));   // (the last: one left out before it had an id of its own)
    // lane held-except-doors r3 (主开发's acceptance of r2, MINOR 2): a KEPT exception whose conversation runs is drawn as its
    // live row but sent back AS STORED (its key) — never re-resolved as a live session (one that stopped while the dialog was
    // open was a 410 «pick it again from the list» about an exception the owner did not touch)
    if (live) { exceptSelected.push(live.key); if (pk) exceptPk.set(live.key, pk); if (w.key) exceptWire.set(live.key, { kind: 'session', key: w.key }); continue; }
    const key = `session:x:${w.key}`;
    const name = (w.name && w.live ? w.name : '') || (w.conversationId ? nameOfConversation(w.conversationId) : '') || t('A conversation that is not running now');
    exceptExtra.push({ key, kind: 'agent', id: w.conversationId || w.key, name, live: false, hint: t('not running now'), groupIds: [], groupNames: [] });
    exceptWire.set(key, { kind: 'session', key: w.key });
    exceptSelected.push(key); if (pk) exceptPk.set(key, pk);
  }
  // lane lg-group-parents U5b: a stored group entry «仅本组» keeps the flag on its wire (the dialog draws the switch on from it)
  for (const w of listed) if (w && w.kind === 'task' && w.only === true && wire.has(`task:${w.id}`)) wire.set(`task:${w.id}`, { ...wire.get(`task:${w.id}`), only: true });
  return { rows, selected, remote, wire, keyOfPick, exceptSelected, exceptExtra, exceptWire, exceptPk };
}
/** lane grants-unify — «除了»: the picker's exception keys → the PATCH's `except` rows (a live conversation as a live pick —
 *  the server names it by its conversation, never giving it a browser key; a kept row as the key / id it has — lane
 *  held-except-doors r3: a kept one whose conversation runs too). */
export function draftExcept(keys, model) {
  const out = [];
  const m = model || {};
  for (const k of Array.isArray(keys) ? keys : []) {
    const key = String(k);
    const kept = m.exceptWire && m.exceptWire.get(key);
    if (kept) { out.push({ ...kept }); continue; }
    if (key.startsWith('task:')) { out.push({ kind: 'task', id: key.slice('task:'.length) }); continue; }
    const rest = /^session:bk:(.+)$/.exec(key), live = /^session:(?!bk:|x:)(.+)$/.exec(key);
    if (rest) out.push({ kind: 'session', key: rest[1] });   // one drawn at rest (the conversation that made the profile)
    if (live) out.push({ kind: 'session', session: live[1] });   // …one that has ended since it was left out here too: the hub refuses it by name; dropped here, it would be let in without a word
  }
  return out;
}

/** row B-3bb4: A PICK'S KEY IS OF A MOMENT. A conversation that runs is drawn by its session, the same one at rest by the key the list has for it. `known` = every key drawn so far → the list's keys of its conversation, filled from each
 *  model as it is drawn */
export function keysDrawn(model, known) {
  for (const r of [...model.rows, ...model.exceptExtra]) if (r.kind === 'agent') known.set(r.key, [model.keyOfPick.get(r.key), (model.exceptWire.get(r.key) || {}).key, ...(r.webuiId ? [r.id !== r.webuiId && `cid:${r.id}`, `cid:webui:${r.webuiId}`] : [])].filter(Boolean));
  return known;
}
/** …and the key THIS model draws the conversation behind `key` by; whom it does not draw keeps the key it had. `left`: it is one left out: the one that made the profile may stand twice at rest, to be picked and as left out */
export function pickNow(model, known, key, left = false) {
  const of = known.get(key) || [], same = (r) => (known.get(r.key) || []).some((n) => of.includes(n)), out = left && model.exceptExtra.find(same), drawn = [...model.rows, ...model.exceptExtra];
  return out ? out.key : drawn.some((r) => r.key === key) ? key : (drawn.find(same) || { key }).key;
}

/** …are these two keys one conversation? */
export function sameWho(known, a, b) { const of = known.get(b) || []; return a === b || (known.get(a) || []).some((n) => of.includes(n)); }

/** The picker's selection → the PATCH's `who` rows (unknown keys dropped; ALL AGENTS is the mode, never a row). */
export function draftWho(selected, wire) {
  const out = [];
  for (const k of Array.isArray(selected) ? selected : []) { if (String(k) === EVERYONE_KEY) continue; const w = wire && wire.get(String(k)); if (w) out.push({ ...w }); }
  return out;
}
/** THE PATCH's `use` from the picker's selection: ALL AGENTS picked ⇒ `{mode:'all'}` with the rows picked beside it
 *  (kept); else `{mode:'only', who}`; nothing picked ⇒ null (refused in place: `empty_list`). */
export function draftUse(selected, wire) {
  const sel = Array.isArray(selected) ? selected.map(String) : [];
  const who = draftWho(sel, wire);
  if (sel.includes(EVERYONE_KEY)) return who.length ? { mode: 'all', who } : { mode: 'all' };
  return who.length ? { mode: 'only', who } : null;
}

/** How many conversations USING it now (a lease) the draft takes it from: a holder whose key is not in the draft and
 *  none of whose Task Groups is either. "All my conversations" takes it from nobody. */
export function loseCount(usedBy, { mode = 'all', keys = [], taskIds = [], exceptKeys = [], peerChoices = null } = {}) {
  // row B-98ea unit 3 R4 (主开发 r11206): a LINKED holder (its link facts on the row) is judged by the draft's linked choices — admitted
  // under «All conversations of ‹B›» unless its key or an id it was copied from is left out, else only by name — and counted WHOLE beside
  // the local ones; with no linked choices handed (an older caller) it is left out of the count as before
  const linkedLoses = (Array.isArray(usedBy) ? usedBy : []).filter((u) => u && u.leased && u.peer && peerChoices instanceof Map && !peerAdmits(peerChoices.get(String(u.peer.link)), u.peer)).length;
  usedBy = (Array.isArray(usedBy) ? usedBy : []).filter((u) => !(u && u.peer));
  return linkedLoses + loseLocal(usedBy, { mode, keys, taskIds, exceptKeys });
}
/** does a link's draft choice {all, allow:[{key}], leave:[{key}]} admit a linked holder {key}? (the grant model's rule, as the dialog drafts it:
 *  a leave-out and an allow hold for the id they name — r11280 H1) */
function peerAdmits(c, p) {
  if (!c) return false;
  const has = (list, k) => (Array.isArray(list) ? list : []).some((x) => x && String(x.key) === String(k));
  if (c.all) return !has(c.leave, p.key);
  return has(c.allow, p.key);
}
function loseLocal(usedBy, { mode = 'all', keys = [], taskIds = [], exceptKeys = [] } = {}) {
  const K = new Set((keys || []).map(String)), T = new Set((taskIds || []).map(String));
  // lane grants-unify — «除了»: a holder LEFT OUT (and not picked by its own key) loses it, under All agents too
  const X = new Set((exceptKeys || []).map(String));
  if (mode !== 'only') return (Array.isArray(usedBy) ? usedBy : []).filter((u) => u && u.leased && X.has(String(u.key)) && !K.has(String(u.key))).length;
  // the keeper's re-judge, mirrored: a holder that is NOT running (`live: false`, no session carries its key) has no
  // readable Task Groups now — with a Task Group row in the draft it is kept undecided (judged at its next command), so
  // it is not one that loses it when you save
  return (Array.isArray(usedBy) ? usedBy : []).filter((u) => u && u.leased && !K.has(String(u.key)) && (X.has(String(u.key)) || (!(u.taskIds || []).some((x) => T.has(String(x))) && !(u.live === false && T.size > 0)))).length;
}

/** The success toast: "Who can use work: all my conversations" / "Who can use work: A, B". */
export function saveWords({ label = '', mode = 'all', names = [] } = {}, t = (s) => s) {
  if (mode !== 'only') return t('Who can use {label}: All agents', { label });
  return t('Who can use {label}: {list}', { label, list: (names || []).filter(Boolean).join(', ') });
}

/** Why a running conversation has no browser JUST NOW, where it passes by itself: the kept browsers or the records are read after a start of
 *  VibeSpace, or the disk does not answer (src/server/browser-key.js ASK_AGAIN, the same three: test-browser-new-profile). */
export const NOT_READY_WHYS = Object.freeze(['kept_reconciling', 'records_reading', 'disk_unanswered']);
/** …in the person's words (主开发 r18282): a restart would end a running turn for nothing. null = another refusal. */
export function notReadyWords(r, name = '', t = (s) => s) {
  return r && r.code === 'no_browser_key' && NOT_READY_WHYS.includes(r.why) ? t('The browser of “{name}” is not ready yet — try again in a moment', { name }) : null;
}
/** A refused pick of a profile for conversation `name` (the picker's toast): those words, else what the server said and what to do about it. */
export function pinRefusalWords(r, name = '', t = (s) => s, label = '') {
  return notReadyWords(r, name, t) || notLetInWords(r, label, t) || (r && r.code === 'groups_unreadable' ? refusalWords({ code: 'TASK_GROUPS_UNREAD' }, t) : null) || (r && r.error ? [r.error, r.remedy].filter(Boolean).join(' — ') : null);
}

/** NOTHING WAS GIVEN, FOR IT WOULD NOT HAVE LET THE CONVERSATION IN (browser-keeper onListRefuses, 主开发 r19400): its Task Group stands under Except, or the paired computer that `label` goes out by leaves it out. By name, and where that is changed · null: another refusal, or none named */
export function notLetInWords(r, label, t = (s) => s) {
  const code = r && r.code;
  if (code === 'excepted' && r.group && r.under === true) return t('This conversation is in a Task Group under “{group}”, which is on the Except list of “{label}”. A yes to one conversation does not lift that, so nothing was changed. Take “{group}” off that list first: Agent browser panel → {label} → Who can use it.', { group: String(r.group), label });
  if (code === 'excepted' && r.group) return t('This conversation is in the Task Group “{group}”, which is on the Except list of “{label}”. A yes to one conversation does not lift that, so nothing was changed. Take the group off that list first: Agent browser panel → {label} → Who can use it.', { group: String(r.group), label });
  if (code === 'excepted') return t('This conversation is itself on the Except list of “{label}”, by a name that a yes does not lift, so nothing was changed. Take it off that list first: Agent browser panel → {label} → Who can use it.', { label });
  if (code === 'exit_not_allowed' && r.computer && r.oldWay === true) return t('The browser of “{label}” that runs now still goes out by {computer}, and that computer does not lend its network to this conversation, so nothing was changed. Stop that browser in the Agent browser panel: from its next start it goes out as the profile says.', { computer: String(r.computer), label });
  if (code === 'exit_not_allowed' && r.computer) return t('“{label}” goes out by {computer}, and that computer does not lend its network to this conversation, so nothing was changed. Who may use its network is set in the Agent browser panel → {label} → Goes out by….', { computer: String(r.computer), label });
  return null;
}
/** A refused save, in the device's words by the server's CODE (the server's sentence is the agent's; the user reads
 *  these). `null` = the caller says the generic "Could not change who can use it" + the server's sentence. */
export function refusalWords(r, t = (s) => s, { max = 64 } = {}) {
  const code = r && r.code;
  const name = (r && r.name) || '';
  switch (code) {
    case 'empty_list': return t('Pick All agents, or at least one conversation or Task Group.');
    case 'no_browser_key': return notReadyWords(r, name, t) || (r && r.why === 'remote' ? t('“{name}” runs on another machine — the Agent browser runs on this machine only', { name }) : t('“{name}” has no browser of its own yet — restart it (Terminate → Resume), then add it', { name }));
    case 'session-gone': return name ? t('"{name}" is not running any more — pick it again when it is', { name }) : t('That conversation is not running any more — pick it again from the list');
    case 'unknown_task': return t('That Task Group no longer exists — pick another one');
    case 'unknown_conversation': return t('That conversation can no longer be added — pick it again from the list');
    case 'too_many': return t('At most {n} conversations and Task Groups', { n: max });
    case 'list-changed': return t('The list changed while this dialog was open (another window, or an agent) — here it is as it is now; nothing was saved');
    case 'except_unnamed': return t('This grant changed while the dialog was open — close it and open it again');   // lane held-except-doors
    case 'TASK_GROUPS_UNREAD': return t("Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.");   // THE STORE HELD UNREAD (lane bl-windows): the page's own words, never the server's English
    default: return null;
  }
}

// ── row B-98ea unit 1, lane A (主开发 r6995; lane hub-loop-stalls): A LINKED VIBESPACE in the who-dialog ──
// ── row B-98ea unit 3 (主开发 r11078 / r11081): ONE CONVERSATION of a linked VibeSpace, by the name THAT instance gave ──
const PEER_RE = /^pl-[0-9a-f]{8}$/, PEER_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/;
const peerName = (x) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
/** the list's linked choices as stored, per link: {all, allow: Map(key → name), leave: Map(key → name)} — «All conversations of ‹B›»,
 *  the ones allowed by name (without All), the ones left out (under All). A conversation's key is that instance's; its name its words. */
export function peerChoicesOf(view) {
  const u = view && view.use && typeof view.use === 'object' ? view.use : null;
  const out = new Map();
  const of = (p) => { if (!out.has(p)) out.set(p, { all: false, allow: new Map(), leave: new Map() }); return out.get(p); };
  for (const w of u && Array.isArray(u.who) ? u.who : []) {
    if (!w || w.kind !== 'peer' || !PEER_RE.test(String(w.peer || ''))) continue;
    if (w.of === 'everyone') of(String(w.peer)).all = true;
    else if (w.of === 'conversation' && PEER_KEY_RE.test(String(w.key || ''))) of(String(w.peer)).allow.set(String(w.key), peerName(w.name));
  }
  for (const w of u && Array.isArray(u.except) ? u.except : []) {
    if (!w || w.kind !== 'peer' || w.of !== 'conversation' || !PEER_RE.test(String(w.peer || '')) || !PEER_KEY_RE.test(String(w.key || ''))) continue;
    of(String(w.peer)).leave.set(String(w.key), peerName(w.name));
  }
  return out;
}
/** row B-3bb4: ONE LINK'S CHOICES, READ AGAIN after a Save of which a half stands, tick by tick, each { all, allow: [{key, name}], leave: [{key, name}] }: what the form before this one held otherwise than it had read it, or than that
 *  Save sent it, is as it held it; the rest is as it stands now (a conversation taken away on another device meanwhile stays away) */
export function peerAgain(read, sent, mine, now) {
  const own = [read, sent], has = (c, f, k) => c[f].some((x) => x.key === k), all = own.some((p) => !!p.all !== !!mine.all) ? mine.all : now.all;
  const list = (f) => [...new Map([...now[f], ...mine[f]].map((x) => [x.key, x])).values()].filter(({ key: k }) => has(own.some((p) => has(p, f, k) !== has(mine, f, k)) ? mine : now, f, k));
  return { all: !!all, allow: list('allow'), leave: list('leave') };
}
/** THE ROWS of one link's section under «All conversations of ‹B›» — each conversation that ASKED (the link's asked list, newest first)
 *  and each one the list names that is not on it now («not asking now»); nothing else (no roster: names come only with asks). Each row:
 *  {key, name, state: 'asker'|'refused'|'stored'|'dead'|'nobox', box, words} — `name` is that instance's own words (drawn as TEXT by the
 *  caller), `words` this side's line about it; `box` false for a conversation with no lasting id there yet (a «webui:» key) */
export function peerRowsOf(link, choice, { t = (s, p) => s, when = () => '' } = {}) {
  const b = peerName(link && link.name) || t('a linked VibeSpace');
  const c = choice || { all: false, allow: new Map(), leave: new Map() };
  const rows = [], seen = new Set();
  for (const e of link && Array.isArray(link.asked) ? link.asked : []) {
    const key = String(e && e.key || '');
    if (!PEER_KEY_RE.test(key) || seen.has(key)) continue;
    seen.add(key);
    const name = peerName(e.name) || peerName(c.allow.get(key) || c.leave.get(key)) || t('a conversation with no name');
    if (/^webui:/.test(key)) { rows.push({ key, name, state: 'nobox', box: false, words: t('has no lasting id on {b} yet; it can be chosen once it asks again', { b }) }); continue; }
    const asked = t('as {b} reports it · asked {when}', { b, when: when(Number(e.last) || 0) });
    // unit 3 R3 + r11280 H3: THE DEAD ROW says whose word it is and EXACTLY what is enforced — a leave-out and an allow hold for the id they
    // name, never for a copy: under «All» the copy's new id comes in (leave ITS row out to keep it out); an allow by name no longer admits it
    // r11305: the sentence FOLLOWS THE STATE — once the owner has left the new id out too, it says so (never the advice it already took)
    if (e.dead && e.dead.now) {
      const now = !c.all ? t('now asks under a new id on {b} (the conversation was resumed as a copy); this tick no longer admits it', { b })
        : c.leave.has(String(e.dead.now)) ? t('now asks under a new id on {b} (the conversation was resumed as a copy); its new id is left out too', { b })
          : t('now asks under a new id on {b} (the conversation was resumed as a copy); its new id comes in under «All conversations of {b}»: leave its row out to keep it out', { b });
      rows.push({ key, name, state: 'dead', box: true, words: asked + ' · ' + now }); continue;
    }
    // r11280 H3: the copy's own row is an ORDINARY row with its box — and ONE LINE MORE when ‹B› reports it a copy of a conversation left out
    // here (‹B›'s word, for the owner's eyes; it decides nothing)
    const src = c.all && Array.isArray(e.from) ? e.from.map(String).find((f) => c.leave.has(f)) : null;
    const srcName = src ? (peerName(c.leave.get(src)) || peerName(((link.asked || []).find((x) => x && String(x.key) === src) || {}).name) || t('a conversation with no name')) : '';
    const more = src ? { more: t('as {b} reports it, a copy of {name}, which is left out', { b, name: srcName }) } : {};
    rows.push(e.verdict === 'refused' ? { key, name, state: 'refused', box: true, words: asked + ' · ' + t('its last ask was refused'), ...more } : { key, name, state: 'asker', box: true, words: asked, ...more });
  }
  for (const [key, n] of [...c.allow, ...c.leave]) {
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ key, name: peerName(n) || t('a conversation with no name'), state: 'stored', box: true, words: t('as {b} reported it · not asking now', { b }) });
  }
  // unit 3 R2: TWO ROWS OF ONE NAME are told apart — each such row shows a short tail of its key, as text (only then: a person reads no id
  // where the name is enough)
  const byName = new Map(); for (const r of rows) byName.set(r.name, (byName.get(r.name) || 0) + 1);
  for (const r of rows) if (byName.get(r.name) > 1) r.words += ' · ' + t('id …{tail}', { tail: String(r.key).slice(-6) });
  return rows;
}
/** the PATCH's use with the linked choices beside the picker's rows: per link {all, allow:[{key, name}], leave:[{key, name}]} — All ticked ⇒
 *  «All conversations of ‹B›» and its left-out ones as exceptions; else each one allowed by name. (Only links ticked ⇒ a list of them.) */
export function withPeerChoices(use, choices) {
  const who = [], except = [];
  for (const [peer, c] of choices instanceof Map ? choices : new Map()) {
    if (!PEER_RE.test(String(peer)) || !c) continue;
    if (c.all) { who.push({ kind: 'peer', peer, of: 'everyone' }); for (const x of c.leave || []) except.push({ kind: 'peer', peer, of: 'conversation', key: x.key, ...(x.name ? { name: x.name } : {}) }); }
    else for (const x of c.allow || []) who.push({ kind: 'peer', peer, of: 'conversation', key: x.key, ...(x.name ? { name: x.name } : {}) });
  }
  if (!who.length && !except.length) return use;
  const base = use || { mode: 'only', who: [] };
  return { ...base, who: [...(Array.isArray(base.who) ? base.who : []), ...who], ...(except.length || Array.isArray(base.except) ? { except: [...(Array.isArray(base.except) ? base.except : []), ...except] } : {}) };
}
/** the stored linked exceptions this Save takes away — each NAMED by its principal key (the writer refuses an unnamed drop: «除了» leaves by
 *  name only) */
export function peerExceptRemoved(atOpen, choices) {
  const out = [];
  for (const [peer, c] of atOpen instanceof Map ? atOpen : new Map()) {
    const now = choices instanceof Map ? choices.get(peer) : null;
    const kept = new Set(now && now.all ? (now.leave || []).map((x) => x.key) : []);
    for (const key of c.leave.keys()) if (!kept.has(key)) out.push(`peer:${peer}:conversation:${key}`);
  }
  return out;
}
/** THE SENTENCE a person reads before Save when a linked VibeSpace is ticked (one text for every form of the grant; 主开发 r6995 (4):
 *  the download is said, never capped; 主开发 r7819: WHAT THE TICK GIVES said first — that VibeSpace's agents drive this browser on
 *  this machine, open what this machine can reach, its own network too, and read what the pages show) — `name` is the linked VibeSpace's OWN name (drawn escaped by the caller) */
export function peerHandOverSentence(name, t = (s, p) => s) {
  return t('Agents of {name} drive this browser on this machine: those agents can open any address this machine can reach, its own network too, and read what its pages show. Those agents see this profile’s pages as signed in here and can act on those sites as that person. This profile’s cookies, saved logins, passkeys and folder stay on this machine. A page there can leave downloaded files in that profile’s download folder on this computer, with no size limit. Use a profile made for this, never one signed in to this VibeSpace. What is done on those sites stays done after the untick, and it can create access there that the untick does not end. {name} says which conversation asks; this VibeSpace cannot check it. Untick at any time; the tab closes at once.', { name });
}
/** a mint's refusal in this side's words (the code is the server's) */
export function mintRefusalWords(r, t = (s) => s) {
  const c = r && r.code;
  if (c === 'no_address') return t('This VibeSpace has no address another VibeSpace can reach — set one first');
  if (c === 'open_instance') return t('Turn sign-in on first: a VibeSpace with no sign-in cannot be linked');
  if (c === 'too_many_codes') return t('At most 8 codes can wait at once — use one or let one expire first');
  if (c === 'bad_name') return t('Type the name the other VibeSpace will see for this one first (at most 64 characters)');   // 主开发 r7319 M5
  return t('The code could not be made') + (r && r.error ? ` — ${String(r.error).slice(0, 120)}` : '');
}
