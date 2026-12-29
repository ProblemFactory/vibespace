// THE NEW SESSION FORM IN TWO COLUMNS (lane new-session-form — the owner accepted POC v2.2, 2026-10-23; the spec is the POC's
// Main / Phone boards, the folding is SharedContext/vibespace-new-session-field-census.md). public/index.html holds the
// dialog's controls (every id kept: #input-backend / #input-mode are the values the switches set); this mixin draws what
// is NOT a plain control and keeps the facts PURE (src/lib/new-session-model.js):
//   header — the backend chip, the machine dot, the kind switch Agent | Terminal (it replaces the Mode row; there is no
//            New-Session road to a browser-only session, so no «Browser» kind is offered);
//   LEFT   — the backend as a segmented switch, the 「可用工具」 row ONLY where the harness declares a toolAllowlist
//            (claude's --allowedTools / --disallowedTools, codex's sandbox + approval), and the 「更多选项」 fold:
//            machine · account · additional arguments · git worktree, each unfolding by itself when the person's own
//            data says it matters (unfoldReasons); the fold's open state is remembered per device;
//   FOLDER — where it came from (lane new-session-group-folder-link, PURE folderOn*): the first picked group's folder is
//            DERIVED — it follows every group change until the person types, picks or presses a chip; the field shows it
//            through setDerived, its line saying which group gave it;
//   RIGHT  — 「能用什么」 (#ns-right): built-in (locked on), VibeSpace (sessions — its sentence READS the left column's
//            任务组 row — channels with one tick per account (the same assignment store the Channels window writes; a
//            group grant ticked and locked with its 「除了」), the browser profiles the picked groups ADMIT, the vault /
//            automation keys as read-only facts with their doors);
//   v3     — lane new-session-layout-v3-build (the owner nodded the POC, 2026-10-23 「都按你推荐吧」): 任务组 is the LEFT
//            column's row under the name (membership is a first-class field beside the name: the chips keyed and patched
//            in place, a sentence saying what it brings); ONE CHOICE, ONE PLACE — the header's Agent | Terminal is the
//            only mode door (Terminal = a login shell, no harness: the backend card is not drawn, the fold keeps the
//            machine, the right column keeps 「会话」 + one sentence), the harness's own terminal UI is the fold's tick
//            「用 harness 自己的终端界面跑」 (#input-tui → #input-mode terminal, ws-create's pty-wrapper road); gone: the
//            «终端（纯 shell）» backend chip, 无 | 已选 | 全部, the MCP empty row, 「对外 · 通知」 (the Task Group window's),
//            the separate 「账号 · 以你的身份」 card. THE PHONE (≤ 768 px, the design lane's phone addendum): a full-screen
//            sheet (the header and the footer fixed), the right column an ACCORDION (one line per resource: what is settled
//            + what is left), the group picker a bottom sheet, the backend a native select;
//   FOOTER — why Create cannot run yet, in words; otherwise the run's values as chips (each opens its row; dashed while
//            its row is folded).
// The right column writes nothing itself: what a person ticked goes with the create (`ticked`, row B-604a), and the hub gives it to the
// conversation that start begins, by the stores' own verdicts (src/server/start-ticks.js): an account ONE access row {principal: this
// conversation, authority: draft}, a key ONE grant. The profile list is the server's mayAttach (GET /api/browser/admits).
import { escHtml, fetchJson, showToast, getStateSync, readAnswer } from './utils.js';
import { metaChanged } from '../task-delta.js'; // B-a858: a Task Group delta that moves only an Activity line re-reads nothing
import { t, tc, resolveLang } from './i18n.js';
import { sessionDisplayName } from '../session-name.js';
import { UI_ICONS } from './icons.js';
import { terminalOnly, billingRow, toolAllowlistFor, toolAllowlistArgs, worktreeCapsFor } from './agent-meta.js';
import { grainState } from './channel-filter-editor.js';
import * as CF from '../channel-filter.js';   // THE channel door's verdict (rowNames) — the account model asks it (unit what-it-may-use)
import { provRow, accLine, doorBtn, grantedAccountHtml, tickAccountHtml, keyRowHtml, pressHold } from './may-use-rows.js';
import { listedUseRow } from '../automation-keys.js'; // r5746 unit two: a listed grant's row, for THE model's verdict
import { archivedNamed } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import * as GM from '../grant-model.js'; // THE grant model (admits) — the key ticks never judge membership by themselves
import { beforeTick } from '../start-ticks.js'; // PURE (row B-604a): what is known of a tick before it is made
import { splitExtraArgs } from '../mode-args.js'; // the ONE split of a person's extra arguments
import { capsOf } from '../backend-caps.js'; // …and whether its program goes on with another conversation in a terminal: the caps row, never an id
import { openVaultWindow } from './vault-window.js';
import { withCreateAccess } from '../new-session-spec.js';
import { codexPermissionOf, codexFenceSays } from '../codex-permission-table.js'; // PURE: what each Codex mode is, as the adapter and the chat wrapper read it
import { formArgsSay } from './mode-args-said.js'; // row B-4492: the additional arguments name a permission mode too

import { defaultOnHost, machineLoginWords, machineLoginKey } from '../resume-account.js'; // PURE (B-a69b): what «Default» means on another machine, the start's own rule
import { FOLD_ROWS, unfoldReasons, foldPlan, footerChips, createRefusal, toolCycle, toolPickOf, toolChipText, accountRows, unknownSplit, chanCardShape, keyRows, keyTicksToWrite, lineageOf, liveGroupIds, vanishedTicks, toggleGroup, groupReach, resourceSummary, nameHint, folderOnOpen, folderOnGroups, folderOnEdit, folderOnCommit, folderOnLeave, folderShows } from './new-session-model.js';
import { isTeam, oneTeam } from './team-model.js'; // PURE (row B-5418): a conversation is of one team alone
import { VC_PHONE_MEDIA } from '../viewport-class.js'; // lane duo-build-1: the phone paths' ONE media list (compact ∪ regular)

const FOLD_KEY = 'vs.newSession.moreOpen';   // a per-device UI pref: '1' = the fold is open
const FOLD_IDS = { host: 'row-host', account: 'row-account', args: 'row-extra-args', worktree: 'row-worktree', tui: 'row-tui', third: 'row-third' };
const FOLD_NAMES = { host: 'Machine', account: 'Account', args: 'Additional Arguments', worktree: 'git worktree', tui: 'Terminal UI', third: 'Chat (interactive)' };
const $ = (id) => document.getElementById(id);
const ic = (k) => UI_ICONS[k] || '';
/** A Task Group's own name (the store always holds a title; the id is its last word) — never a channel conversation. */
const groupName = (g) => String(g.title || g.id);
/** The phone sheet — the stylesheet's own breakpoint, asked live (app.isMobile is read once, at boot). */
const narrow = () => !!(window.matchMedia && window.matchMedia(VC_PHONE_MEDIA).matches);
/** Names in quotes, the language's way (「X」「Y」 · “X”, “Y”). */
const quoted = (names) => names.map((n) => t('“{name}”', { name: n })).join(resolveLang() === 'en' ? ', ' : '');

