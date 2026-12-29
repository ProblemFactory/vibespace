// THE PATH FIELD (lane path-field — L1 of the New Session train; the owner accepted POC v2.2 on 2026-10-23 「没啥问题」).
// ONE component at EVERY door where a person types a folder (New Session, the Task Group panel, the mounts dialog, the
// app launcher, the Files path bar, the first chat, the session palette's /path) — it replaces setupDirAutocomplete.
// The contract the other lanes embed is frozen:
//   pathField(input, { bases, groupsOf, host, kind: 'folder'|'file', onCommit, name, onState, create, createWhen, picker,
//                      chips, id, suggests }) → { el, input, value, verdict, commit, set(text, { commit, how, by }), refresh, open, close, ensure, destroy,
//                      setDerived }
// ADDED (lane new-session-group-folder-link — additive, nothing renamed): `pf.setDerived(text, { note, commit = false })`
//   fills the field FOR the door (a value derived from something else — New Session: the first picked Task Group's folder)
//   without counting as the person's: the line says where it came from (`= ~/work/x（来自任务组「X」）`), and `info.derived`
//   is true while that text stands untouched (typing, a pick, a chip, the picker or `set()` end it). A groupsOf row may
//   carry `chips: () => [{ path, tip, color }]`, the door's own chips for that group (default: its folders + its notes).
//   `chips: true` paints on `refresh()` (never at construction — no fetch while the page boots); the 由名字 chips
//   (PURE nameChips) lead the row, 新建 only for a folder the machine was asked about and does not have.
// What every door gets (PURE src/path-candidates.js decides what to offer; this file only shows it and says it):
//   · grouped candidates with reason chips — ① the Task Groups' folders (one absent on the chosen machine greyed «not on
//     <machine> · create?», never dropped) ② 由名字 <group folder>/<name> per selected group + ~/<name> ③ recent folders with
//     counts ④ the listing / the whole-path fuzzy hits with their rule chips ⑤ mounts; computed FOR THE MACHINE chosen
//     (GET /api/dir-complete here, /api/hosts/:id/dir-complete there — the same listing slice)
//   · the greyed resolution line (= <path> · relative to <base>; «N places have this» with every one pressable)
//   · keys ↑↓ Enter Tab Esc (Tab completes INTO a folder), IME-safe (a composing key is never taken; the input is never
//     re-rendered), the list never pops by itself (a press, typing, ↓ or a Tab INTO the field opens it)
//   · BLUR COMMITS: leaving the field (or Enter) makes a value that resolves take effect; one that does not keeps its text
//     and says 「未生效：…」 — never dropped silently; the commit waits past pointer-up so a re-render never eats the click
//   · «Does not exist — create it?» with the door's tick (a 新建 row picked IS that consent); its parent missing ⇒ said; THE TICK
//     BELONGS TO THE PATH IT WAS GIVEN FOR (B-f3a1, PURE tickHolds): the text moved by any road ⇒ it is gone, the person asked again
//   · the folder button → THE PICKER (a dialog over the dialog): home + mounts as a tree with the groups' folders pinned
//     and badges, a preview with files / sizes / dates, the same fuzzy search, «New folder» inline, «Choose this folder»;
//     it remembers its last folder per field
//   · never offered unasked: the instance's own checkout, its data dir, dot-folders (typed explicitly they still resolve)
import { t } from './i18n.js';
import { escHtml, fetchJson, createModalShell, onOutsidePress, pressToken, showToast } from './utils.js';
import { nameOrGone } from './plain-words.js'; // lane ui-plain-words M2a: a machine by its name, never its id
import { ownFloat } from './form-yield.js'; // PURE (lane dialog-yield r3): the floated list is the form's — a press on it keeps the form's keys
import { FILE_ICONS, UI_ICONS } from './icons.js';
import { getFileIcon } from './file-types.js';
import { imeOwnsKey } from './chat-enter-keys.js';
import { personInput, personPut } from './person-input.js'; // B-b589: a browser's fill never becomes a person's act
import { folderChips } from '../day-one.js';
import { loadHomeFolders, paintFolderChips } from './folder-chips.js';
// B-08d5 (the coordinator's ruling 2026-11-19 22:19Z): the field's ask-and-answer logic is a PURE MODEL — this file turns what happens into
// its events and performs its effects; no verdict is decided here
import { init as pfInit, step as pfStep, view as pfView, keyOf, textOf as keyText, homeReader, askedOf, lateOf, replyKind, UNSETTLED, tickKey, tickHolds, valueFor, valueAtAfter, gateInit, gateStep } from '../path-field-model.js';
import { rankCandidates, groupOn, mergeListing, missingVerdict, isExcludedPath, toTilde, fromTilde, parentOf, baseName, under as liesUnder, joinPath, HOST_ROW, nameChips, textCandidates, isPathText } from '../path-candidates.js';

const DEBOUNCE_MS = 110;
const RECENT_TTL_MS = 30e3;
const TAB_OPENS_MS = 400;
const PROBE_MS = 250;   // the 由名字 chips ask about their folders once the name rests this long
/** The chips row in SECTIONS, each a line with its label pinned left (lane new-session-layout-v3-build — the v3 design:
 *  任务组的文件夹 / 由名字 / the person's own folders; on the phone each line scrolls sideways). Only the grouping: the chips,
 *  their order inside a section and their presses are the painters' own. */
const CHIP_SECTIONS = [['group', 'Task Group folders'], ['name', 'From the name'], ['own', 'Your folders']];
function sectionChips(el) {
  const chips = [...el.querySelectorAll(':scope > .cwd-recent-chip')];
  if (!chips.length) return;
  const sec = (c) => (c.dataset.kind === 'task' ? 'group' : c.dataset.kind === 'name' ? 'name' : 'own');
  el.replaceChildren(...CHIP_SECTIONS.map(([k, label]) => {
    const items = chips.filter((c) => sec(c) === k);
    if (!items.length) return null;
    const line = document.createElement('div'); line.className = 'pf-chipline'; line.dataset.sec = k;
    const lab = document.createElement('span'); lab.className = 'pf-chipk'; lab.textContent = t(label);
    line.append(lab, ...items);
    return line;
  }).filter(Boolean));
}

/* ── THE PAGE'S ONE GATE (B-f3a1's remainder; ruled r1279): every folder check any field of the page sends — its own ask, the picker's,
   the picker tree's, the chips' probe, the palette's — passes PURE gateStep (src/path-field-model.js): ONE count for the page, at most
   PAGE_ASKS (4) in flight, one of them kept for a person's asks; a person's own first, then a door's, the late (facts still coming) last;
   a queued ask its asker superseded or aborted leaves unsent (it answers null, as an aborted fetch does); a late one whose field's text
   moved before it starts is dropped unsent (`stillWanted`) ── */
let GATE = gateInit();
const GATE_RUNS = new Map();   // id → { run, done } — queued (not yet started) asks only
let gateSeq = 0;
const GATE_DROPPED = Object.freeze({ dropped: true });   // what a late ask dropped unsent answers — not a reply, never merged
const gateFire = (ev) => {
  const r = gateStep(GATE, ev); GATE = r.gate;
  for (const id of r.dropped) { const g = GATE_RUNS.get(id); GATE_RUNS.delete(id); if (g) g.done(null); }
  for (const id of r.start) { const g = GATE_RUNS.get(id); GATE_RUNS.delete(id); if (g) g.run(); }
};
/** fetchJson through the page's gate: `field` = the asker's own id (a newer ask with the same id supersedes a queued one), `by` = 'person' |
 *  'door' | 'late', `stillWanted` = checked when the gate starts it (false: dropped unsent, its slot back at once) */
function gatedFetch(url, opts = {}, { field = '', by = 'door', stillWanted = null } = {}) {
  return new Promise((resolve) => {
    const sig = opts.signal;
    if (sig && sig.aborted) { resolve(null); return; }
    const id = ++gateSeq;
    const done = (d) => { resolve(d); };
    const run = () => {
      if (stillWanted && !stillWanted()) { gateFire({ type: 'done', id }); done(GATE_DROPPED); return; }   // dropped unsent: NO reply (never «the machine did not answer»)
      fetchJson(url, opts).then((d) => { gateFire({ type: 'done', id }); done(d); }, () => { gateFire({ type: 'done', id }); done(null); });
    };
    GATE_RUNS.set(id, { run, done });
    if (sig) sig.addEventListener('abort', () => { if (GATE_RUNS.has(id)) gateFire({ type: 'drop', id }); }, { once: true });
    gateFire({ type: 'want', id, field: String(field), by });
  });
}

/* ── the machines as far as the fields have seen them (shared by every field of the page) ── */
const WORLD = new Map(); // hostKey ('' = here) → { L, self, recent, error, unreachable }
const hostKey = (h) => (!h || h === 'local' ? '' : String(h));
const world = (hk) => {
  if (!WORLD.has(hk)) WORLD.set(hk, { L: { home: hk ? '' : LOCAL.home, machine: hk || null, dirs: {}, links: {}, localized: {}, mounts: [], nondirs: {} }, self: null, recent: null, error: '' });
  return WORLD.get(hk);
};
/* r4184 — THE ROWS THE PAGE DRAWS FOLLOW EVERY MERGED REPLY's FACTS: every write of a machine's listing moves its world's revision, and
   each field's rows memo reads it (keyed on the folders' COUNT, a quiet reply that only added a listed kid's git drew the old rows) */
const moved = (W) => { W.rev = (W.rev || 0) + 1; };
const mergeInto = (W, listing) => { mergeListing(W.L, listing); moved(W); };
const LOCAL = { home: '' };
/* this machine's home, read through the model's PURE homeReader (LAW 2: a failed read is read again, bounded) */
const HOME_READ = homeReader(() => fetchJson('/api/home'));
/* this machine's home: the app's own answer when it has one (app.js reads /api/home at boot), else asked — lazily, on the field's
   first question, never while the page boots (a field is built during the app's init); a failed read is asked again (LAW 2) */
function localHome() {
  if (!LOCAL.home && window.app?._localHome) { LOCAL.home = window.app._localHome; const W = WORLD.get(''); if (W && !W.L.home) W.L.home = LOCAL.home; }
  if (LOCAL.home) return Promise.resolve(LOCAL.home);
  return HOME_READ().then((home) => { if (home && !LOCAL.home) { LOCAL.home = home; const W = WORLD.get(''); if (W && !W.L.home) W.L.home = home; } return LOCAL.home; });
}
const stripSlash = (p) => { const s = String(p || '').trim(); return s.length > 1 ? s.replace(/\/+$/, '') : s; };
/* a machine's NAME for the words (my-mac, never its id): GET /api/hosts once, else the page's host picker. Until the list
   answers it is «这台机器»; a machine the list does not hold is «一台已不在列表中的机器» (lane ui-plain-words storage-4: the
   field said «在 host-dial-build-box-01 上找：» — the first paint ran before the list came, and the id was the fallback) */
const HOSTS = { names: null, p: null };
const hostNamesLoaded = () => {
  // the B-f276 remainder's cure (met with ui-plain-words storage-4's helper): a HELD list (`unread`) is not kept as the names —
  // asked again at a name 30 s later
  if (!HOSTS.names && !HOSTS.p && !(Date.now() - (HOSTS.heldAt || 0) < 30000)) HOSTS.p = fetchJson('/api/hosts').then((d) => { if (d && d.unread) { HOSTS.heldAt = Date.now(); HOSTS.p = null; return; } HOSTS.names = Object.fromEntries(((d && d.hosts) || []).map((h) => [h.id, h.name])); }, () => { HOSTS.p = null; });
  return HOSTS.names ? Promise.resolve() : HOSTS.p || Promise.resolve();
};
const hostName = (hk) => {
  if (!hk) return '';
  if (hk === 'none') return t('the machine you pick above'); // lane ui-plain-words storage-3: a mount dialog before its machine is picked asks /api/hosts/none/…
  hostNamesLoaded();
  if (HOSTS.names && HOSTS.names[hk]) return HOSTS.names[hk];
  const o = [...document.querySelectorAll('select[id*="host"] option')].find((x) => x.value === hk);
  const picked = o && o.textContent.replace(/\s*\(.*\)\s*$/, '').trim();
  if (picked && picked !== hk) return picked;
  return HOSTS.names ? nameOrGone('machine', hk, '') : t('the machine');
};
/* a paired machine the hub could not reach (lane hub-dies-dead-ssh-host): the server refuses it BY NAME before anything
   spawns (`unreachable` in the answer, kept a minute there) — the field says so in its own line and offers nothing there */
const unreachableWords = (hk) => t('{host} cannot be reached — use a path on this machine or try again later', { host: hostName(hk) });

/* ── the pointer: a commit waits until the press is over (a re-render under the pointer eats the click) ── */
let pointerIsDown = false; const afterUp = []; let lastTabAt = 0; let installed = false;
function installDocListeners() {
  if (installed) return; installed = true;
  document.addEventListener('pointerdown', () => { pointerIsDown = true; }, true);
  const up = () => { if (!pointerIsDown) return; pointerIsDown = false; setTimeout(() => { for (const fn of afterUp.splice(0)) { try { fn(); } catch { } } }, 0); };
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Tab') lastTabAt = Date.now(); }, true);
}
const afterPointer = (fn) => { if (pointerIsDown) afterUp.push(fn); else fn(); };

