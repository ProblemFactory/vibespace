// THE VAULT WINDOW'S «Automation keys» (design q-046 L1, lane automation-keys-core — the owner 2026-10-19: "之后相关可以用作自动化的
// API 都提供专门的 key 授权，存在 vault 里，内部 agent 可以被单项授权这个 key，全程不需要我看到 key"). VibeSpace's own keys: 铸造… (a name
// + the verbs it may do — the closed table), 授权给… (a multi-select picker of the live conversations and the Task Groups; a
// grant's chip ✕ takes it back), 撤销 (every grant stops, the value leaves the vault). The VALUE is never drawn here: the row's
// own 「显示」 (src/lib/vault-window.js, behind 验证是你) is the one road out, ONLY to hand to an outside party — the row says so.
// Every door is a person's (GET/POST /api/automation/… — an agent's token is refused human_only).
// Lane automation-open-limits (the q-048 verify's M2): a key that OPENS conversations carries LIMITS — the folders (a picker over
// the hub's file tree, multi), the accounts (any, or a multi-select of the roster), the permission modes and the models (from the
// harness tables; models any or chips) and the modes it may open — picked in 铸造…, edited in 边界…; a key minted before limits
// reads as folderless and shows 「Limits not set」 until the owner sets its bounds (it refuses every open meanwhile — q-049
// M1). 审计… lists the key's audit lines (a refused open with its code). Lane automation-open-permission-resolve (q-049 M2): the
// picker's `default` row says what the CLI's own setting is NOW (the hub resolves it per folder) — the hub refuses an open whose
// resolved mode the key does not list.
// Lane key-instance-scope (the owner 2026-10-20 「key 应该可以被授权在整个 vibe space 上工作」): every 授权给 chip carries the grant's REACH
// as a chip of its own — 只有它开的会话 (the default) · 这些岗位的会话 (its Task Groups) · 整个 VibeSpace (RED, its title: this key may
// act on every conversation here, including yours); a click opens the reach dialog (the same store write the first-use
// card makes — POST /api/automation/grants/:id/reach); 授权给… picks the reach of the grants it adds.
// Lane key-folder-picker-all (the owner 2026-10-21: 「这个不能选"所有路径"嘛？或者至少"所有子文件夹"吧。」 and 「我之前授权给你的 key 似乎
// 没法改变"能做什么"」): 编辑… on every key changes its verbs (the mint's checkboxes) and — while 开一个对话 or 恢复一个对话 is ticked — its
// limits, through the mint's own rules (POST …/keys/:id/edit); the folders offer 「所有路径」 (exactly `['/']`, red-tinted)
// or 「只有这些文件夹（含子文件夹）」 (the browser), and every folder says it covers its subfolders.
// Lane key-grant-everyone (the owner 2026-10-26: 「Vault 里的自动化 key 没有办法保存给整个 vibespace 这个权限」): 授权给… offers ALL
// AGENTS (the picker's first row — subject `everyone:*`: every conversation here, the ones started later included; its «除了»
// leaves members out), drawn as the grants list's FIRST row 「所有 agent」 (never the bare subject — the audit says it too); and
// a 保存 whose reach rows changed while it ADDS no grant is refused by name — it used to say 已保存 and write nothing.
// Lane vault-key-row-compact (the owner 2026-10-21 05:4xZ: 「授权很多的时候，这个界面需要优化一下」 — two grants already made the row
// a wall of text): the row is a HEAD + folds, bounded. The head's chips COUNT — 「N 个动作」 (the verbs open as a popover grouped
// by family, 编辑… beside) and 「授权给 N 个」 (the grants open IN PLACE as a bounded list: about five rows, the rest scroll, a
// filter past eight, ended conversations dim with ONE 清理已结束的授权 — remembered per key for this page); the limits are ONE
// line of words where an unrestricted set says 任何 and more than three picks say 「N 种」 (the names in its title).
import { notSignIn } from './person-input.js'; // B-b589 (c): the chrome's own boxes that are no sign-in wear the «not a sign-in» marks
import { t } from './i18n.js';
import GM from '../grant-model.js'; // PURE — row B-96a4: livingOf
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { valueWord, modelLabelWords } from './value-words.js'; // lane ui-language: an owner's act (key.mint …) in words (the walk's vault-grants-1)
import { fetchJson, showToast, showConfirmDialog, createModalShell, createPopover, readAnswer } from './utils.js';
import { SCOPES, ALL_PATHS, normPath, limitSetView, verbFamilies, grantOrder, byItself, EVERYONE_SUBJECT } from '../automation-keys.js'; // PURE: the closed table of verbs (their words); `/` = 「所有路径」; lane vault-key-row-compact: a limit's set in words, the verbs' families, the grants' order
import { NOT_SAVED, nowLine, oneSave, onePress, changedLine, savesOver } from './save-over.js'; // rows B-acf4, B-708a: the words of a form whose list was changed elsewhere, and its one Save at a time
import { sameField, LIST_CHANGED } from '../list-stamp.js'; // PURE (row B-acf4): a form read again after a Save that was refused because its list was changed elsewhere
import { BACKEND_META } from './agent-meta.js';
import { enterSubmits } from './chat-enter-keys.js'; // an Enter that ends an IME composition never submits
import { vaultWaitLine } from './vault-unlock.js'; // lane vault-slow-load: the audit says it is reading
import { principalPicker } from './principal-picker.js'; // lane grants-unify: 授权给… is THE picker (with its «除了» row)
import { goneGroupWords, subjectsNamed } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import { rowToPick, principalOfRow, exceptRemoved, seenAgain } from './principal-picker-model.js'; // lane grants-unify: a stored exception drawn, a pick written
import { asksOnRow, asksOnPage, itselfLines } from './vault-asks.js'; // row B-36ef: what of the files there answers in the person's place
import { REACH_CHOICES, reachWord, reachTitle, kindOf, groupsOf } from './automation-reach.js'; // lane key-instance-scope: ONE spelling of the reach's words
import { teamPlaces } from './team-places.js';   // row B-5418: who has it through a team, under the list
import { teamChip } from './team-words.js';   // …and in the key's row

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const verbWord = (verb) => { const s = SCOPES.find((x) => x.verb === verb); return s ? t(s.label) : verb; };
const whenText = (ms) => when(ms, { seconds: true });
const failWords = (r) => (r && r.grantHalf ? r.error : t('Not done — {reason}', { reason: (r && (r.error || r.code)) || t('server unreachable') }));   // B-574d: which half stands is a sentence of its own (utils.js grantHalfWords)
/** …of a Save of a form whose key or grant is not there any more, or stands otherwise and could not be read again (row B-acf4): in the person's language */
const goneWords = (r) => (r && r.code === 'key_revoked' ? t('The key was revoked — mint a new one in the Vault window and grant it') : r && r.code === 'not_found' ? t('This grant was taken back while the dialog was open, so nothing was saved.') : r && r.code === LIST_CHANGED ? NOT_SAVED() : failWords(r));
const post = (url, body = {}) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const OPEN_VERB = 'conversations.open', RESUME_VERB = 'conversations.resume';
/** The verbs a key's limits judge: an opening by all of them, a resume by its permission modes. */
const limited = (scopes) => scopes.includes(OPEN_VERB) || scopes.includes(RESUME_VERB);
const FRESH_LIMITS = { cwdRoots: [], accounts: [], permissionModes: ['default'], models: 'any', modes: ['chat'], brings: ['without'] };   // PURE DEFAULT_LIMITS — a fresh key's
const MODE_WORDS = { chat: () => t('Chat'), terminal: () => t('Terminal') };
const SUBSCRIPTION = 'subscription';
const joinPath = (dir, name) => (dir === '/' ? '/' + name : `${dir}/${name}`);
let akFolderSeq = 0;   // the folders' two radios get a group name of their own per editor
/** A key's folders in words: 「所有路径」 for `/`, else each root «及子文件夹» (a root always covered its subfolders). */
const folderWords = (roots) => (roots.includes(ALL_PATHS) ? t('All paths') : roots.length ? roots.map((r) => `${r} ${t('and its subfolders')}`).join(', ') : t('none'));
/** A labelled checkbox (the window's multi-select rows) → { node, cb }. */
function limitPick(value, words, checked, cls = 'vw-ak-pick') {
  const lab = el('label', cls);
  const cb = el('input');
  cb.type = 'checkbox'; cb.value = value; cb.checked = !!checked;
  lab.append(cb, el('span', null, words));
  return { node: lab, cb };
}
/** The choices of one limit (the harness tables' rows, deduped by value) plus what the key already holds that no table
 *  lists now (an edit never drops a stored pick by itself). */
function choiceRows(rows, held) {
  const out = [];
  for (const r of rows || []) if (r && r.value && !out.some((x) => x.value === r.value)) out.push({ value: r.value, label: r.label, backends: [r.backend], ...(r.named ? { named: r.named } : {}) });
  else if (r && r.value) out.find((x) => x.value === r.value).backends.push(r.backend);
  for (const v of Array.isArray(held) ? held : []) if (!out.some((x) => x.value === v)) out.push({ value: v, label: v, backends: [] });
  return out;
}
const choiceWord = (r) => (r.value === 'default' ? t("The program's own setting") : t(r.label));   // q-049 M2: `default` = the mode the CLI's own settings give in that folder: the hub reads it, judges it, and starts the conversation in it by name
// lane automation-open-permission-resolve (q-049 M2): the PICKER's `default` row says what the CLI's own setting IS right now —
// the hub resolves it for the key's first folder (the hub's own folder for a fresh key): 「照程序自己的设置（现在是：X）」; X = the
// harness table's word for the resolved mode. Where no settings file picks one, an opening that names none is started in the one that asks, by name, in a chat and in a terminal alike (src/server/automation-engine.js: what is judged is what runs), and the row says that.
const modeWord = (mode, ch) => { if (mode === 'default') return t('Ask every time'); const r = choiceRows((ch && ch.permissionModes) || [], []).find((x) => x.value === mode); return r ? t(r.label) : mode; };
const pickWord = (r, now, ch) => (r.value !== 'default' ? t(r.label) : now && now.mode ? t(now.layer ? "The program's own setting (now {mode})" : "The program's own setting (it has none, so: {mode})", { mode: modeWord(now.mode, ch) }) : t("The program's own setting"));
const nowTitle = (now) => (now.layer && now.layer.file ? t('Set in {file}', { file: now.layer.file }) : t('None of its settings files sets a permission mode. A conversation that is opened with this key and names none asks every time.'));
/** one value of a limit, in words: the row's line and a form's «Now» line */
const limitWords = (ch) => ({
  accounts: (id) => (id === SUBSCRIPTION ? t("The program’s own sign-in") : ((ch.accounts || []).find((a) => a.id === id) || {}).name || id),
  permissionModes: (v) => { const r = choiceRows(ch.permissionModes, [v]).find((x) => x.value === v); return r ? choiceWord(r) : v; },
  models: (x) => (x === 'default' ? t("The program's own setting") : x), modes: (m) => (MODE_WORDS[m] ? MODE_WORDS[m]() : m), scopes: verbWord, brings: () => t('not allowed'), asks: () => t('Yes'),
});
/** …and several of them side by side. A mode's name may hold a comma («Allow everything, never ask»), so those stand apart by a stroke */
const sideBySide = (field, names) => names.join(field === 'permissionModes' ? ' / ' : ', ');
/** the agents the tables offer permission modes or models for (row B-5418: «any» of a key limited to all of them) */
const agentIds = (ch) => [...new Set([...((ch && ch.permissionModes) || []), ...((ch && ch.models) || [])].map((r) => r && r.backend).filter(Boolean))];
const agentWord = (id) => (BACKEND_META[id] && BACKEND_META[id].label) || id;
/** A key's limits in words (the row's ONE line), one part per field — names only: folders, account names, the table's
 *  words. Lane vault-key-row-compact: a set equal to everything the tables offer now says 任何 (PURE limitSetView — its
 *  names in the title), more than three picks say 「N 种」 (the names in the title); never the full enumeration. → [<span>]. */