export function installNewSessionForm(App) {
  /** Once, at dialog setup: the anchors the fold rows return to, every delegated click. */
  App.prototype._nsSetup = function () {
    const dlg = $('dialog-new-session');
    if (!dlg || this._nsWired) return;
    this._nsWired = true;
    // B-a858: THE RIGHT COLUMN IS LIVE while the form is open — a grant landed anywhere (the grants store's StateSync mirror, every
    // landed write), a Task Group's update that moves its META (metaChanged — never a log line; session-props' rule) or a channel
    // account connected / removed (channels-updated) re-reads what it may use, coalesced; the profiles' admission is asked again
    // with ITS key (the old answer stands until the new one lands). The re-read waits while the person types in the column or
    // presses in it, and runs at the release / the blur. Row B-604a: a press holds every other paint of the column too (_nsPaintRight), the
    // answer of a read asked before it among them
    { const shown = () => !!this._ns && !$('dialog-new-session')?.classList.contains('hidden');
      const typing = () => { const r = $('ns-right'), a = document.activeElement; return !!(r && a && r.contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /^(text|search|)$/i.test(String(a.type || ''))))); };
      const busy = () => !!this._nsHold?.held() || typing();
      const reread = () => { if (!shown()) return; clearTimeout(this._nsLiveT); this._nsLiveT = setTimeout(() => {
        if (!shown()) return; if (busy()) { this._nsLiveOwed = true; return; } this._nsLiveOwed = false;
        const adm = this._nsAdmits; if (adm && typeof this._loadNsAdmits === 'function') { this._nsAdmitsAsk = null; this._loadNsAdmits(adm.key ? String(adm.key).split(',') : [], adm.sig); }
        this._nsLoadAccounts(); this._nsLoadKeys(); }, 150); };
      this._nsLiveReread = reread;
      const sync = getStateSync(); if (sync) { try { sync.init('grants'); sync.on('grants', '*', reread); } catch { /* no mirror: the open and the interactions still paint */ } }
      // a channel signal re-reads only at an ACCOUNT-level change (it names no conversation: auth, enable, grains) — never at a message
      // pass (a hot account sends one per pass: 2 + N requests and a whole column redrawn each time, an open list closed under the hand)
      // a GRANT (who may use what, a per-conversation grain included) arrives on the grants mirror above, never on this signal
      const accountLevel = (m) => !m.partial && !(Array.isArray(m.changedKeys) && m.changedKeys.length);
      this.ws?.onGlobal?.((msg) => { if (msg && ((msg.type === 'tasks-updated' && metaChanged(msg)) || (msg.type === 'channels-updated' && accountLevel(msg)))) reread(); });
      const right = $('ns-right');
      const settle = () => { if (this._nsLiveOwed) setTimeout(() => { if (!busy() && this._nsLiveOwed) reread(); }, 0); };
      this._nsHold = right ? pressHold(right, { onEnd: settle }) : null;
      right?.addEventListener('focusout', settle);
    }

    this._ns = { taskIds: [], ticks: {}, keyTicks: {}, keys: null, tools: {}, fence: null, adapters: null, grains: {}, excepts: {}, open: {}, harness: null, isGit: false, gitFor: '', cwd: null, folder: null };
    for (const k of FOLD_ROWS) { const row = $(FOLD_IDS[k]); if (row && !row.__nsHome) { const a = document.createComment('ns-home:' + k); row.before(a); row.__nsHome = a; } }
    $('ns-more-toggle')?.addEventListener('click', () => {
      const b = $('ns-more-toggle'); const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      try { localStorage.setItem(FOLD_KEY, open ? '1' : '0'); } catch { /* a private window keeps it for the open */ }
    });
    const kindIc = { chat: 'robot', terminal: 'terminal' };
    for (const b of document.querySelectorAll('#ns-kind-seg button[data-kind]')) { const s = b.querySelector('.ns-kind-ic'); if (s && !s.firstChild) s.innerHTML = ic(kindIc[b.dataset.kind]); }
    $('ns-kind-seg')?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-kind]'); if (!b || b.disabled) return;
      this._nsKind(b.dataset.kind);
    });
    $('ns-be-phone')?.addEventListener('change', (e) => {   // the phone's backend: a native select over the same backing value
      const sel = $('input-backend'); if (!sel || sel.value === e.target.value) return;
      sel.value = e.target.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    for (const [id, other] of [['input-tui', 'input-third'], ['input-third', 'input-tui']]) $(id)?.addEventListener('change', (e) => { const o = $(other); if (e.target.checked && o) o.checked = false; this._nsRender(); });   // → #input-mode (the backing value Create reads); one of the two, or a chat
    $('row-task-groups')?.addEventListener('click', (e) => this._nsGroupsClick(e));
    try { window.matchMedia?.(VC_PHONE_MEDIA).addEventListener('change', () => { if (!$('dialog-new-session')?.classList.contains('hidden')) this._nsRender(); }); } catch { /* an old engine: the next open draws for the width */ }
    $('ns-be-seg')?.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-backend]'); if (!b) return;
      const sel = $('input-backend'); if (!sel || sel.value === b.dataset.backend) return;
      sel.value = b.dataset.backend;
      sel.dispatchEvent(new Event('change', { bubbles: true }));   // the ONE road: applyBackend (wired at setup)
    });
    $('input-session-name')?.addEventListener('input', () => { try { this._cwdField?.refresh(); } catch { } });
    // the folder's origin: typing makes it the person's; leaving it EMPTY lets the groups fill it again (never under the caret)
    $('input-cwd')?.addEventListener('input', (e) => { this._ns.folder = folderOnEdit(this._ns.folder, e.target.value); });
    const pfEl = this._cwdField?.el;
    pfEl?.addEventListener('focusout', () => setTimeout(() => {
      if (pfEl.contains(document.activeElement) || document.querySelector('.pf-picker')) return;   // its own list / picker is not leaving
      this._nsFolderTo(folderOnLeave(this._ns.folder, this._nsGroupFolders(), $('input-host')?.value || ''));
    }, 200));
    for (const id of ['input-model', 'input-effort', 'input-permission', 'input-account', 'input-extra-args', 'input-worktree', 'input-host', 'input-model-custom']) {
      $(id)?.addEventListener('change', () => this._nsRender());
    }
    $('input-extra-args')?.addEventListener('input', () => { this._nsPaintFoot(); this._nsPaintModeArgs(); });
    $('input-extra-args')?.addEventListener('input', () => { const { gives, next } = this._nsBeforeTick(); if (this._ns && gives + next !== this._nsTickSaid) this._nsPaintRight(); });   // row B-604a: a flag typed there may change what is known of a tick
    $('row-tools')?.addEventListener('click', (e) => this._nsToolsClick(e));
    $('ns-foot-info')?.addEventListener('click', (e) => { const c = e.target.closest('[data-chip]'); if (c) this._nsReveal(c.dataset.chip); });
    $('ns-right')?.addEventListener('click', (e) => this._nsRightClick(e));
    $('ns-right')?.addEventListener('change', (e) => {
      const x = e.target.closest('input[data-acc]');
      if (x) { this._ns.ticks[x.dataset.acc] = !!x.checked; if (!x.checked) delete this._ns.ticks[x.dataset.acc]; this._nsPaintRight(); }
      // r5746 unit two: a key's tick — the person's own (none ticked by a default); Create writes it, nothing before
      const k = e.target.closest('input[data-key-tick]');
      // (r5943 (3): the tick keeps its key's NAME, so a key gone at a later read is said by it)
      if (k) { const id = k.dataset.keyTick, row = this._nsKeyRows().find((x) => x.id === id); if (k.checked) this._ns.keyTicks[id] = row ? row.name : id; else delete this._ns.keyTicks[id]; this._nsPaintRight(); }
    });
  };

  /** Every open (showNewSessionDialog): the picked groups, no ticks, the harness's own tool defaults, fresh stores. */
  App.prototype._nsOpen = function ({ taskIds = [] } = {}) {
    this._nsSetup();
    const known = new Set((this.sidebar?._tasks || []).map((g) => g.id));
    this._ns = { ...this._ns, taskIds: (Array.isArray(taskIds) ? taskIds : []).filter((id) => known.has(id)), ticks: {}, keyTicks: {}, keys: null, tools: {}, fence: null, adapters: null, grains: {}, excepts: {}, open: {}, harness: null, isGit: false, gitFor: '', cwd: null, folder: null, team: null, teamKept: null, convIds: null, leads: null, there: null, teamBusy: null, third: null };
    this._nsAdmits = null; this._nsAdmitsAsk = null; // the profiles' admission is asked again on every open (their lists may have changed since)
    this._nsLiveOwed = false; this._nsHold?.drop(); // B-a858: nothing owed or held from an earlier open
    const more = $('ns-more-toggle');
    let open = false; try { open = localStorage.getItem(FOLD_KEY) === '1'; } catch { }
    more?.setAttribute('aria-expanded', String(open));
    this._nsLoadAccounts();
    this._nsLoadKeys();
    this._nsRender();
  };

  /** The Task Groups picked, in the order picked (what Create sends as taskIds). */
  App.prototype._nsTaskIds = function () { return [...(this._ns?.taskIds || [])]; };
  App.prototype._nsGroups = function () { return this._nsTaskIds().map((id) => this.sidebar?._taskById?.(id)).filter(Boolean); };
  /** The contract's groupsOf for the path field: the picked groups (selection order, `selected: true`). */
  App.prototype._nsGroupsOf = function () {
    return this._nsGroups().map((g) => ({ id: g.id, name: groupName(g), color: this.sidebar?.getTaskColor?.(g) || g.color || '', folders: this.sidebar?._folderPaths?.(g) || [], context: g.contextDir || null, selected: true }));
  };
  App.prototype._nsSetGroups = function (ids, { why = 'pick' } = {}) {
    this._ns.taskIds = ids;
    this._nsFolderFollow(); // a folder the groups gave follows them (add / remove / reorder); one the person chose stays
    try { window.__vsOp?.('ns-groups', { n: ids.length, why }); } catch { }
    this._fillBrowserProfileRow?.(ids);
    try { this._cwdField?.refresh(); } catch { }
    this._nsRender();
  };

  // ── 工作目录 ← 任务组 (lane new-session-group-folder-link — the owner: 「选了一个任务组会自动填充一个 path，但此时我删掉重新
  //    选择其他任务组，这个 path 不会改变」). The decisions are PURE (new-session-model.js folderOn*); this only shows them.
  /** The picked groups as the folder model takes them ({ id, folders }, in the order picked). */
  App.prototype._nsGroupFolders = function () {
    return this._nsGroups().map((g) => ({ id: g.id, folders: this.sidebar?._folderPaths?.(g) || [] }));
  };
  /** The folder model moves to `next`; a folder that follows is SHOWN — setDerived, the line naming the group it came from. */
  App.prototype._nsFolderTo = function (next) {
    if (!this._ns) return;
    const prev = this._ns.folder || null;
    this._ns.folder = next;
    const text = folderShows(prev, next);
    if (text == null) return;
    const g = next.from ? this.sidebar?._taskById?.(next.from) : null;
    const note = g ? t('(from Task Group «{name}»)', { name: groupName(g) }) : '';
    if (this._cwdField?.setDerived) this._cwdField.setDerived(text, { note });
    else { const i = $('input-cwd'); if (i) i.value = text; }
  };
  /** Every open: the caller's folder — a group's (derived) or another place (kept) — else what the picked groups give. */
  App.prototype._nsFolderOpen = function (cwd) {
    if (!this._ns) return;
    const next = folderOnOpen({ cwd, groups: this._nsGroupFolders(), host: $('input-host')?.value || '' });
    this._ns.folder = null;
    if (next.origin !== 'prefill-cwd') { this._nsFolderTo(next); return; }
    this._ns.folder = next;
    const i = $('input-cwd'); if (i) i.value = next.value;
    this._cwdField?.set(next.value, { commit: false });
  };
  /** The picked groups or the machine changed: re-derive a folder that follows. */
  App.prototype._nsFolderFollow = function () {
    if (this._ns) this._nsFolderTo(folderOnGroups(this._ns.folder, this._nsGroupFolders(), $('input-host')?.value || ''));
  };
  /** The field committed (path-field onCommit): a pick / a chip / the picker / Enter on their text is the person's. */
  App.prototype._nsFolderCommitted = function (info) {
    if (this._ns) this._ns.folder = folderOnCommit(this._ns.folder, info);
  };

  /** The 「可用工具」 pick the create sends (null = the harness's own settings stand). */
  App.prototype._nsToolPick = function () {
    const be = $('input-backend')?.value || 'claude';
    return toolPickOf(toolAllowlistFor(be), this._ns?.tools || {});
  };
  /** 「频道」's rows: THE account model, each access row judged by THE channel door's own verdict (channel-filter rowNames —
   *  unit what-it-may-use: one rule, never a membership test of the form's own); a conversation not created yet is on no list. */
  App.prototype._nsAccountRows = function () {
    const [ids, above] = this._nsGroupsAsJudged();
    return accountRows(this._ns?.adapters || [], this._ns?.grains || {}, ids, this._ns?.excepts || {}, (row, ctx) => CF.rowNames(row, ctx), above);
  };
  /** What is known before the tick (row B-604a, PURE beforeTick): whether it is given, only offered, or there is nobody to give it to. */
  App.prototype._nsBeforeTick = function () {
    const backend = $('input-backend')?.value || 'claude', terminal = $('input-mode')?.value === 'terminal', caps = capsOf(backend); return beforeTick({ backend, terminal, goesOn: (terminal ? caps.terminalGoesOn : caps.chatGoesOn) === true, args: splitExtraArgs($('input-extra-args')?.value || ''), elsewhere: !!$('input-host')?.value });
  };
  /** …in the words of a row itself → { account: [ticked, not ticked], key: [ticked, not ticked], locked }: a tick says what the hub does with it, no more. */
  App.prototype._nsRowWords = function () {
    const { gives } = this._nsBeforeTick(), off = [t('Not assigned to the picked Task Groups — tick to give this conversation (draft only)'), t('Not given — tick to give it to this conversation')];
    const later = t('The vault is locked: a key ticked here works once you unlock the vault'), offer = t('Not given — tick to have it offered after the start');
    if (gives === 'back') return { account: [t('Offered after the start, not given by itself · draft only'), offer], key: [t('Offered after the start, not given by itself'), offer], locked: later };
    if (gives === 'there') return { account: [t('Given once it is known that the conversation began there · draft only'), off[0]], key: [t('Given once it is known that the conversation began there'), off[1]], locked: later };
    return { account: [t('Written into the channel assignment at create: this conversation · draft only'), off[0]], key: [t('Given to this conversation at create'), off[1]], locked: t('The vault is locked: a key ticked here is granted now and works once you unlock the vault') };
  };
  /** …and at the foot of them, in the same states: what the conversation gets with no tick, and what becomes of one. */
  App.prototype._nsFootSay = function () {
    return {
      'no-id': t('A new conversation gets only what its Task Groups already grant'),
      back: t('This start gives only what the Task Groups already grant; what you tick here is offered after it, not given by itself'),
      there: t('A new conversation gets only what its Task Groups already grant; what you tick here is written into the same permission record once it is known that the conversation began there'),
      yes: t('A new conversation gets only what its Task Groups already grant; what you tick here is written into the same permission record'),
    }[this._nsBeforeTick().gives];
  };
  /** …said above the rows. */
  App.prototype._nsTickSay = function () {
    const { gives, next } = this._nsBeforeTick(), host = $('input-host'), name = (host?.selectedOptions?.[0]?.textContent || host?.value || '').replace(/\s*\(.*$/, ''); this._nsTickSaid = gives + next;
    const say = gives === 'no-id' ? t('In this program’s own terminal VibeSpace cannot see which conversation runs, so no channel account and no automation key can be ticked. Start it as a chat to tick them.')
      : gives === 'back' ? t('The additional arguments bring an older conversation back. What is ticked here is not given to that one by itself: it is offered in its properties after the start.')
        : gives === 'there' ? t('On {host}, what is ticked here is given once VibeSpace knows that the conversation began there. Where that machine cannot tell, it is offered in the conversation’s properties instead.', { host: name }) : '';
    const later = !next ? '' : $('input-mode')?.value === 'terminal' ? t('What is ticked here is also given to each conversation that begins later in this terminal (after /clear, or a branch), until you take it back.')
      : t('What is ticked here is also given to each conversation that begins later in this chat (after /clear), until you take it back.');
    return [[gives, say], ['next', later]].filter(([, words]) => words).map(([k, words]) => `<div class="ns-pv-via dim" data-tick-say="${k}">${escHtml(words)}</div>`).join('');
  };
  /** The accounts ticked for THIS conversation (rows a picked group already grants are not ticks). */
  App.prototype._nsChannelTicks = function () {
    if (this._nsBeforeTick().gives === 'no-id') return [];
    const rows = this._nsAccountRows();
    return rows.filter((r) => !r.granted && this._ns.ticks[r.id]).map((r) => ({ id: r.id, label: r.label }));
  };
  /** r5746 unit two: the keys as ticks — THE grant model's verdict over each listed grant (its 「除了」 riding it), the asker a
   *  conversation not created yet in the picked groups and their parents (PURE keyRows / lineageOf). */
  App.prototype._nsKeyRows = function () {
    const k = this._ns && this._ns.keys;
    if (!k || !k.ok) return [];
    const [ids, above] = this._nsGroupsAsJudged();
    return keyRows(k.list, ids, above, (g, F) => { const row = listedUseRow(g); return row ? GM.admits([row], F) : null; });
  };
  /** The picked Task Groups and the ones above them, as the hub will judge them (r5943 (1)): an archived one gives nothing and still leaves
   *  out (row B-96a4), so it stands as the grant model's mark; one the page does not list is not judged. */
  App.prototype._nsGroupsAsJudged = function () {
    const picked = this._nsTaskIds?.() || [], tasks = this.sidebar?._tasks || [];
    return [liveGroupIds(picked, tasks, GM.markOut), lineageOf(picked, tasks, GM.markOut)];
  };
  /** What Create writes: the ticked keys not reached already (a reached key gets no second grant). */
  App.prototype._nsKeyTicks = function () {
    // r5943 (2): a create in a mode that shows no keys row (the header's Terminal: no agent) sends no ticks — never one waiting
    // for an id that does not come
    if (terminalOnly($('input-backend')?.value || 'claude') || this._nsBeforeTick().gives === 'no-id') return [];
    return this._ns && this._ns.keys && this._ns.keys.ok ? keyTicksToWrite(this._nsKeyRows(), this._ns.keyTicks) : [];
  };

  /** The path field told us (contract onState) — the footer's refusal, the name's placeholder, the git probe. */
  App.prototype._nsCwdState = function (v) {
    if (!this._ns) return;
    this._ns.cwd = v || null;
    const name = $('input-session-name');
    if (name && !this._nsTeam?.()) name.placeholder = (v && v.status === 'ok' && nameHint(v.path)) || t('My Project');
    if (v && v.status === 'ok') this._nsProbeGit(v.path);
    this._nsPaintFoot();
  };
  App.prototype._nsProbeGit = function (path) {
    const host = $('input-host')?.value || '';
    const key = host + '\u0000' + path;
    if (!path || this._ns.gitFor === key) return;
    this._ns.gitFor = key; this._ns.isGit = false;
    clearTimeout(this._nsGitTimer);
    this._nsGitTimer = setTimeout(async () => {
      const q = `/api/file/info?path=${encodeURIComponent(String(path).replace(/\/+$/, '') + '/.git')}${host ? `&host=${encodeURIComponent(host)}` : ''}`;
      const r = await fetchJson(q);
      if (this._ns.gitFor !== key) return;
      this._ns.isGit = !!(r && !r.error);
      this._nsPlaceFold();
      this._nsPaintFoot();
    }, 250);
  };

  /** Everything derived from the dialog's choices, drawn again. */
  App.prototype._nsRender = function () {
    if (!this._ns || !$('dialog-new-session')) return;
    const be = $('input-backend')?.value || 'claude';
    const shell = terminalOnly(be);
    // the header
    const chip = $('ns-be-chip'); if (chip) chip.textContent = shell ? '' : be;   // a login shell runs no harness: no chip
    const hostSel = $('input-host');
    const hostName = hostSel && hostSel.value ? (hostSel.selectedOptions[0]?.textContent || hostSel.value).replace(/\s*\(.*$/, '') : t('This machine');
    const dot = document.querySelector('#ns-host-dot .ns-host-name'); if (dot) dot.textContent = hostName;
    // the backend switch: the HARNESSES the select offers (a harness not installed is a hidden option — not offered; the
    // plain shell is the header's 终端, never a backend chip — one choice, one place); the phone's native select mirrors it
    const seg = $('ns-be-seg'); const sel = $('input-backend'); const ph = $('ns-be-phone');
    if (seg && sel) {
      const opts = [...sel.options].filter((o) => !o.hidden && !terminalOnly(o.value));
      const sig = opts.map((o) => o.value + ':' + o.textContent).join('|');
      if (seg.dataset.sig !== sig) { seg.dataset.sig = sig; seg.innerHTML = opts.map((o) => `<button type="button" data-backend="${escHtml(o.value)}">${escHtml(o.textContent)}</button>`).join(''); }
      for (const b of seg.querySelectorAll('button')) { const on = b.dataset.backend === sel.value; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
      if (ph) { if (ph.dataset.sig !== sig) { ph.dataset.sig = sig; ph.innerHTML = opts.map((o) => `<option value="${escHtml(o.value)}">${escHtml(o.textContent)}</option>`).join(''); } if (!shell) ph.value = sel.value; }
      if (!shell) this._ns.harness = sel.value;   // the way back from 终端
    }
    // THE ONE MODE DOOR: Agent (a harness) | Terminal (a login shell); the harness's own terminal UI is the fold's tick
    const mode = $('input-mode');
    this._nsPaintThird();
    if (mode) mode.value = shell || ($('input-tui')?.checked && !this._nsLeading?.()) || $('input-third')?.checked ? 'terminal' : 'chat';   // (row B-5418: who leads a team is a chat)
    for (const b of document.querySelectorAll('#ns-kind-seg button')) {
      const on = (b.dataset.kind === 'terminal') === shell;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    }
    const sub = $('ns-left-sub');
    if (sub) sub.textContent = shell ? t('Prefilled from last time · a login shell, no harness') : t('Prefilled from last time · its own options go on the command line');
    $('ns-card-backend')?.classList.toggle('hidden', shell); $('ns-card-backend-h')?.classList.toggle('hidden', shell);   // 终端: the card is not drawn
    $('row-model')?.closest('.ns-pair')?.classList.toggle('hidden', shell);
    this._nsPaintGroups();
    this._nsPaintTeam?.();
    this._nsPaintTools();
    this._nsPaintModeArgs();
    this._nsPaintFence();
    this._nsPlaceFold();
    this._nsPaintRight();
    this._nsPaintFoot();
  };

  /** CHAT (INTERACTIVE), AN EXPERIMENT (row B-1c52): its row stands where the hub said that it can start one here (asked once an open form; its switch is the hub's, and an older hub says nothing), on the hub's own machine alone, and never for who begins a team as its lead (row B-5418: that one is a chat). Not offered: no tick */
  App.prototype._nsPaintThird = function () {
    const row = $('row-third'), box = $('input-third'), ns = this._ns; if (!row || !box || !ns) return;
    if (!ns.third) { const third = ns.third = { here: {} }; fetchJson('/api/backend-status?only=interactive').then((r) => { if (r && !r.error) third.here = r; if (this._ns && this._ns.third === third && Object.values(third.here).some((x) => x && x.interactive)) this._nsRender(); }); }
    const on = (ns.third.here[$('input-backend')?.value || 'claude'] || {}).interactive === true && !$('input-host')?.value && !this._nsLeading?.(); row.classList.toggle('hidden', !on); if (!on) box.checked = false;
  };
  /** UNDER THE PERMISSION MODE (row B-73e4): what this machine makes of it where Codex's own sandbox does not work. The hub's check is read when such a harness is
   *  drawn, and again at each change of the mode (or chat / terminal) until it said no: a form opened in a hub's first seconds hears it too. Until it is read, and wherever it
   *  cannot be, nothing is said. A person's pick is never changed by it */
  App.prototype._nsPaintFence = function () {
    const row = $('row-permission'), sel = $('input-permission'); if (!row || !sel) return;
    const be = $('input-backend')?.value || 'claude', ns = this._ns, own = !terminalOnly(be) && (toolAllowlistFor(be) || {}).kind === 'sandbox';
    const pick = `${$('input-mode')?.value}|${sel.value}`;
    if (own && !(ns.fence && (ns.fence.noSandbox === true || ns.fence.pick === pick))) {
      const fence = ns.fence = { pick };
      fetchJson('/api/backend-status?only=noSandbox').then((r) => { fence.noSandbox = !!(r && r[be] && r[be].noSandbox === true); if (this._ns && this._ns.fence === fence) { this._nsPaintModeArgs(); this._nsPaintFence(); } });
    }
    const says = own ? codexFenceSays(sel.value, { noSandbox: ns.fence.noSandbox === true, elsewhere: !!$('input-host')?.value, terminal: $('input-mode')?.value === 'terminal', approval: ns.tools.approval || null, sandbox: ns.tools.sandbox || null }) : null;
    let note = row.querySelector('.ns-fence-note'); if (!note && !says) return;
    if (!note) { note = document.createElement('small'); note.className = 'ns-fence-note'; row.appendChild(note); }
    const label = (mode) => [...sel.options].find((o) => (o.value || 'default') === mode)?.textContent || mode;
    note.classList.toggle('hidden', !says);
    note.textContent = !says ? '' : says.terminal ? t('Codex’s sandbox does not work on this machine: in a terminal it runs without one, and most commands and file changes are made without asking you.')
      : t('Codex’s sandbox does not work on this machine: “{picked}” starts as “{real}” here, which may change files.', { picked: says.dropped || label(sel.value || 'default'), real: label(says.as) });
  };

  /** …and WHERE THE ADDITIONAL ARGUMENTS NAME A MODE TOO (row B-4492): said, the pick stays as it is. Whether they give way to it is the hub's rule, and that asks whether Codex's sandbox works on the machine it starts on: a paired one's is taken to (hand-mode.js fenceAt) */
  App.prototype._nsPaintModeArgs = function () {
    const row = $('row-permission'), sel = $('input-permission'); if (!row || !sel) return;
    const says = formArgsSay(this.settings, { args: $('input-extra-args')?.value || '', backend: $('input-backend')?.value || 'claude', picked: sel.value, hand: sel.dataset?.stated === sel.value, terminal: $('input-mode')?.value === 'terminal', pick: this._nsToolPick(), fence: !!$('input-host')?.value || this._ns?.fence?.noSandbox !== true });
    let note = row.querySelector('.ns-args-note'); if (!note && !says) return;
    if (!note) { note = document.createElement('small'); note.className = 'ns-args-note'; row.appendChild(note); }
    note.classList.toggle('hidden', !says); note.textContent = says;
  };

  // ── LEFT: 可用工具 ──────────────────────────────────────────────────────────
  App.prototype._nsPaintTools = function () {
    const box = $('row-tools'); if (!box) return;
    const be = $('input-backend')?.value || 'claude';
    const row = terminalOnly(be) ? null : toolAllowlistFor(be);
    box.classList.toggle('hidden', !row);
    if (!row) { box.innerHTML = ''; box.dataset.kind = ''; return; }
    const st = this._ns.tools;
    const perm = $('input-permission')?.value || '';
    const pick = toolPickOf(row, st);
    const ans = toolAllowlistArgs({ backend: be, pick: pick || {} });
    const reset = `<button type="button" class="ns-link" data-tools-reset ${pick ? '' : 'disabled'} title="${escHtml(t('Back to the harness’s own settings'))}">${escHtml(t('Default'))}</button>`;
    const cmd = (args) => args.map((a) => (/[ ,]/.test(a) ? `"${a}"` : a)).join(' ');
    box.dataset.kind = row.kind;
    if (row.kind === 'tools') {
      const chips = row.tools.map((x) => {
        const s = st[x] || ''; const keep = (row.keep || []).includes(x);
        const words = s === 'allow' ? t('allowed, asks no more') : s === 'deny' ? t('removed') : t('default');
        const tip = keep ? t('Bash cannot be ✗: VibeSpace’s own reporting tools (status, messages, tasks) run through Bash, so their allow rules are always kept') : t('Click: default → ✓ allow (asks no more) → ✗ remove → default');
        return `<button type="button" class="ns-tool-chip${s ? ' ' + s : ''}" data-tool="${escHtml(x)}" aria-label="${escHtml(x + ': ' + words)}" title="${escHtml(tip)}">${s === 'allow' ? '<b>✓</b>' : s === 'deny' ? '<b>✗</b>' : ''}${escHtml(x)}${keep ? `<span class="ns-keep" aria-hidden="true">${ic('lock')}</span>` : ''}</button>`;
      }).join('');
      const warn = [];
      if (pick && pick.allow.length && perm === 'bypassPermissions') warn.push(t('Permission mode is bypass: a ✓ changes nothing (nothing asks anyway); a ✗ still removes the tool'));
      box.innerHTML = `<span class="ns-lab">${escHtml(t('Available tools'))} <span class="ns-lab-hint">${escHtml(t('Claude Code’s own switch — not a VibeSpace rule'))}</span>${reset}</span>
        <div class="ns-tool-chips" role="group" aria-label="${escHtml(t('Available tools'))}">${chips}</div>
        <div class="ns-tool-flags" id="ns-tool-flags">${ans.dirty ? `${escHtml(t('Adds to the command line:'))} <code>${escHtml(cmd(ans.args))}</code>` : escHtml(t('Default: which tools ask and which just run is Claude Code’s own settings plus the permission mode above'))}</div>
        <div class="ns-tool-flags">${ic('lock')} ${escHtml(t('Bash cannot be ✗: VibeSpace’s own reporting tools (status, messages, tasks) run through Bash, so their allow rules are always kept'))}</div>
        ${warn.map((w) => `<div class="ns-tool-warn">${escHtml(w)}</div>`).join('')}`;
      return;
    }
    const preset = codexPermissionOf(perm);
    const sb = st.sandbox || preset.sandbox, ap = st.approval || preset.approval;
    const seg2 = (k, vals, cur, def) => `<span class="ns-seg ns-small" role="group" aria-label="${escHtml(k === 'sandbox' ? t('Sandbox') : t('Approval'))}">${vals.map((v) => `<button type="button" class="${v === cur ? 'on' : ''}" data-codex="${k}" data-v="${escHtml(v)}" aria-pressed="${v === cur}" title="${v === def ? escHtml(t('the permission mode’s default')) : ''}">${escHtml(v)}${v === def ? `<i>${escHtml(t('·default'))}</i>` : ''}</button>`).join('')}</span>`;
    const full = toolAllowlistArgs({ backend: be, pick: { sandbox: sb, approval: ap } });
    box.innerHTML = `<span class="ns-lab">${escHtml(t('Available tools'))} <span class="ns-lab-hint">${escHtml(t('Codex’s own sandbox and approval — the default follows the permission mode'))}</span>${reset}</span>
      <div class="ns-codex-tools"><span class="ns-ck">${escHtml(t('Sandbox'))}</span>${seg2('sandbox', row.sandbox, sb, preset.sandbox)}<span class="ns-ck">${escHtml(t('Approval'))}</span>${seg2('approval', row.approval, ap, preset.approval)}</div>
      <div class="ns-tool-flags" id="ns-tool-flags">${escHtml(t('Command line:'))} <code>${escHtml(cmd(full.args))}</code>${pick ? '' : ' ' + escHtml(t('(the permission mode’s default)'))}</div>`;
  };
  App.prototype._nsToolsClick = function (e) {
    const be = $('input-backend')?.value || 'claude';
    const row = toolAllowlistFor(be); if (!row) return;
    if (e.target.closest('[data-tools-reset]')) { this._ns.tools = {}; this._nsRender(); return; }
    const chip = e.target.closest('[data-tool]');
    if (chip) {
      const x = chip.dataset.tool; const next = toolCycle(row, x, this._ns.tools[x] || '');
      if (next) this._ns.tools[x] = next; else delete this._ns.tools[x];
      this._nsRender();
      $('row-tools')?.querySelector(`[data-tool="${CSS.escape(x)}"]`)?.focus();
      return;
    }
    const cx = e.target.closest('[data-codex]');
    if (cx) {
      const k = cx.dataset.codex, v = cx.dataset.v;
      const preset = codexPermissionOf($('input-permission')?.value || '');
      if (v === preset[k]) delete this._ns.tools[k]; else this._ns.tools[k] = v;   // the mode's own value is no pick
      this._nsRender();
    }
  };

  // ── LEFT: the fold ──────────────────────────────────────────────────────────
  App.prototype._nsPresentRows = function () {
    const be = $('input-backend')?.value || 'claude';
    const shell = terminalOnly(be);
    const team = !shell && !!this._nsLeading?.(), present = team ? [] : ['host'];   // (row B-5418: a team works on this machine, and a chat leads it)
    const acct = $('row-account'); if (acct && acct.style.display !== 'none') present.push('account');
    if (!shell) present.push('args', ...(team ? [] : ['tui']));   // the harness's own terminal UI: Agent mode only (a login shell IS a terminal)
    if (!shell && !$('row-third')?.classList.contains('hidden')) present.push('third');
    if (!shell && worktreeCapsFor(be).supported) present.push('worktree');
    return present;
  };
  App.prototype._nsWhy = function () {
    const acctSel = $('input-account');
    const nAcc = acctSel ? Math.max(0, [...acctSel.options].length - 2) : 0;   // Default + the machine login, then one per account
    const why = unfoldReasons({ sessions: this.sidebar?._allSessions || [], hosts: this._nsHosts || [], accounts: nAcc, isGit: !!this._ns.isGit, tuiDefault: this.settings?.get?.('session.defaultMode') === 'terminal' });
    if ($('input-host')?.value && !why.host) why.host = $('input-host').selectedOptions[0]?.textContent || $('input-host').value;   // opened ON a machine
    if ($('input-worktree')?.checked) why.worktree = why.worktree || true;
    if ($('input-tui')?.checked) why.tui = why.tui || 'ticked';   // a ticked row never hides its value
    if ($('input-third')?.checked) why.third = 'ticked';
    return why;
  };
  App.prototype._nsPlaceFold = function () {
    const body = $('ns-more-body'), more = $('ns-more'); if (!body || !more) return;
    const why = this._nsWhy();
    const { up, folded } = foldPlan({ present: this._nsPresentRows(), why });
    this._ns.folded = folded;
    for (const k of FOLD_ROWS) {
      const row = $(FOLD_IDS[k]); if (!row || !row.__nsHome) continue;
      if (up.includes(k)) { if (row.previousSibling !== row.__nsHome) row.__nsHome.after(row); }
      else if (folded.includes(k)) body.appendChild(row);
      else if (row.previousSibling !== row.__nsHome) row.__nsHome.after(row);   // not offered: home (its own rule hides it)
      const note = row.querySelector(':scope > .ns-auto-note');
      const words = up.includes(k) ? this._nsWhyWords(k, why) : '';
      if (words && !note) row.insertAdjacentHTML('beforeend', `<span class="ns-auto-note">${escHtml(words)}</span>`);
      else if (note) { if (words) note.textContent = words; else note.remove(); }
    }
    more.classList.toggle('hidden', !folded.length);
    const names = $('ns-more-names'); if (names) names.textContent = folded.map((k) => t(FOLD_NAMES[k])).join(' · ');
  };
  App.prototype._nsWhyWords = function (k, why) {
    if (k === 'host' && why.host) return t('Opened by itself: {why}', { why: t('a paired machine “{name}” is in use', { name: String(why.host).replace(/\s*\(.*$/, '') }) });
    if (k === 'account' && why.account) return t('Opened by itself: {why}', { why: t('you have {n} accounts', { n: why.account }) });
    if (k === 'worktree' && why.worktree && this._ns.isGit) return t('Opened by itself: {why}', { why: t('this folder is a git repository') });
    if (k === 'tui' && why.tui === true) return t('Opened by itself: {why}', { why: t('your sessions start in the terminal by default (Settings)') });
    return '';
  };
  /** A footer chip's press: its row, unfolded when it is folded, scrolled to, its control focused. */
  App.prototype._nsReveal = function (k) {
    const ids = { backend: narrow() ? 'ns-be-phone' : 'ns-be-seg', model: 'input-model', effort: 'input-effort', permission: 'input-permission', tools: 'row-tools', kind: 'ns-kind-seg', host: 'input-host', account: 'input-account', args: 'input-extra-args', worktree: 'input-worktree', tui: 'input-tui', third: 'input-third', cwd: 'input-cwd', name: 'input-session-name', 'team-limits': 'ns-team-limits' };
    const target = k === 'groups' ? document.querySelector('#row-task-groups [data-tg-add]') : (terminalOnly($('input-backend')?.value || 'claude') && k === 'backend' ? $('ns-kind-seg') : $(ids[k]));
    if (!target) return;
    if ((this._ns.folded || []).includes(k)) { $('ns-more-toggle')?.setAttribute('aria-expanded', 'true'); }
    const row = target.closest('label, .ns-row, .ns-seg') || target;
    try { row.scrollIntoView({ block: 'nearest' }); } catch { }
    (target.matches('input, select, button') ? target : target.querySelector('input, select, button'))?.focus();
    row.classList.add('ns-flash'); setTimeout(() => row.classList.remove('ns-flash'), 900);
  };

  /** NOTHING PICKED, ANOTHER MACHINE (B-a69b, 主开发 r16701 (B) / (C)): what «Default» means there, before the press — the start's own rule
   *  (src/resume-account.js defaultOnHost). `line` = it is not used there and the start runs on that machine's own login, named as far as it is known;
   *  `refused` = the start would refuse it by name (a sign-in, a paired machine, logins sent), and Create is held on the same sentence. `key` = who that is as
   *  one word (主开发 r16770: the create carries it, and the start compares it with what it finds there): 'default' = the default goes there itself; also where
   *  that machine's own login IS the default no line is drawn, and the key says whose it was. That machine is being asked, or did not answer: said as that, no login named. */
  const unheardThere = (host) => ({ key: 'unheard', line: t('{host} did not answer, so whose login is there is not known. Create asks it again. To start without knowing, pick {host}’s own login here.', { host }) });
  App.prototype._nsDefaultThere = function (row, hostId, host) {
    if (!row || !hostId) return {};
    const be = row.backend || 'claude', own = this._nsAsking === hostId ? { login: null, state: 'asking' } : this._hostOwnLogin(hostId, be);
    const d = defaultOnHost(row, { verdict: this._hostVerdicts?.[hostId]?.[row.id] || null, logins: this._usageLogins || null, login: own.login, ...this._hostSends(hostId) });
    if (d.on === 'refused' && d.why === 'paired') return { refused: billingRow(be).apiKeys ? t('Your default, “{name}”, is not used on {machine}: a sign-in is never sent to a paired machine. Pick what runs there: {machine}’s own login, an account signed in there, or an API key.', { name: row.name || '?', machine: host })
      : t('Your default, “{name}”, is not used on {machine}: a sign-in is never sent to a paired machine. Pick {machine}’s own login.', { name: row.name || '?', machine: host }) };
    if (d.on !== 'machine' && !d.there) return d.on === 'refused' ? {} : { key: 'default' };
    if (own.state === 'asking') return { key: 'asking', line: t('{host} is being asked whose login is there: this conversation would run on that login.', { host }) };
    if (own.state === 'unheard') return unheardThere(host);
    if (d.there) return { key: machineLoginKey(own.login) };
    return { key: machineLoginKey(own.login), line: t('Your default, “{name}”, is not used on {host}: this conversation runs on {login}.', { name: row.name || '?', host, login: machineLoginWords(own.login, { t, hostName: host }) }) };
  };
  /** …the line, right under the account's row, standing also while that row is folded away. */
  const byDefault = () => { const acct = $('input-account'); return !!acct && !acct.value && $('row-account')?.style.display !== 'none'; };
  App.prototype._nsPaintThere = function (there) {
    if (there !== undefined) this._nsThere = there;
    const el = $('ns-acct-there'); if (!el) return;
    const words = byDefault() ? this._nsThere?.line || '' : '';
    if (el.textContent !== words) el.textContent = words;
    el.hidden = !words;
  };

  /** …and WHO it names, as one word ('' = an account is picked, or this machine): what the create carries as `defaultTold`. */
  App.prototype._nsNamedThere = function () { return byDefault() ? this._nsThere?.key || '' : ''; };
  /** AT THE PRESS THAT MACHINE IS ASKED ANEW whose login is there (主开发 r16770: the line is as old as its last answer), the line saying so meanwhile. Bounded past
   *  the hub's own wait for that machine. Not asked where the default goes there itself, or nothing is named. */
  App.prototype._nsAskThere = async function (hostId) {
    if (!hostId || ['', 'default'].includes(this._nsNamedThere())) return;
    this._nsAsking = hostId;
    try { const asked = this._askHostLogin(hostId, 25000); this._nsFollowAccounts(); await asked; } catch (e) { console.warn('[new session] the ask of whose login is there failed:', e); }   // the press goes on to be judged on what is drawn: never held for ever
    finally { this._nsAsking = null; try { this._nsFollowAccounts(); } catch (e) { console.warn('[new session]', e); if (this._nsThere?.key === 'asking') this._nsPaintThere(unheardThere(this._hostLabel(hostId))); } }   // …nor on a line that says it is being asked
  };
  /** …AND THE PRESS IS HELD ONCE where another login than the one under it is named now (`told`), or none any more with «Default» still picked (the default was cleared or
   *  changed meanwhile), or one now where none was at the press; and always where that machine did not answer: the start would refuse by name, with the form gone → the sentence to say | '' */
  App.prototype._nsOtherThere = function (told, host) {
    const now = this._nsNamedThere();
    if (now === 'unheard' || now === 'asking') return this._nsThere.line;
    return now !== told && (told ? now || byDefault() : now && this._nsThere?.line) ? this._nsThere?.line || t('what “Default” means on {host} has changed since', { host }) : '';
  };

  // ── FOOTER ──────────────────────────────────────────────────────────────────
  App.prototype._nsRefusal = function () {
    const team = this._nsTeamHolds?.(); if (team !== undefined) return team;   // row B-5418
    const here = $('row-account')?.style.display === 'none' ? '' : $('input-account')?.selectedOptions?.[0]?.dataset.here || '';   // «Default» stands and its account cannot run on the machine picked
    if (here) return { row: 'account', text: here, key: null };
    const be = $('input-backend')?.value || 'claude';
    return createRefusal({ cwd: this._ns?.cwd || this._cwdField?.verdict?.() || null, modelsNone: !!document.querySelector('#row-model .ns-models-none:not(.hidden)'), models: this._modelsState?.() || 'ok', account: this._acctRefused?.() || '', noAgent: terminalOnly(be) });
  };
  App.prototype._nsPaintFoot = function () {
    const box = $('ns-foot-info'); if (!box || !this._ns) return;
    this._nsPaintThere?.();
    const no = this._nsRefusal();
    if (no) { box.innerHTML = `<span class="ns-refuse" role="status">✕ ${escHtml(t('Cannot create yet: {why}', { why: no.text || t(no.key) }))}</span>${no.row === 'account' && no.text ? `<button type="button" class="ns-chip" data-chip="account">${escHtml(t('Change this'))}</button>` : ''}`; box.dataset.refused = no.row; return; }   // an account that cannot be used: the way to its row
    box.dataset.refused = ''; if (this._nsTeam?.()?.lead) { box.textContent = ''; return; }   // (a conversation that runs leads: nothing of this form is started)
    const be = $('input-backend')?.value || 'claude';
    const shell = terminalOnly(be);
    const sel = $('input-backend'); const modelSel = $('input-model');
    const model = modelSel?.value === '__custom__' ? ($('input-model-custom')?.value.trim() || '') : (modelSel?.value || '');
    const acctRow = $('row-account'); const acct = $('input-account'), acctOpt = acct && acct.value ? acct.selectedOptions[0] : null;
    const [acctName, ...acctWhy] = (acctOpt?.textContent || '').split(' — ');   // an account that stands though it cannot be used says why: its name is cut, never the reason
    const hostSel = $('input-host');
    const row = toolAllowlistFor(be);
    const chips = footerChips({
      backend: be, backendLabel: sel?.selectedOptions[0]?.textContent || be, shell, model, effortRow: !$('row-effort')?.classList.contains('hidden'), effort: $('input-effort')?.value || '',
      permission: $('input-permission')?.value || '', tools: shell ? '' : toolChipText(row, this._nsToolPick()), tui: !shell && !this._nsLeading?.() && !!$('input-tui')?.checked, third: !shell && !!$('input-third')?.checked,
      hostRow: !this._nsLeading?.(), hostName: hostSel && hostSel.value ? (hostSel.selectedOptions[0]?.textContent || '').replace(/\s*\(.*$/, '') : '',
      accountRow: !!acctRow && acctRow.style.display !== 'none', account: acctOpt?.disabled && acctWhy.length ? [acctName.slice(0, 32), ...acctWhy].join(' — ') : (acctOpt?.textContent || '').slice(0, 32),
      argsRow: !shell, args: $('input-extra-args')?.value.trim() || '', worktreeRow: !shell && worktreeCapsFor(be).supported, worktree: !!$('input-worktree')?.checked,
    }, this._ns.folded || []);
    box.innerHTML = chips.map((c) => `<button type="button" class="ns-chip${c.cls ? ' ' + c.cls : ''}${c.folded ? ' folded' : ''}" data-chip="${c.row}" title="${escHtml(t('Change this'))}">${escHtml(c.word ? t(c.text) : c.text)}</button>`).join('');
  };

  // ── RIGHT: 能用什么 ──────────────────────────────────────────────────────────
  App.prototype._nsLoadAccounts = async function () {
    const seq = (this._nsAccSeq = (this._nsAccSeq || 0) + 1);
    const d = await fetchJson('/api/channels?scope=accounts');
    if (seq !== this._nsAccSeq) return;
    const listRead = !!(d && !d.error && Array.isArray(d.adapters));   // r12793 (b): a list that could not be read is UNKNOWN, never «no account»
    const adapters = listRead ? d.adapters.filter((a) => a && !a.builtin && a.listed !== false) : [];
    const grains = {}, excepts = {}, cardsUnread = {};
    await Promise.all(adapters.map(async (a) => {
      const v = await fetchJson(`/api/channels/adapters/${encodeURIComponent(a.id)}/view`);
      const g = v && v.adapter && v.adapter.accountGrain;
      if (v && v.adapter && v.adapter.indexReading) { grains[a.id] = null; return; }   // r12738 t5: unknown while the index reads — the form draws nothing for it
      if (!v || v.error || !v.adapter) { grains[a.id] = null; cardsUnread[a.id] = true; return; }   // r12793 (a): its card could not be read — unknown, never an empty list
      grains[a.id] = g && Array.isArray(g.access) ? g.access : [];
      excepts[a.id] = g && Array.isArray(g.except) ? g.except : [];   // lane grants-unify's 「除了」: the members its group / everyone rows leave out
    }));
    if (seq !== this._nsAccSeq || !this._ns) return;
    this._ns.adapters = adapters; this._ns.grains = grains; this._ns.excepts = excepts; this._ns.cardsUnread = cardsUnread; this._ns.listUnread = !listRead;
    this._nsPaintRight();
  };
  /** r5746 unit two — 「自动化密钥」 READ: the store's own list (POST /api/automation/keys/read — the records and their grants, never a
   *  value; the vault's state rides it). A list HELD unread (its `held`) or refused is said by name — never an empty list. */
  App.prototype._nsLoadKeys = async function () {
    const seq = (this._nsKeySeq = (this._nsKeySeq || 0) + 1);
    const r = readAnswer(await fetchJson('/api/automation/keys/read', { method: 'POST' }));
    if (seq !== this._nsKeySeq || !this._ns) return;
    this._ns.keys = r && r.ok && !r.held ? { ok: true, state: String(r.state || ''), list: Array.isArray(r.keys) ? r.keys : [] }
      : { ok: false, why: (r && r.held && r.held.why) || (r && (r.error || r.code)) || t('server unreachable') };
    this._nsPaintRight();
  };
  /** The header's Agent | Terminal — THE one mode door (one choice, one place). Terminal = a login shell with no harness:
   *  the backing select takes its shell option through applyBackend (the ONE road); the harness picked so far is kept for
   *  the way back. The harness's own terminal UI is NOT this switch — it is the fold's tick (#input-tui). */
  App.prototype._nsKind = function (kind) {
    const sel = $('input-backend'); if (!sel || !this._ns) return;
    const shellNow = terminalOnly(sel.value || 'claude');
    const harness = (v) => !!v && [...sel.options].some((o) => o.value === v && !o.hidden && !terminalOnly(o.value));
    let to = null;
    if (kind === 'terminal' && !shellNow) to = [...sel.options].find((o) => terminalOnly(o.value))?.value || null;
    else if (kind !== 'terminal' && shellNow) to = harness(this._ns.harness) ? this._ns.harness : ([...sel.options].find((o) => harness(o.value))?.value || null);
    if (!to || to === sel.value) return;
    sel.value = to;
    sel.dispatchEvent(new Event('change', { bubbles: true }));   // the ONE road: applyBackend (wired at setup)
    try { window.__vsOp?.('ns-kind', { kind }); } catch { }
  };

  // ── LEFT: 任务组 — under the name, above the folder (the folder's candidates are computed from it) ─────────────
  /** A session's membership is a first-class field beside its name: the chips in the order picked (= taskIds), KEYED by
   *  the group's id and patched in place; the sentence under them says what membership brings (none picked = a plain grey
   *  sentence, never a warning). No Task Group exists at all ⇒ no row (nothing to pick). */
  App.prototype._nsPaintGroups = function () {
    const row = $('row-task-groups'); if (!row || !this._ns) return;
    const all = this.sidebar?._taskBoardOrder?.() || [];
    row.classList.toggle('hidden', !all.length);
    if (!row.querySelector('.ns-tg-box')) {
      row.innerHTML = `<span class="ns-lab"><span class="ns-tg-lab"></span><span class="ns-lab-hint ns-tg-hint"></span></span><div class="ns-tg-box" id="ns-tg-box" role="group"><button type="button" class="ns-tg-add" data-tg-add></button></div><div class="ns-tg-reason" aria-live="polite"></div>`;
    }
    row.querySelector('.ns-tg-lab').textContent = t('Task Groups');
    row.querySelector('.ns-tg-hint').textContent = t('several allowed · decides where it is listed, what context it gets, who can see it');
    const box = row.querySelector('.ns-tg-box'); const add = box.querySelector('[data-tg-add]');
    box.setAttribute('aria-label', t('Task Groups (several allowed)'));
    const groups = this._nsGroups();
    const want = new Set(groups.map((g) => g.id));
    for (const c of [...box.querySelectorAll('.ns-tg-chip')]) if (!want.has(c.dataset.tgChip)) c.remove();
    groups.forEach((g, i) => {
      let c = [...box.querySelectorAll('.ns-tg-chip')].find((x) => x.dataset.tgChip === g.id);
      if (!c) {
        c = document.createElement('span'); c.className = 'ns-tg-chip'; c.dataset.tgChip = g.id;
        c.innerHTML = '<span class="ns-tg-n"></span><span class="tvg-dot"></span><span class="ns-tg-name"></span><button type="button" class="ns-tg-x">×</button>';
      }
      const color = this.sidebar?.getTaskColor?.(g) || g.color || '';
      c.style.setProperty('--g-color', color);
      c.querySelector('.tvg-dot').style.setProperty('--g-color', color);
      c.title = groupName(g) + ' · ' + g.id;
      c.querySelector('.ns-tg-n').textContent = String(i + 1);
      c.querySelector('.ns-tg-name').textContent = groupName(g);
      const x = c.querySelector('.ns-tg-x'); x.dataset.tgX = g.id; x.setAttribute('aria-label', t('Remove “{name}”', { name: groupName(g) }));
      if (box.children[i] !== c) box.insertBefore(c, box.children[i] || add);
    });
    add.textContent = groups.length ? '+' : t('+ Pick Task Groups');
    add.setAttribute('aria-label', t('+ Pick Task Groups'));
    const why = row.querySelector('.ns-tg-reason');
    why.classList.toggle('dim', !groups.length);
    why.textContent = !groups.length ? t('No Task Group: listed only under «Sessions», with its own folder and context')
      : groups.length === 1 ? t('It will be listed in this group and get its context; the folder below is suggested from its folders ↓')
        : t('It will be listed in these {n} groups and get their context; the folder below is suggested from their folders ↓', { n: groups.length });
  };
  App.prototype._nsGroupsClick = function (e) {
    const x = e.target.closest('[data-tg-x]');
    if (x) { e.preventDefault(); this._nsSetGroups(this._nsTaskIds().filter((id) => id !== x.dataset.tgX), { why: 'remove' }); return; }
    const add = e.target.closest('[data-tg-add]');
    if (add) { e.preventDefault(); this._nsGroupMenu(add); }
  };

  App.prototype._nsRightClick = function (e) {
    const tog = e.target.closest('[data-res-tog]');
    if (tog) { const k = tog.dataset.resTog; this._ns.open[k] = !this._ns.open[k]; this._nsPaintRight(); return; }
    if (e.target.closest('[data-goto-groups]')) { this._nsReveal('groups'); return; }
    if (e.target.closest('[data-ns-reread]')) { e.preventDefault(); this._nsLoadAccounts(); return; }   // r12793: the form's own read again of its accounts
    const door = e.target.closest('[data-door]');
    if (door) { e.preventDefault(); this._nsDoor(door.dataset.door, door.dataset); }
  };
  /** THE KEPT LINE (r5746): a form a road kept is shown as it was — one line says so, «Start empty» opens it afresh with this open's
   *  own values (app.showNewSessionDialog's normal road); the rows are read again (a store changed meanwhile shows), the ticks stay. */
  App.prototype._nsKeptShow = function (kept) {
    const dlg = $('dialog-new-session'); if (!dlg) return;
    let line = dlg.querySelector('.ns-kept');
    if (!kept) { line?.remove(); return; }
    if (!line) { line = document.createElement('div'); line.className = 'ns-kept'; line.setAttribute('role', 'status'); dlg.querySelector('.ns-head')?.after(line); }
    line.innerHTML = `<span>${escHtml(t('What you entered was kept.'))}</span><button type="button" class="ns-kept-empty">${escHtml(t('Start empty'))}</button>`;
    line.querySelector('.ns-kept-empty').addEventListener('click', () => { const args = kept.args || {}; this._nsKept = null; this.showNewSessionDialog(args); });
    this._nsLoadAccounts?.(); this._nsLoadKeys?.(); this._nsRender?.();   // a kept reopen reads the stores again, its ticks kept
  };

  /** A door: the store's own window. The dialog closes (it is a modal over the workspace: the store's window cannot be used beside it),
   *  and EVERYTHING ENTERED IS KEPT (r5746, the owner's incident): the next open shows the form as it was, with its kept line. */
  App.prototype._nsDoor = function (door, ds = {}) {
    this.hideDialogs({ keepNs: true });
    if (door === 'vault' || door === 'keys') openVaultWindow(this);
    else if (door === 'chan') this.openChannel?.(ds.acc || undefined);
    else if (door === 'integrations') this.openIntegration?.();
    else if (door === 'group' && ds.tid) this.openTaskDetail?.(ds.tid);
  };
  /** The 任务组 picker: every group, a tick and its order for the picked ones; a press picks / unpicks. A popover at the
   *  «+» on the desktop; on the phone a BOTTOM SHEET (full-width 50 px rows under the thumb, ✓, 完成). */
  App.prototype._nsGroupMenu = function (anchor) {
    document.querySelectorAll('.ns-tg-menu, .ns-tg-scrim').forEach((m) => m.remove());
    const sheet = narrow();
    const menu = document.createElement('div');
    menu.className = 'ns-tg-menu' + (sheet ? ' ns-tg-sheet' : ''); menu.setAttribute('role', 'listbox'); menu.setAttribute('aria-multiselectable', 'true'); menu.setAttribute('data-popover', '');
    menu.setAttribute('aria-label', t('Task Groups'));
    const all = this.sidebar?._allSessions || [];
    const members = (g) => { try { return this.sidebar?._getTaskSessionKeys?.(g, all)?.size || 0; } catch { return 0; } };
    let scrim = null;
    const off = (e) => { if (!menu.contains(e.target) && e.target !== anchor && e.target !== scrim) close(); };
    const close = () => { menu.remove(); scrim?.remove(); document.removeEventListener('pointerdown', off, true); };
    const draw = () => {
      const picked = this._nsTaskIds();
      const items = (this.sidebar?._taskBoardOrder?.() || []).filter((g) => !g.archived || picked.includes(g.id)).map((g) => {
        const i = picked.indexOf(g.id);
        const folder = this.sidebar?._folderLabel ? this.sidebar._folderLabel((this.sidebar?._folderPaths?.(g) || [])[0] || '') : ((this.sidebar?._folderPaths?.(g) || [])[0] || '');   // B-06de: another machine's row by its name
        const small = sheet ? `<small>${escHtml([folder, t('{n} session(s)', { n: members(g) })].filter(Boolean).join(' · '))}</small>` : '';
        return `<button type="button" class="ns-tg-item${i >= 0 ? ' on' : ''}" role="option" aria-selected="${i >= 0}" data-tg="${escHtml(g.id)}"><span class="ns-tg-ord">${i >= 0 ? i + 1 : ''}</span><span class="tvg-dot" style="--g-color:${escHtml(this.sidebar?.getTaskColor?.(g) || g.color || '')}"></span><span class="ns-tg-it"><span>${escHtml(groupName(g))}</span>${small}</span>${sheet ? `<span class="ns-tg-tick" aria-hidden="true">${i >= 0 ? '✓' : ''}</span>` : ''}</button>`;
      }).join('') || `<div class="ns-pv-via dim">${escHtml(window.app?.sidebar?._tasksUnread ? t("Task Groups cannot be read right now — For you says why") : t('No Task Groups yet'))}</div>`;   // THE STORE HELD UNREAD: the hold, never «none»
      menu.innerHTML = (sheet ? `<div class="ns-sheet-h"><span><b>${escHtml(t('Task Groups'))}</b> · ${escHtml(t('several, in the order tapped'))}</span><button type="button" data-tg-done>${escHtml(tc('sheet', 'Done'))}</button></div>` : '') + items;
    };
    draw();
    menu.addEventListener('click', (e) => {
      if (e.target.closest('[data-tg-done]')) { close(); return; }
      const b = e.target.closest('[data-tg]'); if (!b) return;
      const next = oneTeam(toggleGroup(this._nsTaskIds(), b.dataset.tg), b.dataset.tg, (id) => isTeam(this.sidebar?._taskById?.(id)), this._nsLeads?.()?.id); this._nsSetGroups(next.ids, { why: 'pick' }); draw();
      if (next.out) showToast(t('A conversation is of one team alone, so “{team}” is not picked', { team: groupName(this.sidebar._taskById(next.out)) }));   // row B-5418
    });
    if (sheet) {
      scrim = document.createElement('div'); scrim.className = 'ns-tg-scrim';
      scrim.addEventListener('click', close);
      document.body.append(scrim, menu);
    } else {
      document.body.appendChild(menu);
      const r = anchor.getBoundingClientRect();
      menu.style.left = Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px';
      menu.style.top = (r.bottom + 4 + menu.offsetHeight > innerHeight ? Math.max(8, r.top - menu.offsetHeight - 4) : r.bottom + 4) + 'px';
    }
    setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
  };

  // ── RIGHT: 能用什么 — what the session may use, READ from the left; cards on the desktop, an accordion on the phone ──
  /** A granted row's 「除了」 member, by name (a conversation: the sidebar's own name ladder; a group: its title). */
  App.prototype._nsExceptName = function (p) {
    if (p.kind === 'group') { const g = this.sidebar?._taskById?.(p.id); return g ? (g.archived ? archivedNamed(groupName(g)) : groupName(g)) : t('a deleted Task Group'); }
    const k = String(p.key || p.id || ''); const bare = k.slice(k.indexOf(':') + 1);   // a conversation key: '<backend>:<id>' (or the bare id)
    const s = (this.sidebar?._allSessions || []).find((x) => x.backendSessionId === bare || x.sessionId === bare);
    return (s && sessionDisplayName(s)) || (p.name ? String(p.name) : t('a conversation not live now'));
  };
  App.prototype._nsPaintRight = function () {
    const box = $('ns-right'); if (!box || !this._ns) return;
    if (this._nsHold?.wait(() => this._nsPaintRight())) return;   // row B-604a: a person presses in the column; it is drawn once the press is over
    const be = $('input-backend')?.value || 'claude';
    const shell = terminalOnly(be);
    const phone = narrow();
    const bprof = $('row-browser-profile');
    if (bprof) bprof.remove();   // kept across the redraw (its select is what Create reads)
    const on = `<span class="ns-on">${escHtml(t('On'))}</span>`;
    // the rows are THE shared renderers (src/lib/may-use-rows.js — Session Properties' «What it may use» draws with them too)
    const prov = provRow;
    const acc = (r) => accLine(r, !!this._ns.open[r.key]);
    const head = `<div class="ns-col-h"><b>${escHtml(t('What it may use'))}</b><span>${escHtml(t('VibeSpace’s own records — grants by resource; what its Task Groups grant is already ticked'))}</span></div>`;
    // 会话 — READS the left column's 任务组 row (no picker here)
    const groups = this._nsGroups();
    const all = this.sidebar?._allSessions || [];
    const reach = groupReach(groups.map((g) => { try { return { keys: [...(this.sidebar?._getTaskSessionKeys?.(g, all) || [])] }; } catch { return { keys: [] }; } }));
    const names = quoted(groups.map(groupName));
    const reachWords = groups.length === 1 ? t('Joined {names} — can see and message the {n} session(s) in this group; groups it did not join only reach the sessions it starts itself', { names, n: reach.sessions })
      : groups.length ? t('Joined {names} — can see and message the {n} session(s) in these {g} groups; groups it did not join only reach the sessions it starts itself', { names, n: reach.sessions, g: reach.groups })
        : t('No Task Group — it only reaches the sessions it starts itself');
    const goto = $('row-task-groups')?.classList.contains('hidden') ? '' : ` <button type="button" class="ns-link" data-goto-groups>${escHtml(groups.length ? t('Change on the left') : t('Pick Task Groups on the left'))} ↖</button>`;
    const sessions = { key: 'sessions', cls: 'locked', data: 'data-row="sessions"', icon: ic('lock'), name: t('Sessions'), what: t('Read, message, start new ones'), end: on, badge: on,
      sub: `<div class="ns-pv-via${groups.length ? '' : ' dim'}" data-reach>${escHtml(reachWords)}${goto}</div>`,
      sum: groups.length ? t('Joined {names} · {n} session(s)', { names, n: reach.sessions }) : t('No Task Group — only the sessions it starts') };
    if (shell) {   // 终端: no agent — 「会话」 + one sentence (the design's C-terminal board)
      const plain = `<div class="ns-plain">${escHtml(t('A Terminal has no agent: channels, browser profiles and the vault need an agent, so they are not listed. In this shell you sign in and open browsers yourself.'))}</div>`;
      box.innerHTML = head + (phone ? `<div class="ns-res-list">${acc(sessions)}</div>` : `<div class="ns-card-h">VibeSpace</div><div class="ns-card" data-card="vibespace">${prov(sessions)}</div>`) + plain;
      if (bprof) { const hold = document.createElement('div'); hold.hidden = true; hold.appendChild(bprof); box.appendChild(hold); }
      return;
    }
    // built in
    const BUILTIN = [['artifacts', t('Artifacts it makes'), t('The files it writes, shown in this conversation’s Artifacts')], ['feedback', t('Feedback'), t('Tells the maintainers where a tool felt wrong')], ['pages', t('Page publishing'), t('Publishes a page on this VibeSpace')]];
    const builtinRows = BUILTIN.map(([k, n, w]) => prov({ cls: 'locked', data: `data-builtin="${k}"`, icon: ic('lock'), name: n, what: w, end: on })).join('');
    // 频道 — one tick per account (the same assignment record the Channels window writes); a group grant ticked + locked, its 除了
    const say = this._nsTickSay(), rowWords = this._nsRowWords(), nobody = this._nsBeforeTick().gives === 'no-id';   // (row B-604a: what is known before a tick; `nobody`: there is no conversation to give it to, so none is asked for)
    const rows = this._nsAccountRows().filter((r) => !nobody || r.granted);   // THE account model over THE channel door's verdict (unit what-it-may-use)
    // r12774 F1: NOT READ IS NEVER EMPTY — accounts whose grants are unknown while the channels index reads are said in ONE dim line (never
    // «No account connected yet» and its Integrations door: they are connected); the engine's loaded word re-reads this form (a
    // channels-updated naming no conversation), so they appear here by themselves once the list is read
    // r12793 (a) / r12794: of the unknown accounts, those whose own card could not be read are said so (never «the channels are starting») —
    // both counted over the ONE filter the card lists by (unknownSplit), so the reading count is never below nought
    const { unknown: unknownN, failed: failedN, reading: readingN } = unknownSplit(this._ns.adapters || [], this._ns.grains || {}, this._ns.cardsUnread || {});
    const rereadBtn = `<button type="button" class="ns-link" data-ns-reread="1">${escHtml(t('Read again'))}</button>`;
    const chanReading = (readingN ? `<div class="ns-pv-via dim" data-fact="chan-reading">${escHtml(t('The channels are starting: the list of conversations is being read — {n} account(s) not listed yet; they appear here once it is read', { n: readingN }))}</div>` : '')
      + (failedN ? `<div class="ns-pv-via dim" data-fact="chan-unread">${escHtml(t('{n} account(s) could not be read just now — not listed here', { n: failedN }))} ${rereadBtn}</div>` : '');
    const cardShape = chanCardShape({ adaptersRead: !!this._ns.adapters, listUnread: !!this._ns.listUnread, rows: rows.length, unknown: unknownN });
    const rowsHtml = rows.map((r) => {
      if (r.granted) return grantedAccountHtml(r, { groupNameOf: (id) => groupName(this.sidebar?._taskById?.(id) || { id }), exceptName: (p) => this._nsExceptName(p), quoted });
      const ticked = !!this._ns.ticks[r.id];
      return tickAccountHtml(r, { ticked, words: rowWords.account });
    }).join('');
    const accRows = nobody && !rows.length ? '' : cardShape.shape === 'rows' ? rowsHtml + (cardShape.withReading ? chanReading : '')
      : cardShape.shape === 'reading' ? chanReading
      : cardShape.shape === 'unread' ? `<div class="ns-pv-via dim" data-fact="chan-list-unread">${escHtml(t('The channel accounts could not be read'))} ${rereadBtn}</div>`
      : `<div class="ns-pv-via dim" data-fact="noacc">${escHtml(cardShape.shape === 'noacc' ? t('No account connected yet') : t('Reading the accounts…'))}${cardShape.shape === 'noacc' ? ' ' + doorBtn('integrations', t('Integrations')) : ''}</div>`;
    const sm = resourceSummary({ rows, ticks: this._ns.ticks });
    const chanSum = [t('{n} account(s) through Task Groups', { n: sm.granted }), sm.ticked ? t('{n} ticked here', { n: sm.ticked }) : '', sm.todo ? t('{n} more to tick', { n: sm.todo }) : ''].filter(Boolean).join(' · ');
    const chan = { key: 'chan', data: 'data-row="chan"', icon: ic('chat'), name: t('Channels'), what: t('Inbox: read, search, draft — one tick per account'), end: doorBtn('chan', t('Channels window')),
      sub: accRows, body: accRows + `<div class="ns-res-door">${doorBtn('chan', t('Channels window'))}</div>`, sum: this._ns.adapters ? (this._ns.listUnread ? t('The channel accounts could not be read') : unknownN ? (readingN ? t('The channels are starting — {n} account(s) not listed yet', { n: unknownN }) : t('{n} account(s) could not be read just now — not listed here', { n: failedN })) : chanSum) : t('Reading the accounts…'),   // r12774 F1: no count while any account is unknown
      badge: sm.todo ? `<span class="ns-badge todo">${escHtml(t('{n} to tick', { n: sm.todo }))}</span>` : '' };
    // 浏览器 — only the profiles the picked groups admit
    const hostSel = $('input-host');
    let browser = null;
    if (hostSel && hostSel.value) {
      const words = t('Sessions on {host} cannot use this machine’s browser profiles', { host: (hostSel.selectedOptions[0]?.textContent || hostSel.value).replace(/\s*\(.*$/, '') });
      browser = { key: 'browser', cls: 'fact', data: 'data-fact="bprof"', icon: ic('globe'), name: t('Browser'), what: words, sum: words };
    } else if (bprof && bprof.style.display !== 'none') {
      const hidden = Number(bprof.dataset.hiddenCount || 0);
      const pick = bprof.querySelector('select');
      const chosen = pick && pick.value ? (pick.selectedOptions[0]?.textContent || '').replace(/\s+—.*$/, '') : '';
      const sub = `<div class="ns-pv-subrow"><span class="ns-pv-subk">${escHtml(t('Profile'))}</span><span data-slot="bprof"></span></div><div class="ns-pv-via dim">${escHtml(t('Only the profiles open to this conversation (or its Task Groups) are listed'))}${hidden ? escHtml(t(' · {n} more are not open to it', { n: hidden })) : ''}</div>`;
      browser = { key: 'browser', data: 'data-row="bprof"', icon: ic('globe'), name: t('Browser'), what: t('Opens a browser with a profile'), sub, sum: chosen ? t('Profile {name}', { name: quoted([chosen]) }) : t('No profile (temporary browser)') };
    }
    const vault = { key: 'vault', cls: 'fact', data: 'data-fact="vault"', icon: ic('lock'), name: t('Vault'), what: t('2FA codes and security keys (passkeys) — by purpose: the agent gets the purpose, never the value'), end: doorBtn('vault', t('Vault')) };
    vault.sum = t('By purpose — the agent gets the purpose, never the value'); vault.body = `<div class="ns-pv-via dim">${escHtml(vault.what)}</div><div class="ns-res-door">${vault.end}</div>`;
    // 自动化密钥 (r5746 unit two — the owner's «可以» to the mock): one tick per key, none ticked by a default; a key the picked
    // groups (their parents too) or All agents already grant is ticked and locked with its source and its 「除了」; the vault
    // locked and the store unreadable are said by name — the conversation is created either way
    const ks = this._ns.keys, kRows = this._nsKeyRows().filter((r) => !nobody || r.reached);
    const keyDoor = doorBtn('keys', t('Automation keys window'));
    const keySay = !ks ? `<div class="ns-pv-via dim" data-key-say="reading">${escHtml(t('Reading the automation keys…'))}</div>`
      : !ks.ok ? `<div class="ns-pv-via ns-key-say err" data-key-say="unread">${escHtml(t('The automation keys could not be read ({why}): this conversation is created without them', { why: ks.why }))}</div>`
        : ks.state === 'locked' && kRows.length ? `<div class="ns-pv-via ns-key-say" data-key-say="locked">${escHtml(rowWords.locked)}</div>` : '';
    const gone = ks && ks.ok && !nobody ? vanishedTicks(kRows, this._ns.keyTicks) : [];   // r5943 (3): a ticked key gone since — said, never silent
    const keyGone = gone.length ? `<div class="ns-pv-via ns-key-say" data-key-say="gone">${escHtml(t('Ticked before and no longer in the store (revoked or removed) — not given: {names}', { names: quoted(gone) }))}</div>` : '';
    const keyLines = ks && ks.ok ? (kRows.map((r) => keyRowHtml(r, { ticked: !!this._ns.keyTicks[r.id], groupNameOf: (id) => groupName(this.sidebar?._taskById?.(id) || { id }), exceptName: (p) => this._nsExceptName(p), archivedName: (id) => { const g = this.sidebar?._taskById?.(id); return g && g.archived ? groupName(g) : null; }, quoted,
      words: rowWords.key })).join('')
      || (nobody ? '' : `<div class="ns-pv-via dim" data-key-say="none">${escHtml(t('No automation key yet'))}</div>`)) : '';
    const kReached = kRows.filter((r) => r.reached).length, kTicked = kRows.filter((r) => !r.reached && this._ns.keyTicks[r.id]).length;
    const keys = { key: 'keys', data: 'data-row="keys"', icon: ic('link'), name: t('Automation keys'), what: t('An outside party uses a key on its behalf — one tick per key; its value is never shown'), end: keyDoor,
      sub: keySay + keyGone + keyLines, body: keySay + keyGone + keyLines + `<div class="ns-res-door">${keyDoor}</div>`,
      sum: !ks ? t('Reading the automation keys…') : !ks.ok ? t('could not be read') : t('{n} of {m} ticked', { n: kReached + kTicked, m: kRows.length }) };
    const foot = `<div class="ns-reach-foot">${ic('info')} <span>${escHtml(this._nsFootSay())}</span></div>`;
    const res = [sessions, chan, browser, vault, keys].filter(Boolean);
    if (phone) {
      const builtin = { key: 'builtin', cls: 'locked', icon: ic('lock'), name: t('{n} built-ins', { n: BUILTIN.length }), sum: t('Artifacts · Feedback · Page publishing — always on'), badge: on, body: `<div class="ns-card ns-builtin">${builtinRows}</div>` };
      box.innerHTML = head + say + `<div class="ns-res-list" data-card="vibespace">${[builtin, ...res].map(acc).join('')}</div>` + foot;
    } else {
      box.innerHTML = head + `<div class="ns-card-h"><i class="ns-dot"></i>${escHtml(t('Built in · always on'))}</div><div class="ns-card ns-builtin">${builtinRows}</div>`
        + `<div class="ns-card-h">VibeSpace</div>${say}<div class="ns-card" data-card="vibespace">${res.map(prov).join('')}</div>` + foot;
    }
    const slot = box.querySelector('[data-slot="bprof"]');
    if (bprof) { if (slot) slot.appendChild(bprof); else { const hold = document.createElement('div'); hold.hidden = true; hold.appendChild(bprof); box.appendChild(hold); } }
  };

  // (What the form ticked is given by THE HUB, row B-604a: it goes with the create, and a page keeps none of it for later. The two
  // writers below are a tick's in Session Properties, of a conversation that has its id: may-use-section.js.)
  /** r5746 unit two — A TICKED KEY BECOMES THAT STORE's OWN GRANT for the conversation: POST /api/automation/keys/:id/grants
   *  {subjects: ['session:<its id>'], reach: 'opened'} → the engine's grant() and the tree's one grant model (its use row in the
   *  grants store) — the narrowest reach (the key's openings only); a person's door (the page's sign-in: an agent's token is
   *  refused human_only). A refusal is said ONCE by name (a key revoked meanwhile, the store unreadable) — the conversation stays.
   *  → true when the grant landed. */
  App.prototype._nsWriteKeyGrant = async function (key, cid) {
    const r = await fetchJson(`/api/automation/keys/${encodeURIComponent(key.id)}/grants`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subjects: [`session:${cid}`], reach: 'opened' }) });
    if (r && r.ok) { try { window.__vsOp?.('ns-key-grant', { key: key.id }); } catch { } return true; }
    showToast(t('Could not give the automation key “{name}” to this conversation: {why}', { name: key.name || key.id, why: (r && (r.error || r.code)) || t('server unreachable') }), { type: 'error', duration: 9000 });
    return false;
  };
  App.prototype._nsWriteAccess = async function (acc, cid, again = true) {
    const st = await grainState({ kind: 'account', adapter: { id: acc.id } });
    if (!st) return;
    const access = withCreateAccess(st.access, cid);
    if (!access) return;   // it already holds a row there
    const r = await fetchJson(`/api/channels/adapters/${encodeURIComponent(acc.id)}/access`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access, base: st.stamp }) });
    if (r && r.ok) { try { window.__vsOp?.('ns-access', { adapter: acc.id }); } catch { } return; }
    if (r && (r.code === 'grain-changed' || r.code === 'base_needed') && again) return this._nsWriteAccess(acc, cid, false);   // the list moved since the read (`base_needed`: a group was marked «this group only»): read it again, once
    showToast(t('Could not open “{name}” to this conversation: {why}', { name: acc.label || acc.id, why: (r && (r.error || r.code)) || t('server unreachable') }), { type: 'error', duration: 9000 });
  };
}