/* ── words (every key a literal: zh / ja tables) ── */
const whenWords = (ms) => {
  if (!ms) return '';
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (m < 1) return t('just now');
  if (m < 60) return t('{n} min ago', { n: m });
  const h = Math.round(m / 60);
  if (h < 24) return t('{n} h ago', { n: h });
  const d = Math.round(h / 24);
  if (d === 1) return t('yesterday');
  return d < 14 ? t('{n} days ago', { n: d }) : new Date(ms).toISOString().slice(0, 10);
};
const baseWord = (b) => (b === 'abs' ? t('absolute path') : b === 'home' ? t('home') : String(b || ''));
function secTitle(s) {
  const p = s.title.params || {};
  if (s.sec === 1) return t('① Task Group folders');
  if (s.sec === 2) return p.word ? t('② From the word you typed (the session name is empty)') : t('② From the name');
  if (s.sec === 3) return t('③ Recent');
  if (s.sec === 4) return p.files ? t('④ Folders · files') : t('④ Folders');
  return t('⑤ Mounts');
}
function onWords(p) { return !p.host || !p.on ? '' : p.on === 'declared' ? ' · ' + t('declared for {host}', { host: p.host }) : ' · ' + t('on {host}', { host: p.host }); }
function chipText(c) {
  const p = c.params || {};
  switch (c.key) {
    case 'group': return t('Task Group · {group}', { group: p.group }) + onWords(p);
    case 'notes': return t('Shared notes · {group}', { group: p.group }) + onWords(p);
    case 'in-group': return t('In Task Group «{group}»', { group: p.group });
    case 'recent': return (p.count === 1 ? t('1 session') : t('{n} sessions', { n: p.count })) + (p.when ? ' · ' + p.when : '');
    case 'mount': return t('Mount · {mount}', { mount: p.mount });
    case 'file': return t('File · {size}', { size: p.size }) + (p.relative ? ' · ' + t('relative to {base}', { base: p.relative }) : '');
    case 'inside': return t('Inside');
    case 'name-same': return t('Same-name folder');
    case 'name-group': return t('Task Group «{group}»', { group: p.group });
    case 'name-home': return p.host ? t('{host} home', { host: p.host }) : t('Home');
    case 'unchecked': return t('A link to {target} — not checked', { target: p.target }) + (p.relative ? ' · ' + t('relative to {base}', { base: p.relative }) : '');   // B-99b9 (主开发 r880 / r949): another machine's link, never tested — never «Folder»
    default: return p.relative ? t('Folder · relative to {base}', { base: p.relative }) : t('Folder');
  }
}
const ruleText = (r) => ({ segment: t('Segment prefix'), subseq: t('Subsequence'), token: t('Word match'), prefix: t('Same start'), list: t('Listing') })[r] || '';
function whyText(w) {
  const p = w.params || {};
  switch (w.key) {
    case 'seg-start': return t('{tok} → the start of {seg}', p);
    case 'seg-word': return t('{tok} → the word {word} in {seg}', p);
    case 'seg-initials': return t('{tok} → the initials of {seg}', p);
    case 'alias': return t('{tok} → the alias «{alias}»', p);
    case 'subseq': return t('the letters of {tok} appear in order in the path', p);
    case 'in-path': return t('{tok} is in the path', p);
    case 'in-alias': return t('{tok} is in the alias «{alias}»', p);
    case 'name-group': return p.word ? t('Task Group «{group}» folder + the word you typed', p) : t('Task Group «{group}» folder + the name', p);
    case 'name-home': return p.word ? t('home + the word you typed') : t('home + the name');
    case 'name-same': return t('A folder of that name already exists');
    case 'absent': return t('Not on {host} · create?', p);
    case 'unsaid': return t('{host} did not answer for it', p);
    case 'held': return t('{host} was slow to answer — this folder is not asked for a while', p);   // B-99b9 (r949): a probe the HELD rest did not ask — said, never «did not answer»
    default: return '';
  }
}
// B-99b9 (主开发 r949 MUST 1): THE DRAWN ROW — its icon (an unchecked link is drawn as a LINK, never as a folder; the picker's rows
// too) and its tooltip (the path, then what the row is: an unchecked link's own words, else its why)
const rowIcon = (r) => (r.file ? getFileIcon(baseName(r.path)) : r.unchecked ? UI_ICONS.link : r.mount ? UI_ICONS.connect : FILE_ICONS.folder);
const rowTip = (r) => r.path + (r.unchecked ? '\n' + chipText(r.chip) : r.why && !Array.isArray(r.why) ? '\n' + whyText(r.why) : '');
// B-99b9: what a list that did not finish says, ONE place for the empty list and the hint under the field — the machine's rest HELD
// first, then the typed folders past the cap, then the unread, then the late; `last` when it finished
const rowsWords = (R, last) => (R.held ? t('Suggestions from this machine are held for a while — it was slow to list them; the folder you type still works') : R.capped ? t('Only the first {n} folders this text names were asked', { n: String(R.capped) })
  : R.unread ? t('Some folders here could not be read — the machine did not answer for them') : R.late ? t('Still looking — this machine has not finished') : last);
function aliasText(a) {
  const k = a.from && a.from.key;
  if (k === 'group-name') return t('Task Group name «{alias}»', { alias: a.text });
  if (k === 'os-name') return t('Alias «{alias}» · the system’s display name', { alias: a.text });
  return t('Alias «{alias}» · link {link}', { alias: a.text, link: (a.from && a.from.params && a.from.params.link) || '' });
}
const boostText = (b) => ({ recent: t('recent +{n}', b.params), group: t('Task Group +{n}', b.params), missing: t('does not exist yet {n}', b.params), 'word-new': t('made from the typed word — never ahead of a folder that is there') })[b.key] || '';
function dirWords(L, p) {
  const y = L.dirs[p] || {};
  const kids = (y.kids || []).length;
  const parts = [];
  if (kids) parts.push(kids === 1 ? t('1 folder') : t('{n} folders', { n: kids }));
  if (y.fileCount) parts.push(y.fileCount === 1 ? t('1 file') : t('{n} files', { n: y.fileCount + (y.more ? '+' : '') }));
  if (y.mtime) parts.push(t('changed {when}', { when: whenWords(y.mtime) }));
  return parts.length ? parts.join(' · ') : (y.kids ? t('empty folder') : '');
}
const sizeWords = (n) => { const b = Number(n) || 0; return b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB` : b < 1073741824 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1073741824).toFixed(1)} GB`; };
const hl = (p, idx) => {
  if (!idx || !idx.length) return escHtml(p);
  const set = new Set(idx); let o = '';
  for (let k = 0; k < p.length; k++) o += set.has(k) ? `<span class="pf-match">${escHtml(p[k])}</span>` : escHtml(p[k]);
  return o;
};
const isPhone = () => !!(window.app?.isMobile);

/** The person's Task Groups as a field takes them: the SELECTED ones in selection order (`selected: true` — their folders
 *  lead the bases and give the 由名字 rows), else every group that is not archived (`selected: false` — offered, no bases).
 *  Every door's default `groupsOf` (the candidates come from the person's own groups). */
export function appGroups(selectedIds = []) {
  const sb = window.app?.sidebar; if (!sb) return [];
  const mk = (tg, selected) => ({ id: tg.id, name: tg.title || tg.name || '', color: sb.getTaskColor?.(tg) || '', folders: sb._folderPaths?.(tg) || [], context: tg.contextDir || null, selected });
  const sel = (selectedIds || []).map((id) => sb._taskById?.(id)).filter(Boolean);   // row B-8ff7: the picked ones stand in the order picked, so the board's order is not asked for them
  return sel.length ? sel.map((tg) => mk(tg, true)) : (sb._taskBoardOrder?.() || []).filter((tg) => tg && !tg.archived).map((tg) => mk(tg, false));
}

/** The recent folders of THIS machine: counted over the conversations the page knows, the newest twenty → [{ path, count, last }]. Kept by the list they
 *  were read from (row B-8ff7: the field asks for them some fifteen times for one letter; a merge makes a new list); how long ago is said anew at each ask */
const RECENTS = new WeakMap();
function recentHere(list) {
  if (!Array.isArray(list)) return [];
  let r = RECENTS.get(list);
  if (!r || r.n !== list.length || r.home !== LOCAL.home) {
    const by = new Map();
    for (const s of list) {
      if (!s || !s.cwd || s.host) continue;
      const c = by.get(s.cwd) || { path: toTilde(LOCAL.home, s.cwd), count: 0, last: 0 };
      c.count++; const at = Number(s.startedAt || s.lastActivity || 0); if (at > c.last) c.last = at; by.set(s.cwd, c);
    }
    RECENTS.set(list, r = { n: list.length, home: LOCAL.home, rows: [...by.values()].sort((a, b) => b.last - a.last).slice(0, 20) });
  }
  return r.rows;
}

/**
 * THE PATH FIELD. `input` = a text input already in (or about to join) the DOM; the field wraps it in place.
 * See the header and CONTRACT.md for every option; all functions are re-read on every query.
 */