function limitsParts(limits, data) {
  const ch = (data && data.limitChoices) || {}, { accounts: acct, permissionModes: perm } = limitWords(ch);
  const tables = { accounts: [SUBSCRIPTION, ...(ch.accounts || []).map((a) => a.id)], permissionModes: choiceRows(ch.permissionModes, []).map((r) => r.value), models: choiceRows(ch.models, []).map((r) => r.value) };
  const part = (field, label, v, table, word) => {
    const w = limitSetView(v, table);
    const names = w.names.map(word);
    const span = el('span', 'vw-ak-lim', `${label}: ${w.any ? t('any') : w.count ? t('{n} kinds', { n: w.n }) : sideBySide(field, names) || t('none')}`);
    span.dataset.field = field;
    if ((w.any && names.length) || w.count) span.title = sideBySide(field, names);
    return span;
  };
  const said = (field, words) => { const s = el('span', 'vw-ak-lim', words); s.dataset.field = field; return s; };
  // row B-5418: which agents, and how many run at a time, are said where they are set (the form has no field for them yet); a key without them reads as before
  return [
    said('cwdRoots', `${t('Folders')}: ${folderWords(limits.cwdRoots || [])}`), ...(Array.isArray(limits.agents) ? [part('agents', t('Agents'), limits.agents, agentIds(ch), agentWord)] : []), part('accounts', t('Accounts'), limits.accounts, tables.accounts, acct), part('permissionModes', t('Permission modes'), limits.permissionModes, tables.permissionModes, perm),
    part('models', t('Models'), limits.models, tables.models, limitWords(ch).models), part('modes', t('Modes'), limits.modes, ['chat', 'terminal'], limitWords(ch).modes),
    ...(limits.running === undefined ? [] : [said('running', t('At most {n} running at a time', { n: limits.running }))]),
  ];
}

/** THE LIMITS EDITOR (铸造… and 编辑…) → { node, value() }. `initial` null = a fresh mint: the editor starts from a fresh
 *  key's limits and NOTHING changes until the owner saves (a pre-limits key now reads as those same folderless limits). */
function limitsEditor(initial, data, now = null, beside = {}) {   // beside: a field → its «Now» line (a form read again)
  const sec = (field, words) => [el('div', 'vw-ak-sec', words), ...(beside[field] ? [beside[field]] : [])];
  const ch = (data && data.limitChoices) || { accounts: [], permissionModes: [], models: [] };
  const L = initial || FRESH_LIMITS;
  const box = el('div', 'vw-ak-limits');
  // FOLDERS — lane key-folder-picker-all: two choices ABOVE the browser — 「所有路径」 (exactly `['/']`: any folder here, your
  // home included — red-tinted, its title says so) and 「只有这些文件夹（含子文件夹）」: a picker over the hub's file tree (GET
  // /api/files, the file explorer's door), multi — each added folder a chip that says it covers its subfolders
  const roots = (L.cwdRoots || []).filter((r) => r !== ALL_PATHS);
  const seg = el('div', 'vw-ak-seg');
  const segName = `vw-ak-folders-${++akFolderSeq}`;
  const segPick = (value, words, cls) => { const lab = el('label', `vw-ak-pick ${cls}`); const rb = el('input'); rb.type = 'radio'; rb.name = segName; rb.value = value; lab.append(rb, el('span', null, words)); seg.append(lab); return { node: lab, rb }; };
  const allPick = segPick('all', t('All paths'), 'vw-ak-allpaths');
  allPick.node.title = t('Any folder on this VibeSpace, including your home');
  const somePick = segPick('some', t('Only these folders (with their subfolders)'), 'vw-ak-somepaths');
  allPick.rb.checked = (L.cwdRoots || []).includes(ALL_PATHS);
  somePick.rb.checked = !allPick.rb.checked;
  const some = el('div', 'vw-ak-some');
  const syncSeg = () => { some.hidden = allPick.rb.checked; };
  allPick.rb.onchange = syncSeg; somePick.rb.onchange = syncSeg;
  const chips = el('div', 'vw-ak-roots');
  const drawRoots = () => chips.replaceChildren(...(roots.length ? roots.map((r) => {
    const c = el('span', 'vw-ak-chip vw-ak-root');
    c.dataset.root = r;
    const x = el('button', 'vw-ak-x', '✕');
    x.type = 'button'; x.title = t('Remove'); x.setAttribute('aria-label', x.title);
    x.onclick = () => { roots.splice(roots.indexOf(r), 1); drawRoots(); };
    c.append(el('span', null, r), el('span', 'vw-ak-sub', t('and its subfolders')), x);
    return c;
  }) : [el('span', 'vw-ak-none', t('No folder yet'))]));
  drawRoots();
  const here = el('div', 'vw-ak-here');
  const up = el('button', 'vw-btn vw-ak-up', '↑');
  up.type = 'button'; up.title = t('Parent folder'); up.setAttribute('aria-label', up.title);
  const pathIn = el('input', 'vw-ak-path');
  pathIn.type = 'text'; notSignIn(pathIn); pathIn.spellcheck = false; pathIn.setAttribute('aria-label', t('Folder'));
  const add = el('button', 'vw-btn vw-ak-add-root', t('Add this folder and its subfolders'));
  add.type = 'button';
  here.append(up, pathIn, add);
  const dirs = el('div', 'vw-ak-dirs');
  let cur = '', goSeq = 0;
  // B-1217 (5): a listing lands only if it is the LAST one asked (an earlier answer coming late never draws over a later one), and
  // it never overwrites a path typed while it was on its way (a folder pasted before a slow hub's first listing answered was
  // replaced by that listing's folder, and 加入 added the wrong folder to the key's limits)
  const go = async (p) => {
    const mine = ++goSeq, typed = pathIn.value;
    const r = await fetchJson(`/api/files${p ? `?path=${encodeURIComponent(p)}` : ''}`);
    if (mine !== goSeq) return;
    if (!r || r.error || !Array.isArray(r.items)) { showToast(failWords({ error: r && r.error }), { type: 'error' }); return; }
    cur = String(r.path || p || '/');
    if (pathIn.value === typed) pathIn.value = cur;
    dirs.replaceChildren(...r.items.filter((i) => i && i.isDirectory).slice(0, 300).map((i) => {
      const b = el('button', 'vw-ak-dir', i.name);
      b.type = 'button'; b.dataset.path = joinPath(cur, i.name);
      b.onclick = () => go(b.dataset.path);
      return b;
    }));
  };
  up.onclick = () => go(cur.replace(/\/[^/]+\/?$/, '') || '/');
  pathIn.onkeydown = (e) => { if (enterSubmits(e)) { e.preventDefault(); go(pathIn.value.trim()); } };
  add.onclick = () => {
    const p = pathIn.value.trim() || cur;
    if (!p.startsWith('/')) { showToast(t('A folder is an absolute path'), { type: 'error' }); return; }
    if (/^\/+$/.test(p)) { allPick.rb.checked = true; syncSeg(); return; }   // the root itself IS 「所有路径」 — said as such, never a bare `/` chip
    if (!roots.includes(p)) { roots.push(p); drawRoots(); }
  };
  some.append(chips, here, dirs);
  syncSeg();
  box.append(...sec('cwdRoots', t('Folders')), seg, some);
  go(roots[0] || '');
  // ACCOUNTS — any, or a multi-select of the roster (+ the CLI's own login); a fresh key has none until the owner picks
  const acctAny = limitPick('any', t('Any account'), L.accounts === 'any', 'vw-ak-pick vw-ak-acct-any');
  const acctList = el('div', 'vw-ak-accts');
  const held = Array.isArray(L.accounts) ? L.accounts : [];
  const acctRows = [{ id: SUBSCRIPTION, words: t("The program’s own sign-in") }, ...(ch.accounts || []).map((a) => ({ id: a.id, words: `${a.name} · ${a.id}` }))];
  for (const id of held) if (!acctRows.some((a) => a.id === id)) acctRows.push({ id, words: id });
  const acctBoxes = acctRows.map((a) => { const p = limitPick(a.id, a.words, held.includes(a.id)); acctList.append(p.node); return p.cb; });
  const syncAcct = () => { acctList.hidden = acctAny.cb.checked; };
  acctAny.cb.onchange = syncAcct; syncAcct();
  box.append(...sec('accounts', t('Accounts')), acctAny.node, acctList);
  // PERMISSION MODES — checkboxes from the harness tables (default = the harness's own: the open names none)
  // a mode only some harnesses offer says whose it is (Codex's 只看，不改 beside Claude's 只做计划); one every harness offers says nothing
  const permList = el('div', 'vw-ak-perms');
  const permHarnesses = [...new Set((ch.permissionModes || []).map((r) => r.backend))];
  const whose = (r) => (r.backends.length && r.backends.length < permHarnesses.length ? ` · ${r.backends.map((b) => (BACKEND_META[b] && BACKEND_META[b].label) || b).join(', ')}` : '');
  const permBoxes = choiceRows(ch.permissionModes, L.permissionModes).map((r) => { const p = limitPick(r.value, pickWord(r, now, ch) + whose(r), (L.permissionModes || []).includes(r.value)); if (r.value === 'default' && now) { p.node.title = nowTitle(now); p.node.dataset.now = now.mode; } permList.append(p.node); return p.cb; });
  const permPart = el('div', 'vw-ak-permpart');   // (alone on the page while the key resumes and does not open: limitsFollowOpen)
  permPart.append(...sec('permissionModes', t('Permission modes')), permList,
    el('div', 'vw-ak-hint', t("A folder's own allow rules and hooks still apply in every mode: where they allow everything, a conversation asks nothing. A conversation this key resumes starts in the mode you saved for it, else in the one it ran in, if that mode is ticked here.")),
    ...itselfLines(ch, L));   // row B-36ef: a program that has no way to ask, or asks by its own setting alone, says so here
  // …AND THE CURE BESIDE WHAT THE FILES SAY (row B-36ef U3, 主开发 r18726): off for every key. Under Edit… the files' own lines stand right above it
  const each = limitPick('each', t('Ask me also where a file allows every command, or a whole tool'), !!L.asks && L.asks !== 'any', 'vw-ak-pick vw-ak-asks-each');
  permPart.append(...(beside.asks ? [beside.asks] : []), each.node, el('div', 'vw-ak-hint', t('For chats of Claude Code on this machine that start in a mode that asks. If the mode or one of the files changes while a chat runs, that counts from its next start. What a file allows for one command alone, such as “git push”, goes on without a question, unless a file lets every command through. What a skill, a hook or Claude Code’s own sandbox lets through may go on too. The rules of Codex are not asked about.')));
  box.append(permPart);
  // MODELS — any, or chips: the harness tables' models + another id typed in
  const modelAny = limitPick('any', t('Any model'), L.models === 'any', 'vw-ak-pick vw-ak-model-any');
  const modelList = el('div', 'vw-ak-models');
  const modelBoxes = [];
  const addModel = (r, checked) => { const p = limitPick(r.value, r.value === 'default' ? t("The program's own setting") : r.value, checked, 'vw-ak-pick vw-ak-model'); p.node.title = r.named ? modelLabelWords({ id: r.value, label: r.label, named: r.named }, t) : t(r.label); modelList.insertBefore(p.node, modelMore); modelBoxes.push(p.cb); return p.cb; };
  const modelMore = el('div', 'vw-ak-here');
  const modelIn = el('input', 'vw-ak-path vw-ak-model-in');
  modelIn.type = 'text'; notSignIn(modelIn); modelIn.spellcheck = false; modelIn.placeholder = t('Another model id'); modelIn.setAttribute('aria-label', modelIn.placeholder);
  const modelAdd = el('button', 'vw-btn vw-ak-model-add', t('Add'));
  modelAdd.type = 'button';
  modelAdd.onclick = () => { const v = modelIn.value.trim(); if (!v) return; const had = modelBoxes.find((b) => b.value === v); if (had) had.checked = true; else addModel({ value: v, label: v }, true); modelIn.value = ''; };
  modelIn.onkeydown = (e) => { if (enterSubmits(e)) { e.preventDefault(); modelAdd.onclick(); } };
  modelMore.append(modelIn, modelAdd);
  modelList.append(modelMore);
  for (const r of choiceRows(ch.models, Array.isArray(L.models) ? L.models : [])) addModel(r, Array.isArray(L.models) && L.models.includes(r.value));
  const syncModel = () => { modelList.hidden = modelAny.cb.checked; };
  modelAny.cb.onchange = syncModel; syncModel();
  box.append(...sec('models', t('Models')), modelAny.node, modelList);
  // MODES — chat (a fresh key's) / terminal only when listed
  const modeList = el('div', 'vw-ak-modes');
  const modeBoxes = [...new Set(['chat', 'terminal', ...(L.modes || [])])].map((m) => { const p = limitPick(m, MODE_WORDS[m] ? MODE_WORDS[m]() : m, (L.modes || []).includes(m)); modeList.append(p.node); return p.cb; });
  box.append(...sec('modes', t('Modes')), modeList);
  const checked = (list) => list.filter((b) => b.checked).map((b) => b.value);
  // WHAT A FOLDER BRINGS (row B-d4c0): a fresh key leaves it out where nobody here knows the folder; a key from before this tick goes on as it did
  const brings = limitPick('any', t('May use the programs and settings that a folder brings of its own'), !L.brings || L.brings === 'any', 'vw-ak-pick vw-ak-brings');
  box.append(...sec('brings', t('A folder nobody here knows')), brings.node, el('div', 'vw-ak-hint', t('Hooks, servers and the like, which run as soon as a chat opens there. Without this tick such a chat opens without them, and the answer to the key says so.')));
  return {
    node: box,
    value: () => ({ cwdRoots: allPick.rb.checked ? [ALL_PATHS] : roots.slice(), accounts: acctAny.cb.checked ? 'any' : checked(acctBoxes), permissionModes: checked(permBoxes), models: modelAny.cb.checked ? 'any' : checked(modelBoxes), modes: checked(modeBoxes), brings: brings.cb.checked ? 'any' : ['without'], asks: each.cb.checked ? ['each'] : 'any' }),   // which agents and how many at a time (row B-5418) have no field here before the team's page: a save that leaves them out keeps what stands (src/automation-keys.js editPlan)
  };
}

/** 能做什么: the closed table's verbs as checkboxes (a billed verb says so) — 铸造… (none ticked) and 编辑… (the key's own;
 *  a verb a later release added shows unticked). → { node, boxes }. */
function verbPicks(held = []) {
  const verbs = el('div', 'vw-ak-verbs');
  const boxes = [];
  // a verb the key holds that this page's table does not name (the page is older than the hub) has a box too: without one, a Save would take it away unsaid
  for (const s of [...SCOPES, ...held.filter((v) => !SCOPES.some((x) => x.verb === v)).map((verb) => ({ verb, label: verb }))]) {
    const lab = el('label', 'vw-ak-pick');
    const cb = el('input');
    cb.type = 'checkbox'; cb.value = s.verb; cb.checked = held.includes(s.verb);
    lab.append(cb, el('span', null, t(s.label) + (s.billed ? ' ' + t('(starts a billed turn)') : '')));
    verbs.append(lab);
    boxes.push(cb);
  }
  return { node: verbs, boxes };
}
/** The limits shown while 开一个对话 is ticked (absent, never greyed, otherwise) — 铸造… and 编辑… alike; while only 恢复一个对话 is, the permission
 *  modes alone (主开发 r16199 M1: its resumes are judged by them). */
function limitsFollowOpen(boxes, limWrap) {
  const on = (verb) => boxes.some((b) => b.value === verb && b.checked);
  const syncLim = () => { limWrap.hidden = !on(OPEN_VERB) && !on(RESUME_VERB); limWrap.classList.toggle('vw-ak-modes-only', !on(OPEN_VERB)); };
  for (const b of boxes) if (b.value === OPEN_VERB || b.value === RESUME_VERB) b.addEventListener('change', syncLim);
  syncLim();
}

/** ONE FIELD OF A FORM READ AGAIN whose Saves may have gone in with their answers lost: `own` = what was read, and what each of those left. A tick that is held otherwise than any of them is the person's, every other one is as it
 *  stands now; one word against a list is one pick (principal-picker-model seenAgain, PURE) */
const pickOf = (v) => ({ selected: v, except: [], only: [] });
const laidAgain = (own, mine, now) => ([...own, mine, now].every(Array.isArray) ? seenAgain(pickOf(own[0]), own.slice(1).map(pickOf), pickOf(mine), pickOf(now)).selected : own.some((p) => !sameField(p, mine)) ? mine : now);

/** 编辑… (lane key-folder-picker-all): a minted key's verbs and — while 开一个对话 is ticked — its limits (limitsFollowOpen; a key minted before
 *  limits gets its FIRST ones here). Nothing changes until 保存; the key's value never changes; a verb added rides the
 *  key's grants (the hint says so — no new first-use card); a verb taken away is refused from its next call. */