let pickerSeq = 0;   // lane dialog-yield r4: each field instance mints its picker's key
export function pathField(input, opts = {}) {
  installDocListeners();
  const o = { bases: () => [], groupsOf: () => appGroups([]), host: () => null, kind: 'folder', onCommit: null, name: null, onState: null, create: undefined, createWhen: '', picker: true, chips: false, id: '', ...opts };
  const kind = o.kind === 'file' ? 'file' : 'folder';
  const createMode = o.create === 'never' || o.create === 'ask' ? o.create : (kind === 'folder' ? 'ask' : 'never');
  const fid = o.id || input.id || 'path-field';
  // THE PICKER'S SUBJECT IS THIS FIELD INSTANCE (lane dialog-yield r4): `fid` names the field's KIND (its remembered node), and
  // every Task Detail context row passes 'task-context-row' — keyed by it, Browse… on row B raised row A's picker and the pick
  // overwrote row A (the mount forms' 'mounts:<key>' fields the same). Two fields, two pickers (`beside`); the same field's
  // Browse… again raises its own.
  const pickKey = `${fid}#${++pickerSeq}`;
  const call = (fn, dflt) => { try { const v = typeof fn === 'function' ? fn() : fn; return v == null ? dflt : v; } catch { return dflt; } };
  const st = { open: false, active: -1, err: '', errBest: '', tick: false, tickKey: '', flash: false, committed: null, valueAt: null, seq: 0, pctl: null, ctl: null, ctls: new Map(), trace: [], timer: null, verdict: null, destroyed: false, chipsAt: '', derived: null, probeTimer: null };

  /* ── DOM ── */
  const wrap = document.createElement('div');
  wrap.className = 'path-field';
  wrap.dataset.state = 'empty';
  const row = document.createElement('div'); row.className = 'pf-row';
  const under = document.createElement('div'); under.className = 'pf-under'; under.setAttribute('role', 'status'); under.setAttribute('aria-live', 'polite');
  const list = document.createElement('div'); list.className = 'pf-list'; list.setAttribute('role', 'listbox'); list.hidden = true; list.id = `pf-list-${fid}-${Math.random().toString(36).slice(2, 7)}`;
  if (input.parentNode) input.parentNode.insertBefore(wrap, input);
  row.appendChild(input);
  let pickBtn = null;
  if (o.picker !== false) {
    pickBtn = document.createElement('button');
    pickBtn.type = 'button'; pickBtn.className = 'pf-pick';
    pickBtn.innerHTML = FILE_ICONS.folder;
    pickBtn.title = kind === 'file' ? t('Pick a file or folder…') : t('Pick a folder…');
    pickBtn.setAttribute('aria-label', pickBtn.title);
    row.appendChild(pickBtn);
  }
  wrap.append(row, under);
  let chipsEl = null;
  if (o.chips) {
    chipsEl = wrap.closest('label, .form-row, .field')?.querySelector('.cwd-recent') || null;
    if (!chipsEl) { chipsEl = document.createElement('div'); chipsEl.className = 'cwd-recent pf-chips'; }
    wrap.appendChild(chipsEl);
  }
  input.setAttribute('autocomplete', 'off');
  personInput(input);   // B-b589: the «not a sign-in» marks; leaving the field commits only what a person put there (a fill stays, uncommitted)
  input.setAttribute('spellcheck', 'false');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', list.id);
  input.classList.add('pf-input');

  /* ── what the field knows now ── */
  const hk = () => hostKey(call(o.host, null));
  const textNow = () => input.value.trim();
  function groupsNow() {
    const home = LOCAL.home;
    return (call(o.groupsOf, []) || []).filter(Boolean).map((g) => ({
      id: g.id, name: String(g.name || g.title || ''), color: g.color || '', selected: !!g.selected,
      folders: (g.folders || []).map((f) => (typeof f === 'string' ? f : f && f.path)).filter(Boolean).map((f) => (HOST_ROW.test(f) ? f : toTilde(home, stripSlash(f)))),
      context: g.context ? toTilde(home, stripSlash(g.context)) : null,
      chips: typeof g.chips === 'function' ? g.chips : null,
    }));
  }
  const knownAbsent = (W, p) => {
    const L = W.L; if (L.dirs[p]) return false;
    if (W.asked && W.asked.has(p)) return true;   // asked, and not answered as a folder
    const up = L.dirs[parentOf(p)];
    return !!(up && Array.isArray(up.kids) && !up.more && !up.kids.includes(baseName(p)));   // (B-0f3d: a listing cut at its 400 entries decides no absence)
  };
  function inputsNow() {
    const h = hk(); const W = world(h); const L = W.L;
    if (!LOCAL.home && window.app?._localHome) LOCAL.home = window.app._localHome;
    if (!h && !L.home && LOCAL.home) L.home = LOCAL.home;
    // B-d833 (r156): on a paired machine a group folder is ABSENT only once that machine answered for it (asked and not a folder, or its
    // parent listed in full — knownAbsent); until then it is UNKNOWN: a plain row, never «does not exist»
    const view = groupsNow().map((g) => { const v = groupOn(g, L); if (!h || !v.absent || !v.absent.length) return v; const known = v.absent.filter((f) => knownAbsent(W, f)); return { ...v, absent: known, unknown: v.absent.filter((f) => !known.includes(f)) }; });
    // (r174, the (b) law) an unknown folder the machine was ASKED for and did not answer is said by its name («my-mac did not answer for it»)
    for (const v of view) if (v.unknown && v.unknown.length) v.unsaid = v.unknown.filter((f) => !!(W.unsaid && W.unsaid.has(f)));
    for (const v of view) if (v.unknown && v.unknown.length) v.held = v.unknown.filter((f) => !(v.unsaid || []).includes(f) && !!(W.heldP && W.heldP.has(f)));   // B-99b9 (r949): one the HELD rest did not ask
    const bases = [];
    for (const g of view.filter((x) => x.selected)) for (const f of g.folders) bases.push({ path: f, label: t('Task Group «{name}»', { name: g.name }) });
    for (const b of call(o.bases, []) || []) if (b && b.path) bases.push({ path: toTilde(h ? L.home : LOCAL.home, stripSlash(b.path)), label: String(b.label || '') });
    bases.push({ path: '~', label: h ? t('{host} home', { host: hostName(h) }) : t('home') });
    return { bases, groups: view, recent: recentNow(h), listing: L, name: String(call(o.name, '') || ''), machine: h ? hostName(h) : '', files: kind === 'file', self: W.self };
  }
  function recentNow(h) {
    const W = world(h);
    if (!h) return recentHere(window.app?.sidebar?._allSessions).map((r) => ({ path: r.path, count: r.count, when: whenWords(r.last) }));
    if (!W.recent || Date.now() - W.recent.at > RECENT_TTL_MS) {
      if (!W.recent || !W.recent.p) {
        const p = fetchJson(`/api/hosts/${encodeURIComponent(h)}/recent-cwds`).then((d) => {
          W.recent = { at: Date.now(), rows: Array.isArray(d && d.recent) ? d.recent : (d && d.cwds || []).map((c) => ({ path: c, count: 1, last: 0 })), p: null };
          if (d && d.unreachable) W.unreachable = d.unreachable;
          paint(); paintChips(true);
        });
        W.recent = { ...(W.recent || { at: 0, rows: [] }), p };
      }
    }
    const home = W.L.home;
    return ((W.recent && W.recent.rows) || []).map((r) => ({ path: toTilde(home, String(r.path || '').replace(/^[^:]*: /, '')), count: r.count || 1, when: whenWords(r.last) }));
  }
  let memo = { key: '', m: null };
  function model(text = textNow()) {
    const inp = inputsNow();
    const W = world(hk());
    const dead = !!(hk() && W.unreachable); // a machine that cannot be reached is offered nothing (no «not on my-mac» guesses)
    // r4184: keyed on what the rows read, never a count of it — the world's revision (a merged reply's folders, their facts, the groups'
    // absent/unknown/unsaid/held marks and «self» are all written beside a merge), its home (set outside one), the recents by what they
    // say (their own reply re-counts them in place); a group's own fields are the door's (its refresh() clears this memo)
    const key = JSON.stringify([text, hk(), inp.name, inp.groups.map((g) => [g.id, g.selected, g.folders]), inp.bases.map((b) => b.path), W.rev || 0, inp.listing.home, inp.recent.map((r) => [r.path, r.count, r.when]), !!inp.self, dead]);
    if (memo.key !== key) { const m = rankCandidates(text, inp); memo = { key, m: dead ? { ...m, rows: [], sections: [], best: null, nameRows: [] } : m, inp }; }
    // B-d833 (its fourth shape, R-e — the coordinator's ruling 03:24Z): THE ONE RESOLVER. The line, Tab, Enter, the tick and the form's
    // state read the VERDICT IN HAND for (text, machine, bases): the model's answer for the field's key. The page's memory feeds the
    // rows and a resolution's FACTS only — it never states that a folder exists. (Another machine answers through its own rung: B-99b9.)
    const m = memo.m;
    let MM = null; try { MM = M; } catch { MM = null; }   // (the model is built after the first paint's rows)
    if (hk() || !MM) return m;
    const kn = keyNow(text), a = incoming && incoming.key === kn ? incoming : MM.answer, v = a && a.key === kn ? a.verdict : null;   // (a reply being stepped: ITS verdict is the one in hand)
    const bare = !(/^[~/.]/.test(text) || text.includes('/')) || !isPathText(text);   // a bare word, or a spaced text (a search — no verdict is ever asked for it)
    if (v && v.kind === 'exists') {
      const j = inp.bases.findIndex((b) => v.from ? joinPathOf(b.path, text) === v.from : joinPathOf(b.path, text) === v.path);
      return { ...m, resolved: [{ path: v.path, base: /^[~/]/.test(text) ? (text.startsWith('/') ? 'abs' : 'home') : (j >= 0 ? inp.bases[j].label : ''), kind: v.completed ? 'complete' : v.file ? 'file' : 'exact', ...(v.file ? { file: true } : {}), relative: !/^[~/]/.test(text), literal: !!v.literal }], missing: null };
    }
    if (bare && (!v || v.kind === 'absent')) return { ...m, resolved: [], missing: null };   // a bare word that is no folder there: a search
    if (v && v.kind === 'absent') return { ...m, resolved: [], missing: { path: (v.missing && v.missing.path) || (m.missing && m.missing.path) || text, base: (v.missing && v.missing.base) || '', parentExists: v.missing ? !!v.missing.parentExists : null } };
    return { ...m, resolved: [], missing: m.missing || { path: text, base: '' }, held: v || null };   // no verdict in hand (or not answered): nothing resolved
  }
  const basesKey = () => JSON.stringify(inputsNow().bases.map((b) => b.path));
  const keyNow = (text = textNow()) => keyOf(text, hk(), basesKey());
  // B-f3a1: THE TICK BELONGS TO THE PATH IT WAS GIVEN FOR (PURE tickKey / tickHolds) — given WITH the path's key (a relative text's
  // bases in it, an absolute one's not); every read goes through tickNow(), which drops it for good the moment that path is another
  // (back to the same text later: asked again)
  const tickKeyNow = (text = textNow()) => tickKey(text, hk(), basesKey());
  const giveTick = (on, text = textNow()) => { st.tick = !!on; st.tickKey = st.tick ? tickKeyNow(text) : ''; if (!st.tick && st.committed && st.committed.create && st.valueAt) st.valueAt = { ...st.valueAt, voided: true }; };   // B-5736: the consent taken off takes the value back
  const tickNow = () => { if (st.tick && !tickHolds({ on: st.tick, key: st.tickKey }, tickKeyNow())) { st.tick = false; st.tickKey = ''; } return st.tick; };
  const joinPathOf = (b, t) => { try { return textCandidates(t, [{ path: b }])[0] || ''; } catch { return ''; } };
  const abs = (p) => fromTilde(world(hk()).L.home || LOCAL.home, p);
  /* the door's derived text (setDerived), while it stands untouched — its note says where it came from */
  const derivedNow = () => (st.derived && st.derived.text === input.value ? st.derived : null);
  const fromHTML = () => { const d = derivedNow(); return d && d.note ? `<span class="pf-from">${escHtml(d.note)}</span>` : ''; };

  /* ── asking the machine: the MODEL decides (src/path-field-model.js, PURE) — this part turns what happens into its EVENTS and performs
     its EFFECTS (B-08d5, the coordinator's ruling 22:19Z). A1: a field BUILT over a saved text starts with nothing asked ── */
  let M = pfInit(keyNow());
  let incoming = null;   // B-d833 (its fresh read's M1): the reply being stepped — model() reads ITS verdict while the step's env is built
  const T = { soon: null, reask: null, retry: null };
  const waiters = new Map();   // door → its press's promise (B-225c: the model names the doors each outcome answers)
  let doorSeq = 0;
  const rankOf = (text) => { const m = model(text); return { empty: !text, resolved: m.resolved.length > 0, literal: !!(m.resolved[0] && m.resolved[0].literal) || !!hk(), path: m.resolved[0] ? m.resolved[0].path : '', pathLike: /^[~/.]/.test(text) || text.includes('/') || !!m.held, missing: !!m.missing, file: !!(m.missing && (world(hk()).L.nondirs || {})[m.missing.path]) }; };
  const envNow = () => ({ cur: keyNow(), rank: rankOf(textNow()), homeKnown: !!(world(hk()).L.home || (!hk() && LOCAL.home)), unreachable: !!(hk() && world(hk()).unreachable), tick: tickNow(), createMode, folder: kind === 'folder' });
  const answer = (doors, v) => { for (const d of doors || []) { const res = waiters.get(d); if (!res) continue; waiters.delete(d); try { res(v); } catch { } } };
  function fire(ev) {
    if (st.destroyed && ev.type !== 'destroyed') return;
    // a REPLY's own verdict is in hand while the env is built: an owed press is judged on what the machine just said, never on the
    // verdict before it (the step writes the answer only inside itself)
    if (ev.type === 'reply') incoming = { key: ev.key, verdict: ev.verdict || null };
    let env; try { env = envNow(); } finally { incoming = null; }
    const r = pfStep(M, { ...ev, cur: env.cur, now: Date.now(), env });
    M = r.state;
    if (r.effects.some((e) => e.do === 'settle')) st.valueAt = { ...(st.valueAt || {}), voided: true };   // B-5736: a press answered «nothing» — the field's value is nothing too (never an older folder)
    let painted = false;
    for (const e of r.effects) {
      if (e.do === 'ask') sliceAsk(e.key, !!e.press, e.by);
      else if (e.do === 'arm') { clearTimeout(T[e.which]); T[e.which] = setTimeout(() => { T[e.which] = null; fire({ type: 'fired', which: e.which, connected: input.isConnected }); }, e.ms); }
      else if (e.do === 'disarm') { for (const w of e.which === 'all' ? ['soon', 'reask', 'retry'] : [e.which]) { clearTimeout(T[w]); T[w] = null; } }
      else if (e.do === 'abort') st.ctl?.abort?.();
      else if (e.do === 'commit') committed(e);
      else if (e.do === 'settle') answer(e.doors, null);   // nothing committed for those presses (B-225c: never an older path)
      else if (e.do === 'paint') painted = true;
    }
    if (painted && !st.destroyed) {
      const flash = r.effects.some((e) => e.do === 'settle' && e.result === 'refused') && M.err && M.err.why === 'tick';   // «create it?» shown again
      if (flash) st.flash = true;
      paint();
      if (flash) st.flash = false;
    }
  }
  /* the ask's URL (the probes the field needs: the groups' folders, the name rows, the recents, the missing path) */
  function sliceUrl(text, h, press = false, late = false) {
    const inp = inputsNow();
    const m = rankCandidates(text, inp);
    const probe = new Set();
    for (const g of inp.groups) { for (const f of g.folders) probe.add(f); for (const f of g.absent || []) probe.add(f); for (const f of g.unknown || []) probe.add(f); if (g.context) probe.add(g.context); }
    for (const g of groupsNow()) for (const f of g.folders) if (!HOST_ROW.test(f)) probe.add(f);
    for (const n of m.nameRows) probe.add(n.path);
    for (const r of inp.recent.slice(0, 8)) probe.add(r.path);
    if (m.missing) probe.add(m.missing.path);
    const fuzzy = m.mode === 'fuzzy' ? text : '';
    const sent = [...probe].slice(0, 40);   // the probes SENT (only these may be marked asked)
    const qs = `?path=${encodeURIComponent(text)}&bases=${encodeURIComponent(JSON.stringify(inp.bases.map((b) => b.path)))}&probe=${encodeURIComponent(JSON.stringify(sent))}${press ? '&press=1' : ''}${late ? '&late=1' : ''}&q=${encodeURIComponent(fuzzy)}&kind=${kind}`;   // (B-d833: the machine derives every candidate; a PRESS rides `press` — R-i)
    return { url: (h ? `/api/hosts/${encodeURIComponent(h)}/dir-complete` : '/api/dir-complete') + qs, probe: sent, bases: inp.bases };
  }
  /* the field's last replies, bounded (a test reads them: pf.trace()): which machine, its number against the field's current one, how it was
     taken, and the machine's world AFTER it (its home known, how many folders) */
  function traceReply(h, my, d, how) { const W = world(h); st.trace.push({ h: h || null, my, cur: st.seq, how, listing: !!(d && d.listing), home: !!W.L.home, dirs: Object.keys(W.L.dirs || {}).length, at: Date.now() }); if (st.trace.length > 12) st.trace.shift(); }
  function mergeReply(W, h, d, probe, key = null) {
    if (d && d.listing) {
      mergeInto(W, d.listing);
      W.L.machine = h || null;
      if (d.listing.nondirs) Object.assign(W.L.nondirs = W.L.nondirs || {}, d.listing.nondirs); if (d.listing.unchecked) Object.assign(W.L.unchecked = W.L.unchecked || {}, d.listing.unchecked);   // B-99b9
      if (d.self) W.self = d.self;
      // B-0f3d: only the probes SENT and answered in time are marked asked — a late one (a hung mount) is never «known absent» (a 新建
      // chip for a folder that may well be there); it is asked again later
      W.asked = W.asked || new Map(); for (const p of askedOf(probe, d)) W.asked.set(p, Date.now());
      // B-d833 (r174, the (b) law): a probe this reply SENT that the machine did not answer (late, or its error) is UNSAID — its row says
      // so by the machine's name until a later reply answers it: never an unknown row with nothing out and nothing said
      W.unsaid = W.unsaid || new Map(); const late = lateOf(d);
      for (const p of probe || []) { if (late.has(p) && !(d && d.rowsHeld)) W.unsaid.set(p, Date.now()); else if (W.L.dirs[p] || W.asked.has(p)) W.unsaid.delete(p); }   // B-99b9: a HELD rest asked nothing — never «did not answer»
      W.heldP = W.heldP || new Map(); for (const p of probe || []) { if (late.has(p) && d && d.rowsHeld) W.heldP.set(p, Date.now()); else W.heldP.delete(p); }   // B-99b9 (r949): …it is said as HELD (the latest reply's word)
    }
    W.error = (d && d.error) || (d ? '' : t('the machine did not answer'));
    // B-d833 P8 + the ruling on M3: the rows' words (a source still out: «still looking»; one a dead folder's mark answered: «could not be
    // read») answer ONE text — the field's own ask sets them, a chip's probe never; they are read only for the text the box holds
    if (key != null) W.rows = { key, late: !!(d && d.rowsLate), unread: !!(d && d.rowsUnread), held: !!(d && d.rowsHeld), capped: (d && Number(d.rowsCapped)) || 0 };   // B-99b9: another machine's rest HELD after a miss; the typed folders past the cap
    W.unreachable = (d && d.unreachable) || null;
  }
  /* the model's ask: the field's OWN text on its machine (one in flight — a newer one supersedes); its reply becomes the model's event */
  function sliceAsk(key, press = false, by = 'door') {
    const text = keyText(key), h = hk(), W = world(h);
    const go = () => {
      if (st.destroyed) return;
      const { url, probe } = sliceUrl(text, h, press, by === 'late');   // r1633: the quiet re-ask is MARKED late on the wire (the machine waits for its facts there, ≤ 1 s)
      // B-d833 (主开发 r174): WHAT A MACHINE SENT FOR THE LIST IS NEVER DROPPED while nothing newer is out for THAT machine — a newer ask
      // gives up only the older ask for the SAME machine; an ask for another machine lands in its own world (not the model's: not current)
      const prev = st.ctls.get(h); if (prev) prev.abort();
      const ctl = new AbortController(); st.ctls.set(h, ctl); st.ctl = ctl;
      const my = ++st.seq;
      if (by !== 'late') wrap.dataset.pending = '1';   // r1399 (2): the quiet re-ask marks nothing
      return gatedFetch(url, { signal: ctl.signal }, { field: pickKey, by, stillWanted: by === 'late' ? () => keyNow() === key : null }).then((d) => {
        if (st.destroyed) return;
        if (st.ctls.get(h) === ctl) st.ctls.delete(h);
        if (d === GATE_DROPPED) { if (my === st.seq) delete wrap.dataset.pending; traceReply(h, my, null, 'dropped'); return; }   // r1399 (2): nothing is pending then   // the late ask was dropped unsent (its text moved): nothing was answered
        if (my !== st.seq) {   // superseded by an ask for ANOTHER machine (one for this machine would have aborted it): kept in its world
          if (d && d.listing && !st.ctls.has(h)) mergeReply(W, h, d, probe);
          traceReply(h, my, d, 'superseded');
          return;
        }
        delete wrap.dataset.pending;
        if (by !== 'late' || replyKind(d) === 'listing') mergeReply(W, h, d, probe, key);   // a late re-ask counts only if complete — in the page's world as in the model
        traceReply(h, my, d, 'current');
        const v = d && d.verdict;   // B-d833: the verdict rides the reply into the model (R-e); a SKIPPED one says when its mark ends, in OUR clock
        fire({ type: 'reply', key, kind: replyKind(d), err: (v && v.err) || (d && d.error) || '', verdict: v || null, until: v && v.kind === 'skipped' && Number.isFinite(v.retryIn) ? Date.now() + Math.max(0, v.retryIn) : 0, factsLate: !!(d && d.factsLate) });   // (r1204: bl-chat-b's B-5561 says a listing's kids' facts were still out)
      });
    };
    return !h && !LOCAL.home ? localHome().then(go) : go();
  }
  /* the picker's own asks (its tree, its search): their OWN sequence — never the field's ask aborted, never the field's answer */
  function pickerAsk(q) {
    const h = hk(), W = world(h);
    const go = () => {
      if (st.destroyed) return;
      const { url, probe } = sliceUrl(q, h);
      st.pctl?.abort?.(); st.pctl = new AbortController();
      // (B-d833, the box pre-runs: a chip's reply can re-spell the bases — the field's question moved under it with no act: it is said to the
      // model, which asks the new question once, bounded)
      return gatedFetch(url, { signal: st.pctl.signal }, { field: pickKey + ':picker', by: 'person' }).then((d) => { if (st.destroyed) return; mergeReply(W, h, d, probe); traceReply(h, null, d, 'chips'); if (keyNow() !== M.key) fire({ type: 'rekey' }); });
    };
    return !h && !LOCAL.home ? localHome().then(go) : go();
  }
  /* the «not applied» words (the model's err) and the words of an unanswered text */
  const errNow = () => pfView(M, envNow()).err || null;
  const unansweredWords = (errText = '') => { if (errText === UNSETTLED) return t('The machine\'s answer kept changing — type again, or press to ask once more'); const err = errText || '', plain = t('the machine did not answer'); return err && err !== plain ? t('The machine did not answer: {err}', { err }) : plain; };
  function errWords(err) {
    if (!err) return '';
    if (err.kind === 'pending') return t('Asking the machine…');
    if (err.kind === 'unanswered') return unansweredWords(err.err);
    if (err.kind === 'failed') return t('The machine answered with an error: {err}', { err: err.err || '' });   // it DID answer (L5)
    if (err.kind === 'skipped') return t('The machine did not answer; asked again in {n} s', { n: Math.max(1, Math.ceil(((err.until || 0) - Date.now()) / 1000)) });
    if (err.why === 'literal') return t('{text} is not a folder. = {path} — press Enter again to use it', { text: textNow(), path: err.path || '' });   // L6: Enter never commits what the line had not shown
    if (err.why === 'ensure') return err.words;
    const x = target(), path = x.path || textNow();
    if (err.why === 'file') return t('{path} is a file — this needs a folder.', { path });
    if (err.why === 'never') return t('{path} does not exist.', { path });
    if (err.why === 'tick') return t('{path} does not exist — tick «{create}» and leave the field, or pick another.', { path, create: o.createWhen || t('Create this folder') });
    return t('«{text}» is not a path (a few letters search) — nothing was set.', { text: textNow() });
  }
  const bestNow = () => ((errNow() || {}).why === 'notpath' ? bestOf() : '');
  /* R-j: the base that did not answer, by its label (a Task Group's folder by the group's name); what the page REMEMBERS answering in a
     later base is offered as a press of its own (it sets that absolute text, whose own stat decides) — never Enter's target */
  function baseWordOf(b) { const inp = inputsNow(); const hit = inp.bases.find((x) => x.path === b || abs(x.path) === b); return hit && hit.label ? `${hit.label} (${b})` : b; }
  function offerOf(m) { const mem = (memo && memo.m && memo.m.resolved) || []; const r = mem.find((x) => x && x.path && (!m || !m.held || x.path !== m.held.path)); return r ? { offer: abs(r.path), offerText: t('{path}: use it', { path: r.path }) } : {}; }
  /* ── the verdict (what the line says; what a form's footer may say) ── */
  function target(text = textNow()) {
    const m = model(text);
    if (!text) return { empty: true, m };
    if (m.resolved.length) return { ok: true, r: m.resolved[0], all: m.resolved, m };
    const pathLike = /^[~/.]/.test(text) || text.includes('/');
    if (m.missing && pathLike) {
      const gate = pfView(M, envNow()).kind;   // the MODEL's verdict for the text on this machine
      if (gate !== 'missing') { const vw = pfView(M, envNow()); return gate === 'searching' ? { search: true, m } : { [gate]: true, answerErr: vw.answerErr, until: vw.until || 0, m }; }
      const mv = missingVerdict(m.missing.path, world(hk()).L); return { missing: true, path: m.missing.path, base: m.missing.base, parentOk: m.missing.parentExists != null ? m.missing.parentExists : mv.parentExists, parent: mv.parent, file: !!(world(hk()).L.nondirs || {})[m.missing.path], m }; }
    return { search: true, m };
  }
  function verdictNow() {
    const text = textNow(); const x = target(text);
    const ew = errWords(errNow());
    if (ew) return { status: 'unresolved', text: t('Not applied:') + ' ' + ew };
    if (hk() && world(hk()).unreachable) return { status: 'unreachable', text: unreachableWords(hk()) };
    if (x.empty) return { status: 'empty', text: '' };
    if (x.ok) return { status: 'ok', text: '= ' + x.r.path, path: abs(x.r.path), alts: x.all.length - 1 };
    if (x.pending) return { status: 'pending', text: t('Asking the machine…') };
    // B-d833 (its fourth shape): a held line NAMES the base that did not answer (R-j); a dead entrance's mark says when it is asked again
    // (R-i); a stat that failed says the machine ANSWERED, with its error
    const held = x.m && x.m.held, base = held && held.base ? baseWordOf(held.base) : '';
    if (x.skipped) { const secs = Math.max(1, Math.ceil(((x.until || 0) - Date.now()) / 1000)); return { status: 'unanswered', text: (base ? t('{base} did not answer.', { base }) + ' ' : '') + t('The machine did not answer; asked again in {n} s', { n: secs }), ...offerOf(x.m) }; }
    if (x.unanswered && held && held.kind === 'failed') return { status: 'unanswered', text: t('The machine answered with an error: {err}', { err: held.err || x.answerErr || '' }) };
    if (x.unanswered) return { status: 'unanswered', text: (base ? t('{base} did not answer.', { base }) + ' ' : '') + unansweredWords(x.answerErr), ...offerOf(x.m) };
    if (x.quiet) return { status: 'pending', text: '' };   // A1: nothing asked yet — no words; a form still refuses
    if (x.missing) return { status: 'missing', text: x.parentOk ? t('{path} does not exist — create it?', { path: x.path }) : t('{path} does not exist, nor the folder above ({parent})', { path: x.path, parent: x.parent || '' }), path: abs(x.path), parentExists: !!x.parentOk };
    return { status: 'searching', text: t('«{text}» is not a path yet — pick a folder from the list', { text }) };
  }
  function emitState() {
    const v = verdictNow();
    const was = st.verdict;
    st.verdict = v;
    wrap.dataset.state = v.status;
    if (!was || was.status !== v.status || was.text !== v.text) { try { o.onState?.(v); } catch { } }
  }

  /* ── painting (never the input itself: IME, the caret) ── */
  const rowsNow = () => { const r = world(hk()).rows; return r && r.key === keyNow() ? r : {}; };   // the rows' words of THIS text only
  function listHTML() {
    const m = model();
    if (!m.rows.length) {
      const W = world(hk());
      return `<div class="pf-empty">${escHtml(W.unreachable && hk() ? unreachableWords(hk()) : W.error ? t('The machine did not answer: {err}', { err: W.error }) : m.mode === 'empty' ? t('No suggestions yet — type a path or a few letters.') : rowsWords(rowsNow(), t('No matching folder.')))}</div>`;   // (B-d833 P8: rows not finished are never «no match»)
    }
    let i = 0;
    const body = m.sections.map((s) => `<div class="pf-sec">${escHtml(secTitle(s))}${s.more ? `<span class="pf-more">${escHtml(t('{n} more', { n: s.more }))}</span>` : ''}</div>` + s.rows.map((r) => {
      const k = i++;
      const icon = !r.file && r.isNew ? UI_ICONS.plus : rowIcon(r);   // B-99b9 (r949): an unchecked link is drawn as a link
      const chips = [];
      if (r.isNew && !r.absent) chips.push(`<span class="pf-chip new">${escHtml(t('New'))}</span>`);
      chips.push(`<span class="pf-chip${/group|notes|name-group/.test(r.chip.key) ? ' grp' : r.chip.key === 'mount' ? ' mnt' : ''}">${r.chip.params && r.chip.params.color ? `<span class="tvg-dot" style="--g-color:${escHtml(r.chip.params.color)}"></span>` : ''}${escHtml(chipText(r.chip))}</span>`);
      if (r.absent) chips.push(`<span class="pf-chip new">${escHtml(whyText(r.why))}</span>`);
      if (r.unsaid) chips.push(`<span class="pf-chip unsaid">${escHtml(whyText(r.why))}</span>`);
      if (m.mode === 'fuzzy' && r.rule) chips.push(`<span class="pf-chip rule" title="${escHtml((r.why || []).map(whyText).join(', ') + (r.boost && r.boost.length ? '\n' + r.boost.map(boostText).join(' · ') : ''))}">${escHtml(ruleText(r.rule))}</span>`);
      if (r.alias) chips.push(`<span class="pf-chip rule">${escHtml(aliasText(r.alias))}</span>`);
      if (r.git) chips.push(`<span class="pf-chip" title="git">${UI_ICONS.forkBranch}</span>`);
      const tip = rowTip(r);
      return `<div class="pf-item${k === st.active ? ' active' : ''}${r.sub ? ' sub' : ''}${r.absent ? ' absent' : ''}" data-i="${k}" role="option" aria-selected="${k === st.active}" title="${escHtml(tip)}"><span class="pf-ic">${icon}</span><span class="pf-path">${hl(r.path, r.hl)}</span><span class="pf-rc">${chips.join('')}</span></div>`;
    }).join('')).join('');
    const keys = isPhone() ? '' : `<div class="pf-keys"><span><kbd>↑</kbd><kbd>↓</kbd> ${escHtml(t('choose'))}</span><span><kbd>Enter</kbd> ${escHtml(t('pick'))}</span><span><kbd>Tab</kbd> ${escHtml(t('complete into it'))}</span><span><kbd>Esc</kbd> ${escHtml(t('close'))}</span></div>`;
    return body + keys;
  }
  const baseOrderTip = () => t('A relative path is looked up in this order:') + '\n' + inputsNow().bases.map((b, i) => `${i + 1}. ${b.label} = ${b.path}`).join('\n');
  function underHTML() {
    const text = textNow(); const x = target(text); const L = world(hk()).L;
    let h = '';
    const ew = errWords(errNow()), best = ew ? bestNow() : '';
    if (ew) h += `<div class="pf-res pf-err"><span class="pf-hint"><b>${escHtml(t('Not applied:'))}</b> ${escHtml(ew)}</span>${best ? `<button type="button" class="pf-link pf-best" data-act="best">${UI_ICONS.check} ${escHtml(t('Use the first: {path}', { path: best }))}</button>` : ''}</div>`;
    if (hk() && world(hk()).unreachable) return h + `<div class="pf-res pf-err pf-unreachable"><span class="pf-hint">${escHtml(unreachableWords(hk()))}</span></div>`;
    if (x.empty) {
      const h2 = hk();
      h += `<div class="pf-res"><span class="pf-hint one" title="${escHtml(baseOrderTip())}">${h2 ? escHtml(h2 === 'none' ? t('On the machine you pick above:') : t('On {host}:', { host: hostName(h2) })) + ' ' : ''}${escHtml(t('An absolute path, ~/…, a relative path or a few letters'))} ${UI_ICONS.info}</span></div>`;
    } else if (x.ok) {
      const r = x.r;
      const facts = r.file ? t('File') : dirWords(L, r.path);
      if (x.all.length > 1) {
        h += `<div class="pf-res"><span class="pf-hint">${escHtml(t('{n} places have this — the first is used; press another to switch:', { n: x.all.length }))}</span>${x.all.map((rr, i) => `<button type="button" class="pf-alt${i === 0 ? ' used' : ''}" data-act="alt" data-path="${escHtml(rr.path)}" title="${escHtml(i === 0 ? t('This one is used') : t('Use this one'))}">= ${escHtml(rr.path)} <span class="pf-who">${escHtml(rr.relative ? t('relative to {base}', { base: rr.base }) : baseWord(rr.base))}${i === 0 ? ' · ' + escHtml(t('used')) : ''}</span></button>`).join('')}</div>`;
      } else {
        const same = text.replace(/\/+$/, '') === r.path && !derivedNow();
        h += `<div class="pf-res"><div class="pf-ln">${same ? '' : `<span class="pf-eq">= <b>${escHtml(r.path)}</b>${fromHTML()}</span>`}${r.kind === 'complete' ? `<span class="pf-tag">${escHtml(t('completed from the start · Tab'))}</span>` : ''}${r.kind === 'link' ? `<span class="pf-tag">${escHtml(t('through the link {via}', { via: r.via }))}</span>` : ''}${r.relative && !same ? `<span class="pf-meta">${escHtml(t('relative to {base}', { base: r.base }))}</span>` : ''}${facts ? `<span class="pf-meta ok">${UI_ICONS.check} ${escHtml(facts)}</span>` : ''}</div></div>`;
      }
    } else if (x.quiet) {
      // A1 (主开发 21:51Z): a field built over a saved text, never asked — no words, no tick, until a person touches it, a commit, or a refresh with the list open
    } else if (x.pending || x.unanswered || x.skipped) {
      // (LAW 1 / 2: never «missing», no path, no tick) — B-d833: the held line's own words (the base that did not answer, when it is asked
      // again, an error the machine gave) and, as a press of its own, what the page remembers in a later base (never Enter's target)
      const vn = verdictNow();
      h += `<div class="pf-res pf-pending"><span class="pf-hint">${escHtml(vn.text || (x.pending ? t('Asking the machine…') : unansweredWords(x.answerErr)))}</span>${fromHTML()}${vn.offer ? `<button type="button" class="pf-link pf-use" data-act="use" data-path="${escHtml(vn.offer)}">${escHtml(vn.offerText)}</button>` : ''}</div>`;
    } else if (x.missing) {
      if (x.file && kind === 'folder') h += `<div class="pf-res"><span class="pf-hint">${escHtml(t('{path} is a file — this needs a folder.', { path: x.path }))}</span></div>`;
      else if (createMode === 'never') h += `<div class="pf-res"><span class="pf-hint">${escHtml(t('{path} does not exist.', { path: x.path }))}</span></div>`;
      else h += `<div class="pf-new${st.flash ? ' appear' : ''}"><div class="pf-q"><b>${escHtml(t('Does not exist — create it?'))}</b><code>${escHtml(x.path)}</code>${fromHTML()}${x.base && x.base !== 'home' && x.base !== 'abs' ? `<span class="pf-meta">(${escHtml(t('relative to {base}', { base: x.base }))})</span>` : ''}</div>`
        // lane ui-needs-a-button (the owner's walk, sidebar-sessions-4): «create it?» ALWAYS has its door on the line — a missing
        // parent too (the create at use is mkdir -p: /api/mkdir makes the folders above); the words say what it will make
        + (x.parentOk ? '' : `<span class="pf-meta pf-parents">${escHtml(t('The folder above, {parent}, does not exist either.', { parent: x.parent || '' }))}</span>`)
        + `<label class="pf-tickrow"><input type="checkbox" data-act="tick"${tickNow() ? ' checked' : ''}> ${escHtml(o.createWhen || (x.parentOk ? t('Create this folder') : t('Create this folder and the missing folders above it')))}</label>` + '</div>';
    } else if (!ew && model().rows.length) {
      h += `<div class="pf-res"><span class="pf-hint">${escHtml(isPhone() ? t('No path called «{text}» — press a suggestion above.', { text }) : t('No path called «{text}» — choose a suggestion with ↑↓, Enter picks it.', { text }))}</span></div>`;
    } else if (!ew && M.answer && M.answer.key === keyNow(text)) {
      h += `<div class="pf-res"><span class="pf-hint">${escHtml(rowsWords(rowsNow(), t('Nothing found — try other letters, or press the folder button.')))}</span></div>`;
    }
    return h;
  }
  function placeList() {
    if (!st.open || list.hidden) return;
    if (isPhone()) { if (list.parentNode !== wrap) wrap.insertBefore(list, under); list.classList.remove('pf-float'); list.style.cssText = ''; return; }
    if (list.parentNode !== document.body) { document.body.appendChild(list); ownFloat(list, wrap); }
    list.classList.add('pf-float');
    const a = row.getBoundingClientRect();
    const w = Math.max(a.width, 360);
    const vw = window.innerWidth; const vh = window.innerHeight;
    list.style.left = Math.max(8, Math.min(a.left, vw - w - 8)) + 'px';
    list.style.width = w + 'px';
    const below = vh - a.bottom - 10; const above = a.top - 10;
    if (below >= 220 || below >= above) { list.style.top = (a.bottom + 2) + 'px'; list.style.bottom = ''; list.style.maxHeight = Math.max(120, Math.min(360, below)) + 'px'; }
    else { list.style.top = ''; list.style.bottom = (vh - a.top + 2) + 'px'; list.style.maxHeight = Math.max(120, Math.min(360, above)) + 'px'; }
  }
  function paint() {
    if (st.destroyed) return;
    under.innerHTML = underHTML();
    if (st.open) {
      list.hidden = false;
      list.innerHTML = listHTML();
      placeList();
      list.querySelector('.pf-item.active')?.scrollIntoView?.({ block: 'nearest' });
    } else { list.hidden = true; }
    /* a press outside the field and its list closes the list (THE one outside-press closer, utils.js) */
    if (st.open && !st.outside) st.outside = onOutsidePress([wrap, list], () => { st.outside = null; close(); });
    else if (!st.open && st.outside) { st.outside(); st.outside = null; }
    input.setAttribute('aria-expanded', st.open ? 'true' : 'false');
    emitState();
    if (st.chipsAt) paintChips();   // a 新建 mark the machine's answer moved (keyed: nothing else repaints)
  }
  function open() { if (st.destroyed || st.open) return; st.open = true; st.active = -1; fire({ type: 'opened' }); }
  function close() { st.active = -1; if (!st.open) return; st.open = false; fire({ type: 'closed' }); }   // the model hears every close (its refresh rows read it)

  /* ── the chips row (New Session): 由名字 per selected group + home (PURE nameChips), then the day-one folders (src/day-one.js
     folderChips) — painted on refresh() (never at construction: no fetch while the page boots), again when an answer moves a
     新建 mark; a chip is the person's pick ── */
  function paintChips(force = false) {
    if (!chipsEl || st.destroyed) return;
    const h = hk(); const W = world(h);
    const inp = inputsNow();
    const names = nameChips(inp).map((n) => ({ ...n, isNew: n.isNew && knownAbsent(W, n.path) }));
    const key = JSON.stringify([h, inp.name, inp.groups.map((g) => [g.id, g.selected, g.folders]), inp.recent.map((r) => r.path), Object.keys(inp.listing.dirs).length > 0, names.map((n) => [n.path, n.isNew])]);
    if (!force && key === st.chipsAt) return;
    st.chipsAt = key;
    const home = h ? inp.listing.home : LOCAL.home;
    const task = inp.groups.filter((g) => g.selected).flatMap((g) => {
      const own = g.chips ? call(g.chips, null) : null;   // the door's own chips for this group (New Session: its folders + the sub-folders that hold sessions)
      return Array.isArray(own) ? own : g.folders.concat(g.context ? [g.context] : []).map((f) => ({ path: fromTilde(home, f), tip: t('Task Group folder ({name})', { name: g.name }), color: g.color }));
    });
    const recent = inp.recent.map((r) => fromTilde(home, r.path));
    const draw = (folders) => {
      if (!chipsEl.isConnected && !wrap.isConnected) return;
      paintFolderChips(chipsEl, folderChips({ folders, recent, task }), { onPick: (c) => set(c.path, { commit: true, how: 'set', by: 'person' }) });
      const first = chipsEl.firstChild;
      for (const n of names) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'cwd-recent-chip cwd-name-chip'; b.dataset.path = fromTilde(home, n.path); b.dataset.kind = 'name';
        if (n.isNew) b.dataset.new = '1';
        b.title = whyText(n.why) + '\n' + b.dataset.path;
        if (n.group && n.group.color) { const dot = document.createElement('span'); dot.className = 'tvg-dot'; dot.style.setProperty('--g-color', n.group.color); b.appendChild(dot); }
        if (n.isNew) b.appendChild(Object.assign(document.createElement('span'), { className: 'cwd-chip-new', textContent: t('New') }));
        b.appendChild(document.createTextNode(n.path));
        b.onclick = () => { giveTick(!world(hk()).L.dirs[n.path], n.path); set(n.path, { commit: true, how: 'pick' }); };   // a 新建 chip picked IS the consent (made at use) — given FOR its path
        chipsEl.insertBefore(b, first);
      }
      sectionChips(chipsEl);
    };
    if (!h) { draw([]); loadHomeFolders().then((folders) => { if (folders.length && st.chipsAt === key) draw(folders); }); }
    else draw([]);
    probeNames(names.filter((n) => !inp.listing.dirs[n.path]).map((n) => n.path));
  }
  /* the 由名字 chips ask the machine about their own folders — never through ask(): the field's verdict and line stay still
     while the name is typed; once per path, when the name rests; the answer repaints the marks */
  function probeNames(paths) {
    const h = hk(); const W = world(h);
    clearTimeout(st.probeTimer);
    const want = paths.filter((p) => !(W.asked && Date.now() - (W.asked.get(p) || 0) < RECENT_TTL_MS)).slice(0, 12);   // asked again after a while (made elsewhere meanwhile?)
    if (!want.length || W.unreachable) return;
    st.probeTimer = setTimeout(() => {
      if (st.destroyed || hk() !== h) return;
      st.probeCtl = st.probeCtl || new AbortController();   // r1399 (1): the probe ends with its field (destroy() aborts it: a queued one leaves the gate unsent)
      const go = () => gatedFetch((h ? `/api/hosts/${encodeURIComponent(h)}/dir-complete` : '/api/dir-complete') + `?path=&bases=${encodeURIComponent('[]')}&probe=${encodeURIComponent(JSON.stringify(want))}&q=&kind=folder`, { signal: st.probeCtl.signal }, { field: pickKey + ':chips', by: 'door' }).then((d) => {
        if (!d || !d.listing || st.destroyed) return;
        mergeInto(W, d.listing);
        if (d.listing.nondirs) Object.assign(W.L.nondirs = W.L.nondirs || {}, d.listing.nondirs); if (d.listing.unchecked) Object.assign(W.L.unchecked = W.L.unchecked || {}, d.listing.unchecked);   // B-99b9
        if (d.self) W.self = d.self;
        W.asked = W.asked || new Map(); for (const p of askedOf(want, d)) W.asked.set(p, Date.now());   // B-0f3d: never a late probe
        paintChips();
      }).catch(() => { });
      return !h && !LOCAL.home ? localHome().then(go) : go();
    }, PROBE_MS);
  }

  /* ── taking effect ── */
  function infoOf(path, extra) {
    const h = hk();
    return { path: abs(path), display: path, text: input.value, host: h || null, isFile: false, exists: true, create: false, via: { base: '', relative: false, kind: 'exact', alias: '' }, how: 'api', derived: !!derivedNow(), ...extra };
  }
  const bestOf = () => { const m = model(); const b = m.best || m.rows.find((r) => !r.isNew); return b && !b.isNew ? b.path : ''; };
  /* a commit pressed (leave, Enter, Create, a pick): the MODEL judges it now on a fresh complete answer, or OWES it to its run (its door
     hears «nothing yet»; it is served at most once, inside its run, by a complete reply for its own text on its own machine) */
  function commit(how = 'api') {
    if (st.destroyed) return Promise.resolve(null);
    const door = ++doorSeq;   // B-225c: its own door — answered once, by this press's own outcome (a press on the same text joins an owed one)
    return new Promise((res) => { waiters.set(door, res); fire({ type: 'commit', how, door }); });
  }
  /* the model said «commit»: the info from the ranking's verdict for the text */
  function committed(e) {
    const how = e.how; let info = null;
    if (e.as === 'empty') { st.committed = null; st.valueAt = valueAtAfter(st.valueAt, { as: 'empty' }); }
    else {
      const x = target();
      if (e.as === 'ok' && x.ok) { const r = x.r; info = infoOf(r.path, { isFile: !!r.file, via: { base: r.base, relative: !!r.relative, kind: how === 'picker' ? 'picker' : how === 'pick' ? 'pick' : r.kind, alias: '' }, how }); }
      else if (e.as === 'create' && x.missing) info = infoOf(x.path, { exists: false, create: true, isFile: kind === 'file', via: { base: x.base, relative: !!(x.base && x.base !== 'home' && x.base !== 'abs'), kind: how === 'pick' ? 'pick' : 'exact', alias: '' }, how });
    }
    if (info) { st.committed = info; paint(); }
    else if (e.as !== 'empty') st.valueAt = valueAtAfter(st.valueAt, { as: e.as });   // B-5736 (r1218 4): the model said «commit» but the target no longer takes — no value either (PURE valueAtAfter)
    answer(e.doors, info);   // B-225c: the presses hear their own outcome FIRST — an onCommit that destroys the field never turns it into «nothing»
    if (info) try { o.onCommit?.(info); } catch (err) { console.warn('[path-field] onCommit', err); }
    if (info && st.committed === info) st.valueAt = valueAtAfter(st.valueAt, { info, keys: [tickKeyNow(keyText(e.key)), tickKeyNow()] });   // B-5736: the PATH's key of the press, and of the box as its door's onCommit left it (an absolute text's bases are not in it: the same folder under any Task Group)
  }
  function set(text, { commit: c = true, how = 'set', derived = null, by = null } = {}) {
    if (st.destroyed) return Promise.resolve(null);   // B-225c: a dead field takes no text and makes no door (the model hears nothing after «destroyed»: it would never be answered)
    const cause = by === 'person' || by === 'door' ? by : (how === 'pick' || how === 'picker' || how === 'tab' ? 'person' : 'door');   // B-f3a1: whose ask the set makes
    input.value = String(text == null ? '' : text);
    st.derived = derived && input.value.trim() ? { text: input.value, note: String(derived.note || '') } : null;   // setDerived: the door's, not the person's
    if (st.open) close();
    if (!c) { fire({ type: 'set', how, by: cause }); return Promise.resolve(null); }   // asked at once (LAW 1: the pending words from the first paint)
    const door = ++doorSeq;
    return new Promise((res) => { waiters.set(door, res); fire({ type: 'set', commit: true, how, by: cause, door }); });
  }
  function pickRow(r, how) {
    if (!r) return;
    st.derived = null;
    const L = world(hk()).L;
    if (how === 'tab' && !r.file && L.dirs[r.path]) {
      input.value = r.path === '~' ? '~/' : r.path + '/';
      st.active = -1; fire({ type: 'typed', soon: false });   // asked at once
      return;
    }
    giveTick(!!r.isNew, r.path);   // a 新建 row picked IS the consent (made at use) — given FOR its path
    st.flash = !!r.isNew;
    input.value = r.path;
    close();
    commit('pick');
  }
  async function ensure() {
    const v = st.committed;
    if (!v) return false;
    if (!v.create || kind === 'file') return true;
    const r = await fetchJson('/api/mkdir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: v.path, host: v.host || undefined }) });
    if (!r || r.error) { if (st.valueAt) st.valueAt = { ...st.valueAt, voided: true }; fire({ type: 'ensureFailed', words: t('Could not create {path}: {err}', { path: v.display, err: (r && r.error) || t('server unreachable') }) }); return false; }   // B-5736: a create that failed is no value
    st.committed = { ...v, exists: true, create: false };
    const W = world(hk()), L = W.L; const par = parentOf(v.display);
    L.dirs[v.display] = { kids: [], fileCount: 0, mtime: Date.now() };
    if (par && L.dirs[par] && Array.isArray(L.dirs[par].kids) && !L.dirs[par].kids.includes(baseName(v.display))) L.dirs[par].kids.push(baseName(v.display));
    moved(W); paint();
    return true;
  }

  /* ── events ── */
  const onInput = (e) => {
    if (e && (e.isComposing || input._pfComposing)) return;
    st.derived = null;   // the person's text now
    if (!st.open) st.open = true;
    st.active = -1;
    fire({ type: 'typed' });   // asked, debounced: the pending words from the first paint
    const x = target(); if (!x.missing && !x.pending && !x.unanswered && !x.quiet) giveTick(false);   // (a tick stands while the machine's answer for the text is owed — for ITS text: tickNow())
  };
  input.addEventListener('input', onInput);
  input.addEventListener('compositionstart', () => { input._pfComposing = true; });
  input.addEventListener('compositionend', () => { input._pfComposing = false; onInput(); });
  input.addEventListener('focus', () => { if (Date.now() - lastTabAt < TAB_OPENS_MS) open(); });
  input.addEventListener('pointerdown', () => { setTimeout(() => { if (document.activeElement === input) open(); }, 0); });
  input.addEventListener('keydown', (e) => {
    if (imeOwnsKey(e) || e.isComposing) return;
    const rows = st.open ? model().rows : [];
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!st.open) { open(); return; } st.active = Math.min(st.active + 1, rows.length - 1); paint(); return; }
    if (e.key === 'ArrowUp') { if (!st.open) return; e.preventDefault(); st.active = Math.max(st.active - 1, 0); paint(); return; }
    if (e.key === 'Escape') { if (st.open) { e.preventDefault(); close(); } return; }
    if (e.key === 'Enter') {
      if (st.open && st.active >= 0 && rows[st.active]) { e.preventDefault(); pickRow(rows[st.active], 'enter'); return; }
      close(); commit('enter');
      return;   // not prevented: a form's own Enter-to-submit still sees it (and awaits commit())
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      const text = textNow(); if (!text && !st.open) return;
      if (st.open && st.active >= 0 && rows[st.active]) { e.preventDefault(); pickRow(rows[st.active], 'tab'); return; }
      const x = target(text);
      if (x.ok && !x.r.file && (x.r.kind === 'complete' || (!text.endsWith('/') && world(hk()).L.dirs[x.r.path] && (world(hk()).L.dirs[x.r.path].kids || []).length))) {
        e.preventDefault(); input.value = (x.r.path === '~' ? '~' : x.r.path) + '/'; st.open = true; st.active = -1; fire({ type: 'typed', soon: false }); return;
      }
      if (st.open && rows.length) { e.preventDefault(); st.active = 0; paint(); return; }
    }
  });
  /* a press in the list / on the line never blurs the field first */
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const it = e.target.closest('.pf-item'); if (!it) return;
    pickRow(model().rows[Number(it.dataset.i)], 'pick');
    input.focus();
  });
  under.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  under.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'alt') { set(b.dataset.path, { commit: true, how: 'pick' }); return; }
    if (b.dataset.act === 'use') { set(b.dataset.path, { commit: false, by: 'person' }); return; }   // R-j: it sets that absolute text — its own stat decides; nothing is committed
    const best = b.dataset.act === 'best' ? bestNow() : '';
    if (best) { set(best, { commit: true, how: 'pick' }); return; }
  });
  under.addEventListener('change', (e) => {
    if (e.target.dataset.act !== 'tick') return;
    giveTick(!!e.target.checked);
    if (st.tick && errNow()) commit('api'); else paint();
  });
  /* LEAVING the field commits it (a press in its own list / line / picker is not leaving; its chips row sits inside its wrap) */
  const inside = (n) => !!n && (wrap.contains(n) || list.contains(n) || !!(n.closest && n.closest('.pf-picker')));
  wrap.addEventListener('focusout', () => {
    setTimeout(() => {
      if (st.destroyed || inside(document.activeElement) || st.picking) return;
      afterPointer(() => { if (st.destroyed || inside(document.activeElement)) return; close(); if (!o.personOnly || personPut(input)) commit('blur'); });   // B-b589: a field whose leaving WRITES (personOnly) leaves a fill's text in it, uncommitted
    }, 150);
  });
  const onReflow = () => placeList();
  window.addEventListener('resize', onReflow);
  window.addEventListener('scroll', onReflow, true);

  /* ── THE PICKER (a dialog over the dialog) ── */
  const memKey = () => `vs-path-field-node:${fid}:${hk()}`;
  async function listNode(p) {
    const h = hk(); const W = world(h);
    const qs = `?path=${encodeURIComponent(p === '/' ? p : p + '/')}&bases=${encodeURIComponent('[]')}&kind=file`;
    const d = await gatedFetch((h ? `/api/hosts/${encodeURIComponent(h)}/dir-complete` : '/api/dir-complete') + qs, { signal: st.treeCtl ? st.treeCtl.signal : undefined }, { field: `${pickKey}:tree:${h || ''}:${p}`, by: 'person' });   // its listings end with the picker (a closed picker's queued ones never jump the field's next ask)   // ONE id a folder of the tree: two folders' listings never supersede each other
    if (d && d.listing) { mergeInto(W, d.listing); W.L.machine = h || null; if (d.self) W.self = d.self; }
  }
  async function openPicker() {
    // lane dialog-yield r3: THE PRESS THAT ASKED, read before any await — a remote machine's home listing takes seconds, and
    // the picker opened over the New Session sheet is still the person's (it was opened BEHIND it at 1.5 s, unreachable)
    const from = pressToken();
    if (st.picker && st.picker.live()) { createModalShell({ kind: 'form', id: 'path-picker', key: pickKey, beside: true, from }); return; }   // open already: Browse… raises it (the same id and key)
    if (st.picking) return;   // its listing is on its way: this press is the same ask
    st.picking = true; close();
    const h = hk(); const W = world(h);
    if (!W.L.home) await (h ? pickerAsk('') : localHome());
    const x = target();
    const K = { sel: null, open: new Set(['~']), q: '', mk: false, acts: 0, wait: null };   // acts: the person's selection acts (r5715); wait: the acts a press waits at
    if (x.ok) K.sel = x.r.file ? parentOf(x.r.path) : x.r.path;
    else if (x.search) { const b = x.m.rows.find((r) => !r.isNew && !r.file); if (b) { K.q = textNow(); K.sel = b.path; } }
    if (!K.sel) { try { const m = localStorage.getItem(memKey()); if (m) K.sel = m; } catch { } }
    if (!K.sel) K.sel = (inputsNow().bases[0] || { path: '~' }).path;
    K.sel = K.sel.replace(/\/{2,}/g, '/');   // (a stroke too many, as it was typed: every step below is one folder)
    for (let q = K.sel; q && q !== '/' && q.includes('/'); q = parentOf(q)) K.open.add(q);   // the root is its own parent: the climb ends below it
    K.open.add(K.sel);
    // the folder it opens at: the tree has a place for it, and for each one above it, wherever it lies — under home, on a mount, or outside both
    const at = K.sel;
    let picked = false;   // B-ckpt61: closed WITHOUT a pick, the field's own text is asked again if the picker's asks (they share its sequence) left it no answer
    const shell = createModalShell({ id: 'path-picker', key: pickKey, beside: true, from, title: kind === 'file' ? t('Pick a file or folder') : t('Pick a folder'), dialogClass: 'pf-picker', escapeToClose: true, onClose: () => { st.treeCtl?.abort(); st.treeCtl = null; st.picking = false; st.picker = null; if (!st.destroyed) input.focus(); fire({ type: 'pickerClosed', picked }); }, kind: 'form' });
    if (shell.raised) { st.picking = false; return; }   // (this field's picker opened meanwhile: it is raised, its tree as it was)
    st.picker = shell; st.treeCtl = new AbortController();
    if (shell.placed === 'behind') st.picking = false;   // not where the person can reach it: the latch never leaves a dead Browse… (a press raises it)
    const { body, dialog } = shell;
    if (h) dialog.querySelector('.dialog-header h3').append(Object.assign(document.createElement('span'), { className: 'pf-pk-sub', textContent: ' · ' + hostName(h) }));
    body.innerHTML = `<div class="pf-pk-main"><div class="pf-pk-left"><div class="pf-pk-search">${UI_ICONS.search}<input type="text" class="pf-pk-q" placeholder="${escHtml(t('Search folders (a few letters anywhere in the path)'))}" autocomplete="off" spellcheck="false"></div><div class="pf-pk-tree"></div></div><div class="pf-pk-right"></div></div><div class="dialog-footer pf-pk-foot"></div>`;
    const qIn = body.querySelector('.pf-pk-q'); const treeEl = body.querySelector('.pf-pk-tree'); const rightEl = body.querySelector('.pf-pk-right'); const footEl = body.querySelector('.pf-pk-foot');
    qIn.value = K.q;
    const L = () => world(hk()).L;
    const kidsOf = (p) => (L().dirs[p] && L().dirs[p].kids || []).map((k) => toTilde(L().home, joinPath(p, k)));   // (the home folder, seen in the one above it, is «~» there too: one folder, one name)
    const stepTo = (f, p) => { const k = f !== p && liesUnder(f, p) ? joinPath(p, f.slice(p === '/' ? 1 : p.length + 1).split('/')[0]) : null; return k && k !== p && parentOf(k) === p ? k : null; };   // the folder in `p` on the way to `f`: never `p` itself, nor one above it
    const away = (k) => (W.self ? isExcludedPath(k, { home: L().home, roots: W.self.roots }) : '');
    // in a dot-folder that is on show, what lies in it goes by its own name; the instance's checkout and data dir stay out wherever they lie
    const inDot = (k, p) => away(k) === 'dot' && away(p) === 'dot' && !baseName(k).startsWith('.') && !(W.self.roots || []).map(stripSlash).some((r) => r.length > 1 && liesUnder(fromTilde(L().home, k), r));
    const groupsSeen = () => inputsNow().groups;
    const groupOf = (p) => groupsSeen().find((g) => g.folders.includes(p) || g.context === p) || null;
    const badges = (p) => { const g = groupOf(p); const y = L().dirs[p] || {}; return (g ? `<span class="pf-badge">${g.color ? `<span class="tvg-dot" style="--g-color:${escHtml(g.color)}"></span>` : ''}${escHtml(g.context === p ? t('Shared notes') : g.name)}</span>` : '') + (y.git ? `<span class="pf-badge dim">${UI_ICONS.forkBranch} git</span>` : '') + (y.mount ? `<span class="pf-badge dim">${UI_ICONS.connect} ${escHtml(y.mount)}</span>` : ''); };
    const label = (p) => (p === '~' ? t('Home') : p === '/' ? p : (L().localized || {})[p] || baseName(p));
    function treeHTML() {
      if (K.q.trim()) {
        const m = rankCandidates(K.q, { ...inputsNow(), name: '' });
        const rows = m.rows.filter((r) => !r.isNew);
        if (!rows.length) return `<div class="pf-empty">${escHtml(t('No folder called «{text}».', { text: K.q }))}</div>`;
        return `<div class="pf-pk-root">${escHtml(t('Search results · the same order as the field'))}</div>` + rows.map((r) => `<div class="pf-tn pin${K.sel === r.path ? ' sel' : ''}" data-sel="${escHtml(r.path)}" title="${escHtml(rowTip(r))}">${rowIcon(r)}<span class="pf-path">${hl(r.path, r.hl)}</span><span class="pf-chip">${escHtml(chipText(r.chip).split(' · ')[0])}</span></div>`).join('');
      }
      const node = (p, depth) => {
        const y = L().dirs[p]; if (!y) return '';
        // the step on the way to the folder it opened at, and to the chosen one: drawn though its name begins with a dot, or a long listing was cut before it — a person put it there. A folder that a whole
        // listing of `p` does not name is not drawn: it is gone. It names one as a link too (another machine's, never followed: `unchecked`)
        const inCase = (k) => !!y.kids && !y.more && !!(L().dirs[k] || {}).kids && y.kids.some((n) => n !== baseName(k) && n.toLowerCase() === baseName(k).toLowerCase());   // …and by its own case, for a folder that answered by this one: a Mac takes «projects» for «Projects», and that is one row
        const told = (k) => !y.kids || y.more || !!(L().links || {})[k] || !!(L().unchecked || {})[k] || inCase(k);
        const steps = [at, K.sel].map((f) => stepTo(f, p)).filter((k, i, a) => k && L().dirs[k] && a.indexOf(k) === i), all = kidsOf(p);
        const laid = steps.filter((k) => !all.includes(k) && told(k)), twin = (k) => laid.some((s) => inCase(s) && s.toLowerCase() === k.toLowerCase());
        const kids = [...laid, ...all.filter((k) => !twin(k))].filter((k) => k !== '~' && L().dirs[k] && (steps.includes(k) || !away(k) || groupOf(k) || inDot(k, p)));   // never offered unasked: the checkout, its data dir, dot-folders
        const links = Object.entries(L().links || {}).filter(([lk]) => !steps.includes(lk) && parentOf(lk) === p);
        const isOpen = K.open.has(p);
        const canOpen = !y.kids || kids.length || links.length;
        let s = `<div class="pf-tn${K.sel === p ? ' sel' : ''}" data-sel="${escHtml(p)}" style="padding-left:${4 + depth * 14}px"><span class="pf-tw" data-tog="${escHtml(p)}">${canOpen ? (isOpen ? UI_ICONS.chevronDown : UI_ICONS.chevronRight) : ''}</span>${y.mount ? UI_ICONS.connect : FILE_ICONS.folder}<span class="pf-tnm">${escHtml(label(p))}</span>${badges(p)}<span class="pf-tc">${y.fileCount ? escHtml(String(y.fileCount)) : ''}</span></div>`;
        if (isOpen) {
          s += kids.map((k) => node(k, depth + 1)).join('');
          s += links.map(([lk, tg]) => `<div class="pf-tn" data-sel="${escHtml(tg)}" style="padding-left:${18 + (depth + 1) * 14}px" title="${escHtml(t('A link to {path}', { path: tg }))}">${UI_ICONS.link}<span class="pf-tnm">${escHtml(baseName(lk))}</span><span class="pf-lk">→ ${escHtml(tg)}</span></div>`).join('');
        }
        return s;
      };
      let s = '';
      const pins = groupsSeen().flatMap((g) => g.folders.map((f) => [g, f, false]).concat(g.context ? [[g, g.context, true]] : []));
      if (pins.length) s += `<div class="pf-pk-root">${UI_ICONS.tasks} ${escHtml(h ? t('Task Group folders on {host}', { host: hostName(h) }) : t('Task Group folders'))}</div>` + pins.map(([g, f, c]) => `<div class="pf-tn pin${K.sel === f ? ' sel' : ''}" data-sel="${escHtml(f)}">${g.color ? `<span class="tvg-dot" style="--g-color:${escHtml(g.color)}"></span>` : ''}${FILE_ICONS.folder}<span class="pf-path">${escHtml(f)}</span><span class="pf-badge">${escHtml(c ? t('Shared notes') : g.name)}</span></div>`).join('');
      s += `<div class="pf-pk-root">${FILE_ICONS.folder} ${escHtml(t('Home'))} <i>${escHtml(L().home || '')}</i></div>` + node('~', 0);
      if ((L().mounts || []).length) s += `<div class="pf-pk-root">${UI_ICONS.connect} ${escHtml(t('Mounts'))}</div>` + L().mounts.map((m) => node(m, 0)).join('');
      const top = at.startsWith('/') && !(L().mounts || []).some((m) => liesUnder(at, m)) ? at.split('/').slice(1).map((_, i, a) => '/' + a.slice(0, i + 1).join('/')).find((q) => L().dirs[q]) : null;   // the topmost of its way that is known
      if (top) s += `<div class="pf-pk-root">${FILE_ICONS.folder} ${escHtml(t('Outside the home folder'))}</div>` + node(top, 0);
      return s;
    }
    function rightHTML() {
      const p = K.sel; const y = L().dirs[p] || {};
      const g = groupsSeen().find((gg) => gg.folders.some((f) => p === f || p.startsWith(f + '/')));
      const kids = kidsOf(p).filter((k) => L().dirs[k]);
      const rows = kids.map((k) => `<div class="pf-pv-row d" data-sel="${escHtml(k)}"><span class="pf-nm">${FILE_ICONS.folder}<span>${escHtml(baseName(k === '~' ? L().home : k))}</span></span><span class="pf-sz">${L().dirs[k].fileCount != null ? escHtml(t('{n} files', { n: L().dirs[k].fileCount })) : ''}</span><span class="pf-md">${escHtml(whenWords(L().dirs[k].mtime))}</span></div>`).join('')
        + (y.files || []).slice(0, 40).map((f) => { const fp = joinPath(p, f.name); return `<div class="pf-pv-row${kind === 'file' ? ' d' : ''}${K.sel === fp ? ' sel' : ''}"${kind === 'file' ? ` data-file="${escHtml(fp)}"` : ''}><span class="pf-nm">${getFileIcon(f.name)}<span>${escHtml(f.name)}</span></span><span class="pf-sz">${escHtml(sizeWords(f.size))}</span><span class="pf-md">${escHtml(whenWords(f.mtime))}</span></div>`; }).join('');
      const more = y.files && y.fileCount > Math.min(40, y.files.length) ? `<div class="pf-pv-more">${escHtml(t('…and {n} more files', { n: y.fileCount - Math.min(40, y.files.length) }))}</div>` : '';
      return `<div class="pf-pv-head"><span class="pf-pt">${y.mount ? UI_ICONS.connect : FILE_ICONS.folder}${escHtml(label(p))}<span class="pf-sp"></span><button type="button" class="pf-link" data-act="mk">${UI_ICONS.plus} ${escHtml(t('New folder'))}</button></span>
        <span class="pf-pp">${escHtml(fromTilde(L().home, p))}</span>
        <span class="pf-pm">${escHtml(dirWords(L(), p))}${g ? ` <span class="pf-badge">${UI_ICONS.tasks}${escHtml(t('Task Group «{name}»', { name: g.name }))}</span>` : ''}${y.git ? ` <span class="pf-badge dim">${UI_ICONS.forkBranch} ${escHtml(t('git repository'))}</span>` : ''}</span>
        ${K.mk ? `<div class="pf-pv-mk"><input type="text" class="pf-mk-name" placeholder="${escHtml(t('Name of the new folder'))}" autocomplete="off" spellcheck="false"><button type="button" class="btn-create" data-act="mk-go">${escHtml(t('Create'))}</button><button type="button" class="btn-cancel" data-act="mk-x">${escHtml(t('Cancel'))}</button></div>` : ''}
        </div><div class="pf-pv-list">${rows || `<div class="pf-pv-more">${escHtml(y.kids ? t('No files here yet.') : t('Loading…'))}</div>`}${more}</div>`;
    }
    function footHTML() {
      // ui-words: aria-busy's value is a state token («true»), never words — the button's words are goInner()'s, through t()
      return `<span class="pf-pk-l">${escHtml(t('Chosen:'))} <b>${escHtml(K.sel)}</b></span><span class="pf-pk-r"><button type="button" class="btn-cancel" data-act="cancel">${escHtml(t('Cancel'))}</button><button type="button" class="btn-create" data-act="go"${goBusy() ? ' aria-busy="true"' : ''}>${goInner()}</button></span>`;
    }
    // r5715: a press waiting on a make says the work on the pressed button itself (never disabled, no hint); painted IN PLACE at the
    // press, so a keyboard person's focus stays on it
    const goBusy = () => K.wait != null && K.wait === K.acts;
    const goInner = () => (goBusy() ? escHtml(t('Making the folder…')) : `${UI_ICONS.check} ${escHtml(kind === 'file' && !L().dirs[K.sel] ? t('Choose this file') : t('Choose this folder'))}`);
    const paintGo = () => { const b = footEl.querySelector('[data-act="go"]'); if (!b) return; b.innerHTML = goInner(); if (goBusy()) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy'); };
    // B-0a7f (主开发 r6136) — A LATE DRAW NEVER TAKES WHAT A PERSON IS TYPING, NOR THE FOCUS THE PERSON HOLDS. The make box is drawn from
    // K.mk, but what was typed in it lives only in its input: a draw that re-makes the right pane carries that name over, and a draw that
    // follows an awaited listing (drawLate) leaves a pane the person is typing in as it is — the input itself, its caret, its focus and an
    // IME composition — drawing the tree and the foot alone (the tree-alone form below)
    const typingIn = () => { const i = rightEl.querySelector('.pf-mk-name'); return !!i && (document.activeElement === i || i.value !== ''); };
    const draw = () => { const sc = treeEl.scrollTop; treeEl.innerHTML = treeHTML(); treeEl.scrollTop = sc; const typed = rightEl.querySelector('.pf-mk-name')?.value || ''; rightEl.innerHTML = rightHTML(); if (typed) { const j = rightEl.querySelector('.pf-mk-name'); if (j) j.value = typed; } footEl.innerHTML = footHTML(); };
    const drawLate = () => { if (typingIn()) { drawTree(); footEl.innerHTML = footHTML(); } else draw(); };
    const select = async (p) => { K.sel = p; K.mk = false; draw(); if (!L().dirs[p] || !L().dirs[p].kids || (kind === 'file' && !L().dirs[p].files) || !L().dirs[p].files) { await listNode(p); if (K.sel === p) drawLate(); } };
    // r5715 (主开发 — THE LATER ACT WINS): every road by which the PERSON moves the selection counts one act (K.acts); a make remembers
    // the count it was sent at, and its answer — or a press waiting on it — takes the made folder only while that count stands.
    // r5728: a click on the folder (or the file) ALREADY selected moves nothing and is no act — to unfold it and watch the new folder
    // come is not «something else»; a DOUBLE click stays an act (the person saying «this one»)
    const choose = (p) => { if (p !== K.sel) K.acts++; return select(p); };
    const drawTree = () => { const sc = treeEl.scrollTop; treeEl.innerHTML = treeHTML(); treeEl.scrollTop = sc; };   // the tree alone: a pane the person may be typing in is left as it is
    const toggle = async (p) => { if (K.open.has(p)) K.open.delete(p); else { K.open.add(p); if (!L().dirs[p] || !L().dirs[p].kids) await listNode(p); } drawLate(); };
    treeEl.addEventListener('click', (e) => {
      const tg = e.target.closest('[data-tog]'); if (tg) { e.stopPropagation(); toggle(tg.dataset.tog); return; }
      const n = e.target.closest('[data-sel]'); if (n) { const p = n.dataset.sel; if (!K.q.trim()) K.open.add(p); choose(p); }
    });
    treeEl.addEventListener('dblclick', (e) => { const n = e.target.closest('[data-sel]'); if (n) { K.acts++; K.sel = n.dataset.sel; go(); } });
    rightEl.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-act]');
      if (a && a.dataset.act === 'mk') { K.mk = true; draw(); rightEl.querySelector('.pf-mk-name')?.focus(); return; }
      if (a && a.dataset.act === 'mk-x') { K.mk = false; draw(); return; }
      if (a && a.dataset.act === 'mk-go') { mkGo(); return; }
      const f = e.target.closest('[data-file]'); if (f) { if (f.dataset.file !== K.sel) K.acts++; K.sel = f.dataset.file; footEl.innerHTML = footHTML(); rightEl.querySelectorAll('.pf-pv-row.sel').forEach((x) => x.classList.remove('sel')); f.classList.add('sel'); return; }
      const d = e.target.closest('[data-sel]'); if (d) { K.open.add(K.sel); choose(d.dataset.sel); }
    });
    rightEl.addEventListener('keydown', (e) => { if (e.target.classList.contains('pf-mk-name') && e.key === 'Enter' && !imeOwnsKey(e) && !e.isComposing) { e.preventDefault(); mkGo(); } });
    // r5671 + r5715 (主开发 — WHAT A PERSON MADE IS WHAT THEIR NEXT PRESS COMMITS, UNLESS THEIR OWN LATER ACT CHOSE SOMETHING ELSE): the
    // make in flight, ONE a picker (a second Enter is the same make; a second NAME asked meanwhile is said, never dropped unsaid). The make
    // remembers the person's selection acts it was sent at. Its answer marks the made folder in this page's world (as the field's own
    // create at use does, the world's revision moved) and SELECTS it only while those acts stand: a person who chose another folder
    // meanwhile keeps it, the tree shows the made folder. The parent's re-listing follows, deciding nothing. A make that fails says why where
    // the make speaks, or (that place gone: another folder chosen, the box or the picker closed) in a toast, never nowhere.
    // → { ok: true, path } | { ok: false }
    let making = null, makingAt = 0, makingName = '';
    const sayMk = (words) => {
      const m2 = shell.live() && rightEl.querySelector('.pf-pv-mk');
      if (!m2) { showToast(words, { type: 'error' }); return; }
      const er = m2.querySelector('.pf-bad') || m2.appendChild(Object.assign(document.createElement('span'), { className: 'pf-bad' })); er.textContent = words;
    };
    function mkGo() {
      const inp = rightEl.querySelector('.pf-mk-name'); const nm = String(inp && inp.value || '').trim();
      if (making) {
        if (nm && nm !== makingName) sayMk(t('{name} was not made: another folder was still being made — make it again once that one is there', { name: nm }));
        return making;
      }
      if (!nm || /[\\/]/.test(nm) || nm === '.' || nm === '..') { inp?.focus(); return Promise.resolve({ ok: false }); }
      const dir = L().dirs[K.sel] ? K.sel : parentOf(K.sel);
      const np = joinPath(dir, nm);
      const at = K.acts;
      const mine = (async () => {
        const r = await fetchJson('/api/mkdir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: fromTilde(L().home, np), host: hk() || undefined }) });
        if (!r || r.error) { sayMk(t('Could not create {path}: {err}', { path: np, err: (r && r.error) || t('server unreachable') })); return { ok: false }; }
        const W = world(hk()), Lw = W.L;
        if (!Lw.dirs[np]) Lw.dirs[np] = { kids: [], fileCount: 0, mtime: Date.now() };
        if (Lw.dirs[dir] && Array.isArray(Lw.dirs[dir].kids) && !Lw.dirs[dir].kids.includes(nm)) Lw.dirs[dir].kids.push(nm);
        moved(W);
        if (K.acts === at) { K.open.add(dir); select(np); }   // the selection as the make found it: the made folder, now (its own listing, the preview, follows)
        else if (shell.live()) drawTree();
        listNode(dir).then(() => { if (!shell.live()) return; if (K.acts === at) drawLate(); else drawTree(); }, () => { });
        return { ok: true, path: np };
      })();
      making = mine; makingAt = at; makingName = nm;
      mine.then(() => { if (making === mine) making = null; }, () => { if (making === mine) making = null; });
      return mine;
    }
    footEl.addEventListener('click', (e) => { const a = e.target.closest('[data-act]'); if (!a) return; if (a.dataset.act === 'cancel') shell.close(); if (a.dataset.act === 'go') go(); });
    let qTimer = null;
    qIn.addEventListener('input', () => { if (qIn._c) return; K.q = qIn.value; clearTimeout(qTimer); draw(); qTimer = setTimeout(() => { const save = input.value; pickerAsk(K.q).then(() => { if (input.value === save) drawLate(); }); }, DEBOUNCE_MS); });
    qIn.addEventListener('compositionstart', () => { qIn._c = true; });
    qIn.addEventListener('compositionend', () => { qIn._c = false; qIn.dispatchEvent(new Event('input')); });
    // r5671 + r5715: A PRESS made while a make is out, the selection as the make found it, WAITS for that make's own answer and commits the
    // made folder (the pressed button says the work meanwhile: no disabled button, no hint); a make that fails commits nothing (its error
    // is said) and the picker stays open. A press after the person chose ANOTHER folder (a click then the press, or a double click)
    // commits that choice at once, never waiting. While a press waits, the person's own later act decides: a Cancel commits nothing, a
    // folder chosen again stays chosen in the open picker.
    async function go() {
      if (making && K.acts === makingAt) {
        const at = K.acts;
        K.wait = at; paintGo();
        const m = await making.catch(() => ({ ok: false }));
        if (K.wait === at) K.wait = null;
        if (typeof shell.live === 'function' && !shell.live()) return;   // closed meanwhile (a Cancel after the press): the later act wins, nothing committed
        if (K.acts !== at) return;
        if (!m || !m.ok) { paintGo(); return; }
        K.sel = m.path;
      }
      try { localStorage.setItem(memKey(), L().dirs[K.sel] ? K.sel : parentOf(K.sel)); } catch { }
      const p = K.sel;
      st.picking = false;
      picked = true;
      shell.close();
      giveTick(false);
      set(p, { commit: true, how: 'picker' });
    }
    draw();
    // B-0a7f: the person's own acts since the open (a press, a click, a key, typed text inside the picker) — the search box takes the focus
    // at the opening's end only when there was none, and never from a make box the person is typing in
    let acted = false; const actedNow = () => { acted = true; };
    const ACTS = ['pointerdown', 'click', 'keydown', 'input'];
    for (const ev of ACTS) dialog.addEventListener(ev, actedNow, true);
    await Promise.all([listNode(K.sel), K.sel !== '~' ? listNode('~') : null, ...[...K.open].filter((p) => p !== K.sel && p !== '~').map(listNode)]);
    if (K.q) await pickerAsk(K.q);
    drawLate();
    for (const ev of ACTS) dialog.removeEventListener(ev, actedNow, true);
    if (!shell.live()) return;
    (K.q ? qIn : treeEl.querySelector('.pf-tn.sel:not(.pin)') || qIn)?.scrollIntoView?.({ block: 'center' });
    if (!acted && !typingIn()) qIn.focus();
  }
  pickBtn?.addEventListener('click', (e) => { e.preventDefault(); openPicker(); });

  /* ── the handle ── */
  /* the door's inputs moved (a group, the name, the machine): the ranking is recomputed and the chips drawn once, forced; what is asked
     is the model's 'refresh' row (src/path-field-model.js: the answer stands, stale; a text asked before with no answer on this machine
     is asked, debounced; a field never asked stays quiet — A1; a stopped run only after REFRESH_AFTER_STOP_MS; an open list at once) */
  function refresh() {
    memo = { key: '', m: null };
    fire({ type: 'refresh' });   // the MODEL: the answer stands (stale); asked again only as its rows say
    st.chipsAt = ''; paintChips(true);
  }
  function destroy() {
    st.destroyed = true; clearTimeout(st.timer); clearTimeout(st.probeTimer); st.ctl?.abort?.(); for (const c of st.ctls.values()) c.abort(); st.ctls.clear();
    fire({ type: 'destroyed' }); st.pctl?.abort?.(); st.probeCtl?.abort?.(); st.treeCtl?.abort?.(); answer([...waiters.keys()], null);   // r1399 (1): its chips' probe and its picker tree's listings leave the page's gate with it   // the model's timers disarmed: no ask after the page is gone; every press still waiting hears «nothing»
    // lane dialog-yield r5: ITS OPEN PICKER GOES WITH IT, said — a pick there would land in no field (37c1b566: a Task Detail row
    // removed while its picker was open kept the picker, and the pick was dropped in silence)
    if (st.picker && st.picker.live()) { const pk = st.picker; st.picker = null; st.picking = false; pk.close(); showToast(t('The field this picker was for is gone — the picker closed and nothing was written')); }
    st.outside?.(); st.outside = null;
    window.removeEventListener('resize', onReflow); window.removeEventListener('scroll', onReflow, true);
    input.removeEventListener('input', onInput);
    list.remove();
  }
  // B-5736's follow (主开发 r1218, the law «lower friction for a person's own step»): THE PRODUCT'S OWN SUGGESTION IS MEANT — a door that
  // prefills the box with its own suggestion (`suggests`) gives the «create» choice FOR that path: while the box still holds it untouched
  // a press creates it in one go (the tick is shown, in the field's words); a path the person typed keeps the tick rule (B-f3a1: the tick
  // belongs to the path it was given for — any other text drops it for good)
  if (createMode === 'ask' && typeof o.suggests === 'string' && o.suggests.trim() && input.value === o.suggests) giveTick(true, o.suggests.trim());
  paint();   // the chips row waits for refresh() (a field is built while the page boots — no fetch then)
  // B-ckpt61 A1 (主开发 21:51Z): a field BUILT over a saved text asks NOTHING at its build — its line stays quiet (status pending: a form
  // still refuses) until a person touches it, a commit, or a refresh with the list open; a text SET from outside (set / setDerived) asks at once
  if (hk() && !HOSTS.names) hostNamesLoaded().then(() => { if (!st.destroyed) paint(); }); // the machine's name, once the list answers
  const setDerived = (text, { note = '', commit: c = false } = {}) => set(text, { commit: c, how: 'derived', derived: { note } });
  const picking = () => !!(st.picking || (st.picker && st.picker.live()));   // its picker open, or its listing on the way (lane dialog-yield r6: a repaint keeps such a field)
  // lane dialog-yield r7: the person is IN the field — its box focused (or a press in its list / line / picker), its list open,
  // words typed in it, or its picker open. A caller that repaints keeps such a field (r6 kept only the typed or picking one: an
  // EMPTY box with its suggestion list open was rebuilt under the person and the list closed). `ae` = the active element as the
  // caller read it before it emptied its body (emptying it moves the focus out of the box)
  const inUse = (ae = document.activeElement) => !st.destroyed && !!(inside(ae) || st.open || input.value.trim() || picking());
  const handle = { el: wrap, input, trace: () => st.trace.slice(), value: () => valueFor(st.committed, tickKeyNow(), st.valueAt), verdict: () => { emitState(); return st.verdict; }, commit: () => commit('api'), set, setDerived, refresh, open, close, ensure, destroy, picking, inUse };
  input._pathField = handle;
  return handle;
}