export function showEditDialog(key, data, { refresh } = {}) {
  // lane dialog-unsaved-guard: a verb or a limit changed and not saved ⇒ ✕ / Esc / the backdrop asks
  // not the subject: data — the vault's catalog (the subjects and choices it offers), the same for every key
  const { body, close, raised, live } = createModalShell({ id: 'vault-ak-edit', key: key.id, title: t('Edit "{name}"', { name: key.name }), dialogClass: 'vault-dialog-box vw-ak-dialog', escapeToClose: true,
    unsaved: { isDirty: () => drawn() !== base, save: () => doSave() }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  const changed = changedLine(body, live), form = el('div', 'vw-ak-form');
  body.append(changed.node, form);
  // row B-acf4: the form is of the key AS IT WAS READ (`at`); a Save sends that key's stamp, and one the hub refuses because the key was changed elsewhere reads it again and draws anew
  let at = key, stamp = key.stamp, vp = null, ed = null, base = '', openSeen = false, asRead = null;   // `stamp`: the one its next Save goes over; `asRead`: the limits that stand, as the form shows them
  const SPARE = ['brings', 'asks'];   // (a bound that a key does not have, by its word or by none: the hub's record leaves it out)
  /** what a key that resumes and does not open has on its page: which modes, and whether its chats ask where a file allows it (limitsFollowOpen) */
  const ofResume = (v) => ({ permissionModes: v.permissionModes, asks: v.asks });
  const shape = (scopes, lim) => JSON.stringify([scopes.slice().sort(), Object.keys(lim).filter((f) => !(SPARE.includes(f) && lim[f] === 'any')).sort().map((f) => [f, !Array.isArray(lim[f]) ? lim[f] : f === 'cwdRoots' && lim[f].includes(ALL_PATHS) ? [ALL_PATHS] : lim[f].slice().sort()])]);
  const ticked = () => vp.boxes.filter((b) => b.checked).map((b) => b.value), drawn = () => shape(ticked(), ed.value());
  /** the limits a Save sends: those the person has had in sight since the form was drawn. Where the verb that opens was not ticked in it, that is what stands beside the permission modes (limitsFollowOpen), and the
   *  others go as they were read. Drawn anew with the person's own un-tick of that verb, it still counts as seen: what they took out before it goes with the next Save */
  const limitsShown = () => (openSeen ? ed.value() : { ...at.limits, ...ofResume(ed.value()) });
  /** the person changed a limit that a Save would not send as the verbs are ticked now: said beside the verb it hangs on (主开发 r17813), never lost under «Saved» without a word */
  const unsent = () => { const mine = ed.value(), goes = !limited(ticked()) ? asRead : openSeen ? mine : { ...asRead, ...ofResume(mine) }; return shape([], mine) !== shape([], goes); };
  const draw = (scopes, limits, beside = {}) => {
    vp = verbPicks(scopes);
    form.replaceChildren(el('div', 'vw-ak-sec', t('What it may do')), ...(beside.scopes ? [beside.scopes] : []), vp.node,
      el('div', 'vw-ak-hint vw-ak-grant-hint', t('A verb you add works at once wherever this key is granted — a grant is for the key and a conversation, not for each verb; a verb you take away is refused from its next call.')));
    const limWrap = el('div', 'vw-ak-limwrap');
    if (!at.limits.cwdRoots.length) limWrap.append(el('div', 'vw-ak-hint vw-ak-first', t('This key has no folders yet — what you save here becomes its bounds. Until you set at least one folder, every conversation it would open is refused.')));
    ed = limitsEditor(limits, data, at.permissionNow === undefined ? ((data && data.limitChoices) || {}).permissionNow || null : at.permissionNow, beside);   // q-049 M2: resolved for the key's first folder (null: not known there, and never the hub's own folder's in its place)
    limWrap.append(el('div', 'vw-ak-sec', t('What the conversations it opens may use')), ed.node);
    ed.node.querySelector('.vw-ak-permpart').insertBefore(asksOnPage(at), ed.node.querySelector('.vw-ak-asks-each'));   // row B-36ef: of the folders that stand saved, beside the modes they answer for
    form.append(limWrap);
    limitsFollowOpen(vp.boxes, limWrap);
    const opens = vp.boxes.find((b) => b.value === OPEN_VERB); openSeen = opens.checked || (openSeen && at.scopes.includes(OPEN_VERB)); opens.addEventListener('change', () => { openSeen = openSeen || opens.checked; });
    asRead = asRead || ed.value();
    const line = el('div', 'vw-ak-hint vw-ak-nowline', t('The limits you changed are not saved while this is not ticked.')), say = () => { if (unsent()) { if (!line.parentNode) vp.node.insertBefore(line, vp.node.children[vp.boxes.indexOf(opens) + 1] || null); } else line.remove(); };
    for (const b of vp.boxes) b.addEventListener('change', say); say();
  };
  draw(key.scopes, key.limits); base = drawn();
  /** its Saves (save-over.js savesOver). A field is compared as the hub keeps it: a folder typed with a `/` behind it is the same one, typed twice it is one, and «all paths» is a word */
  const one = (f, v) => (f !== 'cwdRoots' || !Array.isArray(v) ? v : v.includes(ALL_PATHS) ? ALL_PATHS : [...new Set(v.map((p) => normPath(p) || p))]);
  const whole = (limits, scopes) => Object.fromEntries(Object.entries({ ...limits, brings: limits.brings || 'any', asks: limits.asks || 'any', scopes }).map(([f, v]) => [f, one(f, v)]));
  /** `mine`: the key as this Save leaves it, whole (limits that do not go with it stand as they were read) */
  const see = (read, air, mine, s) => { const now = whole(s.limits, s.scopes), as = (p) => Object.keys(now).every((f) => sameField(p[f], now[f])); return { same: as(mine), as, own: [read, ...air], now }; };
  const saves = savesOver({ read: () => whole(at.limits, at.scopes), picks: () => whole({ ...at.limits, ...(limited(ticked()) ? limitsShown() : {}) }, ticked()), see, left: () => changed.left(), hush: () => { changed.node.hidden = true; }, ok: (r) => !!r && !!r.ok,
    send: () => post(`/api/automation/keys/${encodeURIComponent(key.id)}/edit`, { scopes: ticked(), ...(limited(ticked()) ? { limits: limitsShown() } : {}), base: stamp }),
    stands: async () => { const l = await loadAutomation(), now = thereOf(l, key.id); if (now && !now.gone) data = l; return now; }, move: (s) => { at = s; stamp = s.stamp; asRead = s.limits; },   // (`data`: the names of what is new since)
    draw: (s, { own, now }, _mine, since) => {   // what stands, with the person's picks over it, tick by tick; a limit changed here that this Save would not send is one of them
      const has = whole(ed.value(), ticked()), over = {}, beside = {}, words = limitWords((data && data.limitChoices) || {});
      const saysNow = (f) => nowLine(f === 'cwdRoots' ? folderWords(s.limits[f]) : now[f] === 'any' ? (f === 'brings' ? t('allowed') : f === 'asks' ? t('No') : t('any')) : sideBySide(f, now[f].map(words[f])) || t('none'));
      for (const f of Object.keys(has)) {
        const v = laidAgain(own.map((p) => p[f]), has[f], now[f]); over[f] = v === ALL_PATHS ? [ALL_PATHS] : v;
        if (!sameField(v, now[f])) beside[f] = saysNow(f);
      }
      // a limit changed here that the form does not show any more (its verb was taken away elsewhere): the verbs say what stands, so the person sees why. It stands here again when they tick that verb
      if (!over.scopes.includes(OPEN_VERB) && Object.keys(beside).some((f) => f !== 'scopes' && !(['permissionModes', 'asks'].includes(f) && over.scopes.includes(RESUME_VERB)))) beside.scopes = beside.scopes || saysNow('scopes');
      at = s; stamp = s.stamp; asRead = s.limits; base = shape(s.scopes, s.limits); draw(over.scopes, { ...s.limits, ...over }, beside); if (since) changed.say(since);
    } });
  const f = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel'));
  const save = el('button', 'btn-create vw-ak-edit-save', t('Save'));
  cancel.type = save.type = 'button';
  cancel.onclick = () => close();
  const doSave = oneSave(async (since) => {
    const { r, got } = await saves.press(since);
    if (got === 'theirs' || got === 'left') return false;
    if (!r || !r.ok) { showToast(goneWords(r), { type: 'error' }); return false; }
    showToast(t('Saved'));
    close();
    refresh?.();
    return true;
  }, () => [form]);
  save.onclick = onePress(doSave);
  f.append(cancel, save);
  body.parentNode.append(f);
}

/** 审计…: the key's audit lines, newest first (who · verb · allowed or the refusal's code) — names and ids only. */
export async function showAuditDialog(key, data) {
  const { body, close, raised } = createModalShell({ id: 'vault-ak-audit', key: key.id, title: t('Audit of "{name}"', { name: key.name }), dialogClass: 'vault-dialog-box vw-ak-dialog', escapeToClose: true, kind: 'form' });
  if (raised) return;   // raised: the same subject's form, as it was
  const list = el('div', 'vw-ak-audit-list');
  body.append(list);
  const f = el('div', 'dialog-footer');
  const done = el('button', 'btn-cancel', t('Close'));
  done.type = 'button'; done.onclick = () => close();
  f.append(done);
  body.parentNode.append(f);
  const wait = vaultWaitLine(t('Reading the audit…'));
  list.append(wait);
  const r = readAnswer(await post(`/api/automation/keys/${encodeURIComponent(key.id)}/audit/read`, { limit: 50 }));
  wait.remove();
  if (!r || !r.ok) { list.append(el('div', 'vw-empty', failWords(r))); return; }
  const lost = Math.floor(Number((r.lost || {}).total) || 0), at = lost ? when(Number(r.lost.lastAt) || 0, { seconds: true, words: true }) : '';   // row B-574d: what the disk did not take in time and memory could not hold
  if (lost) list.append(el('div', 'vw-ak-hint vw-ak-lost', lost === 1 ? t('Since the hub started, the audit of all automation keys dropped 1 line, at {when}: the storage did not write it in time — this list may miss it', { when: at })
    : t('Since the hub started, the audit of all automation keys dropped {n} lines, the last at {when}: the storage did not write them in time — this list may miss some', { n: lost, when: at })));
  if (r.unread) list.append(el('div', 'vw-ak-hint vw-ak-lost', t('The audit file could not be read ({code}), so this list may miss lines', { code: r.unread })));   // B-574d: never drawn as «none»
  if (!r.lines.length) { if (!r.unread) list.append(el('div', 'vw-empty', t('No audit line for this key yet'))); return; }
  for (const l of r.lines) {
    const row = el('div', 'vw-ak-audit-line' + (l.ok ? '' : ' vw-ak-refused'));
    row.dataset.verb = l.verb || ''; row.dataset.code = l.code || '';
    // a use: who called · the verb · allowed or the refusal's code; an owner's act (key.mint / .grant / .limits / …): you · the act → whom
    const own = /^key\./.test(String(l.verb || ''));
    row.append(el('span', 'vw-ak-when', whenText(Date.parse(l.at))), el('span', 'vw-ak-who', own || l.subject === 'owner' ? (byItself(l) ? t('VibeSpace') : t('You')) : subjectName(l.subject, data)),
      el('span', 'vw-ak-verb', SCOPES.some((x) => x.verb === l.verb) ? verbWord(l.verb) : own ? valueWord('vault-act', l.verb, t) : l.verb));
    if (own) { if (l.subject && l.subject !== 'owner') row.append(el('span', 'vw-ak-arg', '→ ' + subjectName(l.subject, data))); }
    else row.append(el('span', 'vw-ak-outcome', l.ok ? t('Allowed') : l.code));
    if (l.args && l.args.cwd) row.append(el('span', 'vw-ak-arg', l.args.cwd));
    if (own && l.note && l.verb !== 'key.undone') row.append(el('span', 'vw-ak-arg', l.note));   // lane vault-key-row-compact: what an owner's act changed (key.scopes) or took back (key.prune)
    list.append(row);
  }
}

/** The keys, their grants, the picker's subjects (POST /api/automation/keys/read) — null when the door refuses (locked, …). */
export async function loadAutomation() {
  const r = await fetchJson('/api/automation/keys/read', { method: 'POST' });
  return r && r.ok ? r : null;
}
/** What stands of a key, or of a grant of it, in the list as it was read → it · null: that was not read, or the hub cannot read it itself · { gone }: it is not there any more, in the hub's own code (goneWords) */
function thereOf(l, id, grant = null) {
  if (!l) return null;
  const k = l.keys.find((x) => x.id === id && !x.revokedAt), it = k && grant ? k.grants.find((x) => x.id === grant) : k;
  return it || (l.held ? null : { gone: k ? 'not_found' : 'key_revoked' });
}
/** A subject's name for a chip: a conversation's / a Task Group's own name (the picker's list), 「所有 agent」 for All agents,
 *  else its id. */
function subjectName(subject, data) {
  if (subject === EVERYONE_SUBJECT) return t('All agents');
  const all = subjectsNamed(data && data.subjects);
  const hit = all.find((s) => s.subject === subject);
  if (hit) return hit.name;
  return String(subject).replace(/^session:/, '').replace(/^group:/, t('Task group') + ' ');
}

// lane vault-key-row-compact: the grants fold and its filter, per key, for this page — a row drawn again keeps them
const grantsOpen = new Set();
const grantsQuery = new Map();
const GRANT_FILTER_PAST = 8;   // a filter box appears when a key has more grants than this
const SVG_NS = 'http://www.w3.org/2000/svg';
/** A 16-unit stroke glyph built node by node (a Task Group's 岗位 sheet / a conversation's bubble). */
function glyph(shapes) {
  const g = document.createElementNS(SVG_NS, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 16 16', width: 12, height: 12, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'vw-ak-gico' })) g.setAttribute(k, String(v));
  for (const [tag, attrs] of shapes) { const c = document.createElementNS(SVG_NS, tag); for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, String(v)); g.append(c); }
  return g;
}
const GROUP_GLYPH = [['rect', { x: 2, y: 2, width: 12, height: 12, rx: 1.5 }], ['path', { d: 'M5 6h6M5 9h6M5 12h3' }]];
const CHAT_GLYPH = [['path', { d: 'M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z' }]];
const EVERYONE_GLYPH = [['circle', { cx: 6, cy: 5.5, r: 2.2 }], ['path', { d: 'M2 13.5c.5-2.4 2-3.7 4-3.7s3.5 1.3 4 3.7' }], ['circle', { cx: 11.4, cy: 6.2, r: 1.8 }], ['path', { d: 'M10.4 9.9c2-.3 3.3.9 3.7 3.1' }]];
/** A grant's name: the conversation's / the Task Group's own (the picker's live list), an ended conversation's the name the
 *  sidebar kept (the hub sends it), else the id — a conversation's shortened to 8 characters. */
function grantName(g, data) {
  if (g.subject === EVERYONE_SUBJECT) return t('All agents');
  const all = subjectsNamed(data && data.subjects);
  const hit = all.find((s) => s.subject === g.subject);
  if (hit) return hit.name;
  if (g.name) return g.name;
  const s = String(g.subject);
  if (s.startsWith('group:')) return `${t('Task group')} ${s.slice(6)}`;
  const id = s.replace(/^session:/, '');
  return id.length > 12 ? `${id.slice(0, 8)}…` : id;
}
/** ONE grant's row: its name (a Task Group with its 岗位 glyph, a conversation with its state), the reach chip (a click
 *  changes it — lane key-instance-scope), ✕ (takes it back). → { node, words } (`words` = what the filter matches). */
function grantRow(g, key, data, { refresh } = {}) {
  const isGroup = String(g.subject).startsWith('group:');
  const isAll = g.subject === EVERYONE_SUBJECT;   // lane key-grant-everyone: 所有 agent — every conversation, now and later
  const r = el('div', `vw-ak-g${g.ended ? ' vw-ak-g-ended' : ''}${isAll ? ' vw-ak-g-everyone' : ''}`);
  r.dataset.subject = g.subject; r.setAttribute('role', 'listitem');
  const nm = el('span', 'vw-ak-gname', g.name + (g.mode === 'once' ? ` (${t('once')}${g.spentAt ? ', ' + t('used') : ''})` : ''));
  nm.title = isAll ? `${g.name} · ${t('every conversation, now and later')}` : isGroup ? `${t('Task group')} · ${g.name}` : g.name === String(g.subject).replace(/^session:/, '') ? g.name : `${g.name} · ${String(g.subject).replace(/^session:/, '')}`;
  r.append(glyph(isAll ? EVERYONE_GLYPH : isGroup ? GROUP_GLYPH : CHAT_GLYPH), nm);
  if (!isGroup && !isAll) r.append(el('span', `vw-ak-gstate${g.ended ? ' vw-ak-gstate-ended' : ''}`, g.ended ? t('ended') : t('Live')));
  if ((isGroup || isAll) && Array.isArray(g.except) && g.except.length) r.append(el('span', 'vw-ak-gexcept', t('Except: {n} left out', { n: g.except.length })));   // lane grants-unify: «除了» (授权给… edits it)
  const kind = kindOf(g.reach), ids = groupsOf(g.reach);
  const rc = el('button', `vw-ak-reach vw-ak-reach-${kind}`, reachWord(kind));
  rc.type = 'button'; rc.dataset.reach = kind;
  rc.title = kind === 'instance' ? reachTitle(kind) : `${reachTitle(kind, ids.map((id) => subjectName(`group:${id}`, data)).join(', '))} — ${t('Change the reach…')}`;
  rc.setAttribute('aria-label', `${t('Reach')}: ${reachWord(kind)}`);
  rc.onclick = () => showReachDialog(key, g, data, { refresh });
  const x = el('button', 'vw-ak-x', '✕');
  x.type = 'button'; x.title = t('Take this grant back'); x.setAttribute('aria-label', x.title);
  x.onclick = async () => { const res = await fetchJson(`/api/automation/grants/${encodeURIComponent(g.id)}`, { method: 'DELETE' }); if (!res || !res.ok) showToast(failWords(res), { type: 'error' }); refresh?.(); };
  r.append(rc, x);
  return { node: r, words: `${g.name} ${g.subject} ${g.ended ? t('ended') : ''}`.toLowerCase() };
}
/** THE GRANTS, BOUNDED (lane vault-key-row-compact): one row per grant — Task Groups, then running conversations, then ended
 *  ones (dim, 已结束), each by name (PURE grantOrder); about five rows show and the rest SCROLL inside the row (never a 显示更多);
 *  a filter box past eight grants; ended grants get ONE door, 清理已结束的授权, with their count beside it (POST
 *  …/keys/:id/prune-ended — a grant to a conversation that is gone can never be used; the audit line says what went). */
function grantsFold(key, data, { refresh } = {}) {
  const fold = el('div', 'vw-ak-gfold');
  fold.id = `vw-ak-gfold-${key.id}`;
  fold.hidden = !grantsOpen.has(key.id);
  const rows = grantOrder(key.grants.map((g) => ({ ...g, name: grantName(g, data) })));
  const list = el('div', 'vw-ak-glist');
  list.setAttribute('role', 'list'); list.setAttribute('aria-label', t('Granted to'));
  const items = rows.map((g) => { const it = grantRow(g, key, data, { refresh }); list.append(it.node); return it; });
  const none = el('div', 'vw-ak-gnone');
  none.hidden = true;
  if (rows.length > GRANT_FILTER_PAST) {
    const q = el('input', 'vw-ak-gfilter');
    q.type = 'search'; notSignIn(q); q.spellcheck = false; q.placeholder = t('Filter the grants…'); q.setAttribute('aria-label', q.placeholder);
    const apply = () => {
      const v = q.value.trim().toLowerCase();
      grantsQuery.set(key.id, q.value);
      let shown = 0;
      for (const it of items) { it.node.hidden = !!v && !it.words.includes(v); if (!it.node.hidden) shown++; }
      none.textContent = t('No grant matches “{q}”', { q: q.value.trim() });
      none.hidden = shown > 0;
    };
    q.value = grantsQuery.get(key.id) || '';
    q.oninput = apply;
    fold.append(q);
    if (q.value) apply();
  }
  fold.append(list, none);
  const ended = rows.filter((g) => g.ended);
  if (ended.length) {
    const foot = el('div', 'vw-ak-gfoot');
    const prune = el('button', 'vw-btn vw-ak-prune', t('Clean up ended grants'));
    prune.type = 'button';
    prune.title = t('Takes back every grant to a conversation that is not running — such a grant can never be used; if that conversation comes back, its next use asks you again');
    const n = el('span', 'vw-chip vw-ak-ended-n', String(ended.length));
    n.title = t('{n} grants to conversations that ended', { n: ended.length });
    prune.onclick = async () => {
      if (prune._vwBusy) return;   // a re-entry guard, never a greyed control
      prune._vwBusy = true;
      try {
        const r = await post(`/api/automation/keys/${encodeURIComponent(key.id)}/prune-ended`);
        if (!r || !r.ok) { showToast(failWords(r), { type: 'error' }); return; }
        showToast(t('Took back {n} grants to ended conversations', { n: (r.removed || []).length }));
        refresh?.();
      } finally { prune._vwBusy = false; }
    };
    foot.append(prune, n);
    fold.append(foot);
  }
  return fold;
}
/** 「N 个动作」's popover: the key's verbs grouped by family (the closed table's own groups — PURE verbFamilies), a billed
 *  verb says so, 编辑… beside (lane vault-key-row-compact: the run-on sentence is gone). */
function showVerbs(anchor, key, data, { refresh } = {}) {
  const pop = createPopover(anchor, 'vw-ak-verbs-pop');
  if (pop._closedByAnchor) return;   // the chip pressed again: closed
  pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', t('What it may do'));
  for (const f of verbFamilies(key.scopes)) {
    const sec = el('div', 'vw-ak-vfam');
    sec.dataset.family = f.id;
    sec.append(el('div', 'vw-ak-vfam-name', t(f.label)));
    for (const v of f.verbs) { const s = SCOPES.find((x) => x.verb === v); sec.append(el('div', 'vw-ak-vrow', verbWord(v) + (s && s.billed ? ' ' + t('(starts a billed turn)') : ''))); }
    pop.append(sec);
  }
  const edit = el('button', 'vw-btn vw-ak-vedit', t('Edit…'));
  edit.type = 'button';
  edit.onclick = () => { pop.remove(); showEditDialog(key, data, { refresh }); };
  pop.append(edit);
}

/** The extras an «Automation keys» row carries (lane vault-key-row-compact — a HEAD + folds, bounded): `chips` for the row's
 *  head (「N 个动作」 · 「授权给 N 个」), `box` under it (the limits in ONE line, the grants fold), and its doors. */
export function automationExtras(row, data, { refresh } = {}) {
  const id = String(row.entry || '').replace(/^apikey:/, '');
  const key = ((data && data.keys) || []).find((k) => k.id === id) || null;
  const box = el('div', 'vw-ak');
  box.dataset.key = id;
  if (!key) return { box, doors: [], chips: [] };
  const chips = [];
  const verbsB = el('button', 'vw-chip vw-ak-verbs-chip', key.scopes.length === 1 ? t('1 thing it may do') : t('{n} things it may do', { n: key.scopes.length }));
  verbsB.type = 'button'; verbsB.title = t('What it may do'); verbsB.setAttribute('aria-haspopup', 'dialog');
  verbsB.onclick = () => showVerbs(verbsB, key, data, { refresh });
  chips.push(verbsB);
  let fold = null;
  const through = key.team ? teamChip() : null, team = through && el('span', 'vw-ak-none', through.name); if (team) team.title = through.tip;   // row B-5418
  if (!key.grants.length) chips.push(team || el('span', 'vw-ak-none', t('Not granted to anything yet')));
  else {
    fold = grantsFold(key, data, { refresh });
    const ended = key.grants.filter((g) => g.ended).length;
    const gb = el('button', `vw-chip vw-ak-grants-chip${ended ? ' vw-ak-has-ended' : ''}`, t('Granted to {n}', { n: key.grants.length }));
    gb.type = 'button'; gb.setAttribute('aria-controls', fold.id); gb.setAttribute('aria-expanded', fold.hidden ? 'false' : 'true');
    gb.title = ended ? t('{n} grants to conversations that ended', { n: ended }) : t('Show the grants');
    gb.onclick = () => { const open = fold.hidden; fold.hidden = !open; if (open) grantsOpen.add(key.id); else grantsOpen.delete(key.id); gb.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    chips.push(gb, ...(team ? [team] : []));
  }
  // lane automation-open-limits: what the conversations it opens may use — or 「Limits not set」 on a folderless key (q-049 M1)
  const opens = key.scopes.includes(OPEN_VERB);
  if (opens) {
    const line = el('div', 'vw-ak-limits-line');
    if (!key.limits.cwdRoots.length) {
      const chip = el('span', 'vw-ak-unbounded', t('Limits not set'));
      chip.title = t('No folders are set — every conversation it would open is refused until you set them with Edit…');
      line.append(chip);
    } else {
      // lane vault-key-row-compact: ONE line of words (was one line per field) — 任何 for an unrestricted set, 「N 种」 past three
      limitsParts(key.limits, data).forEach((p, i) => { if (i) line.append(el('span', 'vw-ak-sep', ' · ')); line.append(p); });
      if (key.limits.cwdRoots.includes(ALL_PATHS)) { const fl = line.firstChild; fl.classList.add('vw-ak-allpaths'); fl.title = t('Any folder on this VibeSpace, including your home'); }   // 「所有路径」 red-tinted
    }
    box.append(line);
    if (key.limits.cwdRoots.length) box.append(asksOnRow(key));   // row B-36ef: a file that lets it go on without asking, by name
  } else if (key.scopes.includes(RESUME_VERB)) {   // round 567 (1): a key that resumes and does not open is judged by its permission modes alone, so its row says them (as its form does)
    const line = el('div', 'vw-ak-limits-line');
    line.append(...limitsParts(key.limits, data).filter((p) => p.dataset.field === 'permissionModes'));
    box.append(line);
  }
  if (fold) box.append(fold);
  // lane key-folder-picker-all: 编辑… on EVERY key — its verbs (a verb a later release added) and, when it opens, its limits
  const editB = el('button', 'vw-btn vw-ak-edit', t('Edit…'));
  editB.type = 'button';
  editB.onclick = () => showEditDialog(key, data, { refresh });
  const auditB = el('button', 'vw-btn vw-ak-audit', t('Audit…'));
  auditB.type = 'button';
  auditB.onclick = () => showAuditDialog(key, data);
  const grantB = el('button', 'vw-btn vw-ak-grant', t('Grant to…'));
  grantB.type = 'button';
  grantB.onclick = () => showGrantPicker(key, data, { refresh });
  const revokeB = el('button', 'vw-btn vw-del vw-ak-revoke', t('Revoke'));
  revokeB.type = 'button';
  revokeB.onclick = async () => {
    if (!(await showConfirmDialog({ title: t('Revoke "{name}"?', { name: key.name }), message: t('Every grant of it stops at once and its value leaves the vault. What it already did stays in the audit.'), confirmText: t('Revoke'), danger: true }))) return;
    const r = await post(`/api/automation/keys/${encodeURIComponent(key.id)}/revoke`);
    if (!r || !r.ok) { showToast(failWords(r), { type: 'error' }); return; }
    if (r.taken) { showToast(t('Taken — "{name}" is revoked the moment your automation keys can be read again; until then no key works', { name: key.name })); refresh?.(); return; }   // r5716 (2)
    showToast(t('Revoked'));
    refresh?.();
  };
  return { box, doors: [grantB, editB, auditB, revokeB], chips };
}

/** The three reach rows (radios) + the Task Groups list the groups row opens — `initial` = a stored reach (the dialog) or
 *  null (the picker: opened). → { node, value() } where value() = 'opened' | 'instance' | { taskGroups } | null (groups, none picked). */
function reachRows(initial, data, { id }) {
  const box = el('div', 'vw-ak-reach-rows');
  const kind = initial ? kindOf(initial) : 'opened', had = initial ? groupsOf(initial) : [];
  const groups = ((data && data.subjects && data.subjects.groups) || []).map((g) => ({ id: String(g.subject).replace(/^group:/, ''), name: g.name }));
  for (const h of had) if (!groups.some((g) => g.id === h)) groups.push({ id: h, name: goneGroupWords(data && data.subjects).archivedGroup(h) || h });   // a group the store names that the picker no longer lists
  const radios = [], gboxes = [];
  const glist = el('div', 'vw-ak-reach-groups');
  for (const r of REACH_CHOICES) {
    if (r === 'groups' && !groups.length) continue;
    const lab = el('label', `vw-ak-pick vw-ak-reach-row vw-ak-reach-${r}`);
    const rb = el('input'); rb.type = 'radio'; rb.name = `vw-ak-reach-${id}`; rb.value = r; rb.checked = r === kind;
    lab.title = reachTitle(r, had.map((h) => (groups.find((g) => g.id === h) || { name: h }).name).join(', '));
    lab.append(rb, el('span', null, reachWord(r)));
    box.append(lab);
    radios.push(rb);
    if (r === 'groups') {
      for (const g of groups) {
        const gl = el('label', 'vw-ak-pick vw-ak-reach-group');
        const cb = el('input'); cb.type = 'checkbox'; cb.value = g.id; cb.checked = had.includes(g.id);
        gl.append(cb, el('span', null, g.name));
        glist.append(gl); gboxes.push(cb);
      }
      box.append(glist);
    }
  }
  const sync = () => { glist.hidden = !radios.some((r) => r.value === 'groups' && r.checked); };
  for (const r of radios) r.addEventListener('change', sync);
  sync();
  const value = () => { const k = (radios.find((r) => r.checked) || {}).value || 'opened'; if (k !== 'groups') return k; const ids = gboxes.filter((b) => b.checked).map((b) => b.value); return ids.length ? { taskGroups: ids } : null; };
  return { node: box, value };
}
/** The reach dialog (lane key-instance-scope): one grant's reach, changed — the key row's chip opens it; 保存 writes it. */
export function showReachDialog(key, g, data, { refresh } = {}) {
  // lane dialog-unsaved-guard: the reach changed and not saved ⇒ ✕ / Esc / the backdrop asks
  // not the subject: data — the vault's catalog (the subjects and choices it offers), the same for every key
  const { body, close, raised, live } = createModalShell({ id: 'vault-ak-reach', key: `${key.id}:${g.subject}`, title: t('Reach of "{name}" for {subject}', { name: key.name, subject: subjectName(g.subject, data) }), dialogClass: 'vault-dialog-box vw-ak-dialog', escapeToClose: true,
    unsaved: { isDirty: () => JSON.stringify(rows.value()) !== base, save: () => doSave() }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  body.append(el('div', 'vw-ak-hint', t('Which other conversations that conversation may rename, end or archive with this key. What it opened and itself are always within reach.')));
  const changed = changedLine(body, live), form = el('div', 'vw-ak-form');
  body.prepend(changed.node); body.append(form);
  let at = g, stamp = g.stamp, rows = null, base = '';   // row B-acf4: the grant as this form read it, and the one its next Save goes over
  const draw = (reach, beside = null) => { rows = reachRows(reach, data, { id: g.id }); form.replaceChildren(...(beside ? [beside] : []), rows.node); };
  draw(g.reach); base = JSON.stringify(rows.value());
  // row B-708a, round 807: its Saves (save-over.js savesOver). A reach is a list of Task Groups, taken tick by tick, or one word, taken whole
  const one = (r) => (kindOf(r) === 'groups' ? groupsOf(r) : kindOf(r));
  const see = (read, air, mine, s) => {
    const now = one(s.reach), got = laidAgain([read, ...air], mine, now);
    return { same: sameField(mine, now), as: (p) => sameField(p, now), value: Array.isArray(got) ? { taskGroups: got } : got, beside: !sameField(got, now) };
  };
  const saves = savesOver({ read: () => one(at.reach), picks: () => one(rows.value()), see, left: () => changed.left(), hush: () => { changed.node.hidden = true; }, ok: (r) => !!r && !!r.ok, send: () => post(`/api/automation/grants/${encodeURIComponent(g.id)}/reach`, { reach: rows.value(), base: stamp }),
    stands: async () => { const l = await loadAutomation(), now = thereOf(l, key.id, g.id); if (now && !now.gone) data = l; return now; }, move: (s) => { at = s; stamp = s.stamp; },
    draw: (s, seen, mine, since) => { at = s; stamp = s.stamp; draw(s.reach); base = JSON.stringify(rows.value());
      draw(seen.value, seen.beside ? nowLine(kindOf(s.reach) === 'groups' ? groupsOf(s.reach).map((id) => subjectName(`group:${id}`, data)).join(', ') : reachWord(kindOf(s.reach))) : null); if (since) changed.say(since); } });
  const f = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel'));
  const save = el('button', 'btn-create vw-ak-reach-save', t('Save'));
  cancel.type = save.type = 'button';
  cancel.onclick = () => close();
  const doSave = oneSave(async (since) => {
    if (rows.value() === null) { showToast(t('Pick at least one Task Group'), { type: 'error' }); return false; }
    const { r, got } = await saves.press(since);
    if (got === 'theirs' || got === 'left') return false;
    if (!r || !r.ok) { showToast(goneWords(r), { type: 'error' }); return false; }
    showToast(t('Saved'));
    close();
    refresh?.();
    return true;
  }, () => [form]);
  save.onclick = onePress(doSave);
  f.append(cancel, save);
  body.parentNode.append(f);
}

/** 授权给…: THE principal picker (lane grants-unify — it was a hand-made checkbox list) over ALL AGENTS (lane
 *  key-grant-everyone — the first row, `everyone:*`), every live conversation and Task Group, multi-select; picked =
 *  granted (a chip removed takes that grant back). With a Task Group or All agents picked, its folded «除了» row leaves
 *  members OUT — they never use the key through that grant (its row of the ONE grants store; a member's own grant still
 *  counts). */
export function showGrantPicker(key, data, { refresh } = {}) {
  // lane dialog-unsaved-guard: a pick or the new grants' reach changed and not saved ⇒ ✕ / Esc / the backdrop asks
  let picker = null, teams = null;
  // not the subject: data — the vault's catalog (the subjects and choices it offers), the same for every key
  const { body, close, raised, live: stands } = createModalShell({ id: 'vault-ak-grant', key: key.id, title: t('Grant "{name}" to', { name: key.name }), dialogClass: 'vault-dialog-box vw-ak-dialog', escapeToClose: true,
    unsaved: { isDirty: () => drawn() !== base, save: () => doSave() }, onClose: () => { if (picker) picker.close(); teams?.end(); }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  const subjects = (data && data.subjects) || { sessions: [], groups: [] };
  const always = key.grants.filter((g) => g.mode === 'always');
  const had = new Map(always.map((g) => [g.subject, g.id]));
  // the picker's rows: the Task Groups, the running conversations (with their groups — the «除了» row offers a picked
  // group's members), and every subject a grant names that is not running now (kept, said so)
  const live = [
    ...(subjects.groups || []).map((g) => ({ key: g.subject, kind: 'group', id: String(g.subject).replace(/^group:/, ''), name: g.name, groupIds: [], groupNames: [] })),
    ...(subjects.sessions || []).map((x) => ({ key: x.subject, kind: 'agent', id: String(x.subject).replace(/^session:/, ''), name: x.name, backend: x.backend, groupIds: GM.livingOf(x.groupIds), groupNames: [] })),
  ];
  const gone = goneGroupWords(subjects);
  for (const g of always) if (!live.some((r) => r.key === g.subject) && /^(session|group):/.test(g.subject)) {
    const grp = g.subject.startsWith('group:');
    live.push({ key: g.subject, kind: grp ? 'group' : 'agent', id: g.subject.replace(/^(session|group):/, ''), name: grantName(g, data), hint: grp ? (gone.archivedGroup(g.subject.slice(6)) ? '' : gone.deletedGroup) : t('not running now'), groupIds: [], groupNames: [] });
  }
  const storedExcept = [];
  for (const g of always) for (const x of g.except || []) if (!storedExcept.some((y) => JSON.stringify(y) === JSON.stringify(x))) storedExcept.push(x);
  const exPick = rowToPick({ to: [], except: storedExcept }, live, { notRunning: t('not running now'), ...gone });
  const exRows = () => [...live, ...exPick.extra];
  picker = principalPicker({ items: () => live, multi: true, selected: [...had.keys()].filter((k) => k === EVERYONE_SUBJECT || live.some((r) => r.key === k)), autofocus: true,
    placeholder: t('Search sessions and groups…'), label: t('Grant "{name}" to', { name: key.name }), emptyText: t('Nothing to pick: no conversation is running and there is no task group'),
    everyone: { key: EVERYONE_SUBJECT }, except: { selected: exPick.except, extra: exPick.extra, kept: false, onChange: () => onExceptEdit() }, onChange: () => sync(),
    only: { keys: always.filter((g) => g.only === true && /^group:/.test(g.subject)).map((g) => g.subject) } });   // the chain's cure (C): «仅本组» on a Task Group grant   // r3: no kept line (below); r8: the person's 除了 edits change the set, a pick only re-draws it
  body.append(picker.el);
  // lane held-except-doors: the stored 除了 (`held`) rides while its row is not offered; each one this Save takes away is SAID
  // here and NAMED on the wire (`removeExcept` — the ONE writer refuses an unnamed drop)
  const exRowOf = (k) => [...picker.knownRows(), ...exRows()].find((r) => String(r.key) === String(k));
  // lane held-except-doors r3 (主开发's acceptance of r2, MAJOR): THIS door keeps no except-only row — an exception lives on its
  // Task Group / All agents GRANT (one subject, one use row; the key's grants, verdicts, chips, audit and `vibespace-api keys`
  // all read a grant as «someone holds this key»), and a group un-picked here is DELETED with its exceptions (automation-engine
  // dropRows names them). So `held` is none: with no group / All agents picked the Save keeps no exception, and each one it
  // takes away is SAID («Cee will no longer be excluded») — never a kept line over a delete (r2 said «they stay», then deleted);
  // the picker is read with `held: []` (r8: the dialog's own set is the state — below)
  const unexcept = el('div', 'vw-ak-hint vw-ak-unexcept');
  body.append(unexcept);
  // lane held-except-doors r4 (主开发's acceptance of r3, MINOR 3): an exception is its GRANT's — the «除了» row draws them
  // together, so one that only some of the picked group grants carry is SAID per grant («Cee is left out of Team only»)
  const exceptOf = el('div', 'vw-ak-hint vw-ak-except-of');
  body.append(exceptOf, (teams = teamPlaces([{ door: 'automation-key-use', resource: key.id }], { live: stands, hint: 'each' })).node);
  const groupish = (g) => String(g.subject).startsWith('group:') || g.subject === EVERYONE_SUBJECT;
  const xKeyOf = (x) => (x && x.kind === 'group' ? `group:${x.id}` : x && x.kind === 'conversation' ? `conversation:${x.key}` : null);
  // lane held-except-doors r5 (主开发's acceptance of r4, MAJOR) — WHAT THE PERSON SEES IS WHAT IS SAVED: ONE plan of every picked
  // grant's «除了» after this Save, read by the Save AND by every line.
  // r8 (主开发's acceptance of r7 — the structural round): ONE STATE, ONE VIEW. The state is the EXCEPTION SET: the stored ones at
  // open (`held`), plus the person's adds (`added`), less the person's ✕ (`ownX`). A pick or an un-pick NEVER moves a member in or
  // out of it — it only changes which GRANTS exist (r6 / r7 moved keys between chip and kept-line sets on picks: a pick + un-pick
  // of a subject turned its chip into a line for good and a grant added later admitted it; a pick + un-pick of a carrier lost a
  // chip the person added). The rendering is a VIEW of (set, picks): a member some picked grant leaves out after the Save is drawn —
  // as a chip, or, when the picker cannot draw it (its subject is picked itself), as a kept line «Team is left out of All agents ✕»;
  // a held one no grant leaves out is SAID («Cee will no longer be excluded»). The Save derives: a grant it ADDS takes the WHOLE
  // set (chips and lines alike — said: «Ops will be left out of Team too»); a KEPT grant keeps its own, takes the adds and loses
  // the ✕-ed BY NAME (removeExcept ⊆ ownX; a DELETED grant's exceptions go with it, named by the engine). A grant never takes its
  // own subject as its exception.
  const held = [...new Set(exPick.except.map(String))];
  const added = [], ownX = new Set(), addedFromX = new Set();   // `added` in the order made — a chip's place
  const pkOfKey = (k) => { const p = principalOfRow(exRowOf(k)); return p ? xKeyOf(p) : null; };
  const entryOf = (k) => principalOfRow(exRowOf(k));
  const storedPk = (g) => new Set((g.except || []).map(xKeyOf).filter(Boolean));
  // r9: a held member counts while a picked KEPT grant still STORES it — one whose storing grants all went is SAID going («Cee will
  // no longer be excluded») and no new grant takes it (r8 moved it onto any group granted next — a member nobody placed there,
  // that grant's «除了» list would never have offered); it rejoins with its storing grant, or when the person adds it
  const storedOn = (k, sel) => { const pk = pkOfKey(k); return !!pk && always.some((g) => groupish(g) && sel.includes(g.subject) && g.subject !== k && storedPk(g).has(pk)); };
  // the grants a Save adds, in the picker's row order — never the order of the clicks (an un-pick + re-pick changes no request)
  const rowOrder = [EVERYONE_SUBJECT, ...live.map((r) => String(r.key))];
  const canon = (keys) => keys.slice().sort((p, q) => rowOrder.indexOf(p) - rowOrder.indexOf(q));
  const view = () => {
    const sel = picker.selected().map(String);
    const set = [...new Set([...held.filter((k) => !ownX.has(k) && storedOn(k, sel)), ...added])];
    const xPk = new Set([...ownX].map(pkOfKey).filter(Boolean));
    const keptG = always.filter((g) => groupish(g) && sel.includes(g.subject));
    const freshG = canon(sel.filter((s) => !had.has(s) && groupish({ subject: s }))).map((s) => ({ subject: s }));
    const carriersOf = (k) => { const pk = pkOfKey(k); if (!pk || !set.includes(k)) return []; return [...keptG.filter((g) => g.subject !== k && (added.includes(k) || storedPk(g).has(pk))), ...freshG.filter((g) => g.subject !== k)]; };
    const carriers = new Map(set.map((k) => [k, carriersOf(k)]));
    const shown = set.filter((k) => carriers.get(k).length);
    const kept = keptG.map((g) => {
      const cur = g.except || [], curPk = storedPk(g);
      const take = added.filter((k) => k !== g.subject && !curPk.has(pkOfKey(k))).map(entryOf).filter(Boolean);
      return { ...g, next: [...cur.filter((x) => !xPk.has(xKeyOf(x))), ...take], removeExcept: cur.map(xKeyOf).filter((pk) => pk && xPk.has(pk)) };
    });
    const fresh = freshG.map((g) => ({ ...g, next: set.filter((k) => k !== g.subject).map(entryOf).filter(Boolean) }));
    return { sel, set, carriers, shown, chips: shown.filter((k) => !sel.includes(k)), lines: shown.filter((k) => sel.includes(k)), kept, fresh, gone: held.filter((k) => !(carriers.get(k) || []).length) };
  };
  // the person's acts on the set: a chip added or ✕-ed in the «除了» row, a kept line's ✕ — nothing else changes it
  let lastChips = picker.except({ held: [] }).map(String);
  const drawnNow = (k) => (view().carriers.get(k) || []).length > 0;
  function putIn(k) {   // an add: a held one ✕-ed and added back is as stored while a picked grant STORES it — else a NEW add, onto every picked grant
    if (ownX.has(k)) { ownX.delete(k); if (!storedOn(k, picker.selected().map(String))) { added.push(k); addedFromX.add(k); } }   // r9: a new grant alone is no «as stored» (r8 counted it — the kept grants never took the re-add)
    else if (!added.includes(k)) added.push(k);
  }
  function takeOut(k) {   // a ✕: the member leaves the set — named (ownX) when a stored grant leaves it out; an add ✕-ed is undone
    const i = added.indexOf(k), wasAdded = i >= 0;
    if (wasAdded) added.splice(i, 1);
    if (addedFromX.delete(k)) ownX.add(k);
    if (held.includes(k) && (!wasAdded || drawnNow(k))) ownX.add(k);
  }
  function onExceptEdit() {
    const now = picker.except({ held: [] }).map(String);
    for (const k of now) if (!lastChips.includes(k)) putIn(k);
    for (const k of lastChips) if (!now.includes(k)) takeOut(k);
    lastChips = now;
  }
  // r6: the exceptions the picker cannot draw as chips — one kept line each, with its own ✕
  const ownLine = el('div', 'vw-ak-hint vw-ak-own-kept');
  body.append(ownLine);
  // r6 (the design note): a grant this Save ADDS takes the whole set — said before the Save («Ops will be left out of Team too»)
  const newLine = el('div', 'vw-ak-hint vw-ak-except-new');
  body.append(newLine);
  const nm = (k) => (exRowOf(k) || {}).name || picker.nameOf(k);
  /** THE VIEW drawn: the picker's chips, the per-grant line, the kept lines, the new-grant line, what the Save stops excluding. */
  function sync() {
    const v = view();
    if (JSON.stringify(picker.except({ held: [] }).map(String)) !== JSON.stringify(v.chips)) picker.setExcept(v.chips);
    lastChips = picker.except({ held: [] }).map(String);
    unexcept.textContent = v.gone.map((k) => t('{name} will no longer be excluded', { name: nm(k) })).join(' · '); unexcept.style.display = v.gone.length ? '' : 'none';
    const on = v.kept.length + v.fresh.length;   // r5: the grants this Save ADDS count too
    const only = v.chips.filter((k) => v.carriers.get(k).length < on).map((k) => t('{name} is left out of {grants} only', { name: nm(k), grants: v.carriers.get(k).map((g) => grantName(g, data)).join(', ') }));
    exceptOf.textContent = only.join(' · '); exceptOf.style.display = only.length ? '' : 'none';
    ownLine.textContent = '';
    for (const k of v.lines) {
      const item = el('span', 'vw-ak-own-item');
      item.appendChild(document.createTextNode(t('{name} is left out of {grants}', { name: nm(k), grants: v.carriers.get(k).map((g) => grantName(g, data)).join(', ') })));
      item.dataset.key = k;
      const x = el('button', 'icon-btn vw-ak-own-x');
      x.type = 'button'; x.title = t('Stop leaving {name} out', { name: nm(k) }); x.setAttribute('aria-label', x.title);
      x.appendChild(document.createTextNode('✕'));
      x.onclick = (ev) => { ev.preventDefault(); takeOut(k); sync(); };
      item.appendChild(x);
      ownLine.appendChild(item);
    }
    ownLine.style.display = v.lines.length ? '' : 'none';
    const freshSubjects = v.fresh.map((g) => g.subject), taken = v.shown.filter((k) => !freshSubjects.includes(k));
    newLine.textContent = v.fresh.length && taken.length ? t('{names} will be left out of {grant} too', { names: taken.map(nm).join(', '), grant: v.fresh.map((g) => grantName(g, data)).join(', ') }) : '';
    newLine.style.display = newLine.textContent ? '' : 'none';
  }
  sync();
  // lane key-instance-scope: the reach of the grants this save ADDS (an existing grant's reach is its chip's)
  body.append(el('div', 'vw-ak-sec', t('Reach of the grants you add')));
  const rows = reachRows(null, data, { id: 'picker' });
  body.append(rows.node);
  body.append(el('div', 'vw-ak-hint', t('A conversation granted the key uses it with its own session — it never sees the key\'s value.')));
  // r7 / r8: what the dialog would save — the picks, the reach and each grant's «除了» after the Save (kept and added), never in
  // order: a sequence that cancels out (an un-pick and its re-pick, a pick of a subject and its un-pick, a chip added and ✕-ed)
  // is no change, and neither is an add no grant would carry
  const drawn = () => { const v = view(); const plan = (gs, id) => gs.map((g) => [g[id], g.next.map(xKeyOf).sort()]).sort((p, q) => (p[0] < q[0] ? -1 : 1)); return JSON.stringify([v.sel.slice().sort(), rows.value(), plan(v.kept, 'id'), plan(v.fresh, 'subject'), picker && typeof picker.onlyKeys === 'function' ? (picker.onlyKeys() || []).slice().sort() : null]); };   // the chain's cure (C, its read): a switch press is a change
  const base = drawn();
  const f = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel'));
  const save = el('button', 'btn-create vw-ak-save', t('Save'));
  cancel.type = save.type = 'button';
  cancel.onclick = () => close();
  const doSave = oneSave(async () => {
    const sel = new Set(picker.selected());
    const add = canon([...sel].filter((k) => !had.has(k)));
    const drop = [...had.keys()].filter((k) => !sel.has(k)).map((k) => had.get(k));
    const reach = rows.value();
    if (add.length && reach === null) { showToast(t('Pick at least one Task Group'), { type: 'error' }); return false; }
    // «除了» — lane held-except-doors r4 (MINOR 3): PER GRANT; r5 / r8: THE plan the lines drew (view) — a kept grant written only
    // where it changed (what it loses NAMED), a grant this Save adds takes the whole set (never its own subject: grants whose
    // lists differ by that are posted apart; a conversation grant, which names no members, rides with the first)
    const v = view();
    const lists = [];
    for (const g of v.fresh) { const sig = JSON.stringify(g.next.map(xKeyOf)); const hit = lists.find((x) => x.sig === sig); if (hit) hit.subjects.push(g.subject); else lists.push({ sig, subjects: [g.subject], except: g.next }); }
    if (lists.length <= 1) lists.splice(0, lists.length, { subjects: add, except: lists.length ? lists[0].except : [] });
    else lists[0].subjects.push(...add.filter((s) => !v.fresh.some((g) => g.subject === s)));
    const exceptOn = v.kept.filter((o) => JSON.stringify(o.next.map(xKeyOf).sort()) !== JSON.stringify((o.except || []).map(xKeyOf).sort()));
    // lane key-grant-everyone: the reach rows are the reach of the grants this save ADDS — changed while it adds none, the
    // save said 已保存 and wrote nothing (the owner's 「没有办法保存给整个 vibespace」). Refused by name, the dialog kept —
    // r2: only when the save changes NOTHING but the reach; a removal or a «除了» edit goes through and says the reach was not used
    const reachUnused = !add.length && JSON.stringify(reach) !== JSON.stringify('opened');
    if (reachUnused && !drop.length && !exceptOn.length) { showToast(t('This reach is for the grants you add — pick whom to grant the key to (All agents is the first row), or change an existing grant\'s reach on its chip'), { type: 'error' }); return false; }
    let bad = null, went = 0;
    // row B-acf4: a grant that was changed elsewhere meanwhile stands as it was made there. It is named, beside what did go in; anything else that failed is said before it. (`except_unnamed`: somebody was
    // left out of it there. This form names each one it lets in again, so the hub can only miss the name of one it never read)
    const stayed = new Set(), elsewhere = (r) => !!r && (r.code === LIST_CHANGED || r.code === 'not_found' || r.code === 'except_unnamed'), say = (r, subject) => { if (r && r.ok) went++; else if (elsewhere(r)) stayed.add(subject); else bad = r || {}; };
    // the chain's cure (C): a grant this Save adds carries «仅本组» (its subjects); a kept grant's flip is ONE call
    const swK = typeof picker.onlyKeys === 'function' ? picker.onlyKeys() : null, onlyNow = new Set(Array.isArray(swK) ? swK : []);   // a switch it cannot read says nothing (kept)
    if (add.length) for (const l of lists) { const r = await post(`/api/automation/keys/${encodeURIComponent(key.id)}/grants`, { subjects: l.subjects, reach, except: l.except, ...(Array.isArray(swK) ? { only: l.subjects.filter((s) => onlyNow.has(s)) } : {}) }); if (!r || !r.ok) { bad = r || {}; continue; } const made = new Set((r.added || []).map((g) => g.subject)); went += made.size; for (const s of l.subjects) if (!made.has(s)) stayed.add(s); }   // one of them was granted elsewhere meanwhile: that grant stands as it was made there, not with this reach and this «except»
    if (Array.isArray(swK)) for (const g of always) if (/^group:/.test(g.subject) && !drop.includes(g.id) && (g.only === true) !== onlyNow.has(g.subject)) { const r = await post(`/api/automation/grants/${encodeURIComponent(g.id)}/only`, { only: onlyNow.has(g.subject), base: g.stamp }); say(r, g.subject); }
    const gone = [];
    for (const g of always) if (drop.includes(g.id)) { const r = await fetchJson(`/api/automation/grants/${encodeURIComponent(g.id)}`, { method: 'DELETE' }); if (r && r.code === 'not_found') gone.push(g.subject); else say(r, g.subject); }
    if (gone.length) {   // taken back elsewhere meanwhile: gone, as asked, unless it was given there again since, which is another grant
      const l = await loadAutomation(), k = l && l.keys.find((x) => x.id === key.id);
      for (const s of gone) if (!l || (k && k.grants.some((g) => g.subject === s && g.mode === 'always'))) stayed.add(s); else went++;
    }
    for (const g of exceptOn) if (!stayed.has(g.subject)) {   // lane held-except-doors: this grant's 除了 — what it loses NAMED (r4: per grant); one that is told to stay as it is stays so whole
      const r = await post(`/api/automation/grants/${encodeURIComponent(g.id)}/except`, { except: g.next, ...(g.removeExcept.length ? { removeExcept: g.removeExcept } : {}) }); say(r, g.subject);
    }
    const names = [...stayed].map((s) => subjectName(s, data)), two = names.slice(0, 2).join(', ');
    if (bad) showToast(goneWords(bad), { type: 'error' });
    else if (names.length) showToast(went ? t('Saved, but not for {names}: that was changed somewhere else meanwhile and stays as it is.', { names: names.length > 2 ? t('{shown} and {n} more', { shown: two, n: names.length - 2 }) : two }) : NOT_SAVED(), { type: 'error' });
    else showToast(reachUnused ? t('Saved — the reach you picked was not used: it is for the grants a save adds; change an existing grant\'s reach on its chip') : t('Saved'));
    close();
    refresh?.();
    return true;
  }, () => [body]);
  save.onclick = onePress(doSave);
  f.append(cancel, save);
  body.parentNode.append(f);
}

/** 铸造…: a name + the verbs it may do (the closed table; a billed verb says so) + — when it may open or resume conversations — the
 *  limits of what they may use (lane automation-open-limits; limitsFollowOpen). The value is sealed and never shown here. */
export function showMintDialog({ refresh, data = null } = {}) {
  // lane dialog-unsaved-guard: a name typed or a verb ticked and not minted ⇒ ✕ / Esc / the backdrop asks (Mint / Discard /
  // Keep editing); Discard clears what was typed from the page
  // one subject: one key being minted
  const { body, close, raised } = createModalShell({ id: 'vault-ak-mint', title: t('Mint an automation key'), dialogClass: 'vault-dialog-box vw-ak-dialog', escapeToClose: true,
    unsaved: { isDirty: () => !!name.value.trim() || boxes.some((b) => b.checked), save: () => doMint(), saveLabel: t('Mint'), discard: () => { name.value = ''; for (const b of boxes) b.checked = false; } }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  const name = el('input', 'vw-ak-name');
  name.type = 'text'; name.maxLength = 60; notSignIn(name); name.placeholder = t('Name'); name.setAttribute('aria-label', t('Name')); name.spellcheck = false;
  body.append(name, el('div', 'vw-ak-sec', t('What it may do')));
  const { node: verbs, boxes } = verbPicks([]);
  body.append(verbs);
  // the limits — shown while 开一个对话 is ticked, their permission modes alone while only 恢复一个对话 is (absent, never greyed, otherwise)
  const ed = limitsEditor(null, data, ((data && data.limitChoices) || {}).permissionNow || null);   // q-049 M2: a fresh key — the hub's own folder
  const limWrap = el('div', 'vw-ak-limwrap');
  limWrap.append(el('div', 'vw-ak-sec', t('What the conversations it opens may use')), ed.node);
  body.append(limWrap);
  limitsFollowOpen(boxes, limWrap);
  body.append(el('div', 'vw-ak-hint', t('The key\'s value is sealed in the vault — nobody sees it. Grant it to a conversation or a task group next.')));
  const f = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel'));
  const mint = el('button', 'btn-create vw-ak-mint-go', t('Mint'));
  cancel.type = mint.type = 'button';
  cancel.onclick = () => close();
  const doMint = async () => {
    const scopes = boxes.filter((b) => b.checked).map((b) => b.value);
    const r = await post('/api/automation/keys', { name: name.value, scopes, ...(limited(scopes) ? { limits: ed.value() } : {}) });
    if (!r || !r.ok) { showToast(failWords(r), { type: 'error' }); return false; }
    showToast(t('Minted — its value stays sealed in the vault'));
    close();
    refresh?.();
    return true;
  };
  mint.onclick = () => { doMint(); };
  f.append(cancel, mint);
  body.parentNode.append(f);
  setTimeout(() => name.focus(), 0);
}