/** THE PALETTE'S /path (src/lib/session-palette.js): the same candidates for a typed path, without a field — this
 *  machine, the person's Task Groups offered, the recent folders. → Promise<[{ path, display, chip, isNew }]> (≤ limit) */
export async function pathSuggest(text, { limit = 8 } = {}) {
  installDocListeners();
  await localHome();
  const W = world('');
  const groups = appGroups([]).map((g) => ({ ...g, folders: g.folders.map((f) => (HOST_ROW.test(f) ? f : toTilde(LOCAL.home, stripSlash(f)))), context: g.context ? toTilde(LOCAL.home, stripSlash(g.context)) : null }));
  const by = new Map();
  for (const s of window.app?.sidebar?._allSessions || []) { if (!s || !s.cwd || s.host) continue; const c = by.get(s.cwd) || { path: toTilde(LOCAL.home, s.cwd), count: 0, last: 0 }; c.count++; const at = Number(s.startedAt || 0); if (at > c.last) c.last = at; by.set(s.cwd, c); }
  const recent = [...by.values()].sort((a, b) => b.last - a.last).map((r) => ({ path: r.path, count: r.count, when: whenWords(r.last) }));
  const inp = () => ({ bases: [{ path: '~', label: t('home') }], groups: groups.map((g) => groupOn(g, W.L)), recent, listing: W.L, name: '', machine: '', files: false, self: W.self });
  const q = String(text || '').trim();
  const d = await gatedFetch(`/api/dir-complete?path=${encodeURIComponent(q)}&bases=${encodeURIComponent('["~"]')}&probe=${encodeURIComponent('[]')}&q=&kind=folder`, {}, { field: 'palette', by: 'person' });   // the palette's /path: the person typing
  if (d && d.listing) { mergeInto(W, d.listing); if (d.self) W.self = d.self; }
  const m = rankCandidates(q, inp());
  const rows = m.resolved.map((r) => ({ path: r.path, chip: { key: 'dir', params: {} } })).concat(m.rows);
  const seen = new Set(); const out = [];
  for (const r of rows) { if (seen.has(r.path)) continue; seen.add(r.path); out.push({ path: fromTilde(LOCAL.home, r.path), display: r.path, chip: chipText(r.chip), isNew: !!r.isNew }); if (out.length >= limit) break; }
  if (!out.length && q) out.push({ path: fromTilde(LOCAL.home, q.startsWith('~') ? q : q), display: q, chip: '', isNew: true });
  return out;
}
