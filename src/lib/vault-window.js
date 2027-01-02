// THE VAULT WINDOW (lane vault-contents-window — the owner 2026-10-19: "vault 能不能加一个查看现在所有存储内容的功能，类似
// google password manager，需要输入密码才能查看一段时间"). Every credential the vault seals, listed MASKED (src/vault-inventory.js
// makes the rows: no character of a value, only a length class). The first 「显示」 (or 「全部显示」)
// asks for the second password again (「验证是你」, POST /api/vault/reveal-session — src/lib/vault-reveal.js: the window is
// THIS PAGE's, its secret in page memory only); for the next 5 minutes — a FIXED window the hub keeps, the countdown chip
// says how long — each 「显示」 is ONE POST /api/vault/reveal answering ONE value. A value goes in through `.value` only (never innerHTML), lives only in its row's field while that row is open
// (hiding it forgets it; the window closing ends the reveal window), and never rides StateSync / WS. 「复制」 clears the
// clipboard after 30 s when the page can. The doors per row are the store's own: 「删除」 through its own route with its
// card's confirm, 「换新…」 opens the re-authorize door where the store has one (integrations, channels).
// THE ONE DOOR (lane vault-one-door — the owner 2026-10-19, 「这个没必要分成两个按钮吧」): ⚙ System ▸ Vault… is the only gear row
// and opens THIS window; its HEADER is what the old ⚙ dialog held — the state (since when, set up when), the doors by state
// (设置第二密码… · 解锁… · 立即锁定 · 修改第二密码…) and 闲置后锁定 — over vault-unlock.js's facts and modals.
// V2 (lane vault-window-v2, design q-047 §3 — the owner 2026-10-19 「鉴于要支持的种类越来越复杂，建议重新设计一下 vault 界面的
// UI」; decision ④: group by the nine purposes, the store named under 技术细节): a RAIL of purposes with counts (PURE
// purposeOf — one row, one purpose), a BAR (search · sort · provenance · 只看可显示 · 添加…), each row = name + meta · kind chip
// · provenance chip (PURE provenanceOf) · state chip · last use · its doors by kind, and 「需要你」 at the top = For you's OWN open
// items of origin 'vault' (inboxModel — the same items, the same answers: answered here, gone from the tray; answered there,
// gone here). A reveal's reason is its 「显示」's HELP (title), never a chip-like sentence beside the value (the owner's
// confusion note 2026-10-20: 「只为交给外界」 read as the key's state). KEYED: a row element lives while its row's facts do — a
// search, a filter, a sort or a refresh MOVES nodes (an open value stays where it is); a phone (or a narrow window) gets the
// rail as a chip strip and the filters behind ONE 筛选… (a container query over the same nodes, never a second renderer).
// Locked: the rail counts say «—», the list one sentence + 解锁…, NO 添加… (locked = read-only, q-033; no greyed control).
// Entry points: ⚙ System ▸ Vault…, the sidebar's System panel line, the vault's door (`vs-vault-door`) while unlocked, a
// 「需要你」 item's door in For you (focus = its row).
import { t } from './i18n.js';
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { fetchJson, showToast, showConfirmDialog, copyText, createModalShell, showContextMenu, heldWordsOf, familyHeldWords, halfStands, readAnswer } from './utils.js';
import { UI_ICONS } from './icons.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { registerMenuItem } from './contributions.js';
import { showUnlock, showSetup, showChange, vaultFacts, onVaultFacts, refreshVaultFacts, lockNow, setIdleHours, stateIconEl, vaultWaitLine } from './vault-unlock.js';
import { revealLeftMs, revealHeaders, onRevealChange, noteRevealLeft, forgetReveal, endReveal, revealValue, revealWords, askRevealPassword } from './vault-reveal.js';
import { notUploadedLine } from './mounts-dialog.js';
import { vaultSecretForm, secretWord } from './vault-secret-form.js';   // row B-0b6d (r7504 (1)): the turn's own dialog asks the second password as the verify dialog does // r2: THE PAGE's window (its secret in page memory)
import { removeAccount, showReauthAccountDialog } from './channel-account-dialogs.js';
import { passkeyDeleteWords } from './browser-panel-model.js';
import { namedLiveRows, providerRemoveWords } from './provider-roster.js';   // the Vault window's provider Remove says which conversations run on it (one wording with the roster)
import { KIND_WORDS, countdownText, CLIPBOARD_CLEAR_MS, PURPOSES, purposeOf, PROVENANCES, provenanceOf, PROVENANCE_FILTERS, stateChipsOf, viewOf, bandItemsOf, bandDoorsOf, bandOf, SEARCHED_FIELDS } from '../vault-inventory.js'; // PURE: the rows' rules (test-vault-inventory)
import { jobExtras } from './vault-job-row.js'; // lane vault-job-approval: the Background jobs an entry is approved for — one chip each, ✕ = take back + stop
import { useExtras, useSigOf } from './vault-use-row.js'; // lane vault-use-grants: «Who may use it» — the members (hosts, end, uses) + 「Who may use it…」
import { loadAutomation, automationExtras, showMintDialog } from './vault-automation.js'; // design q-046: «Automation keys» — mint, grant, revoke (never a value)
import { loadLogins, loginExtras, showLoginAddDialog } from './vault-login-row.js'; // lane browser-login: a website login's row — what it holds, who may have it filled + 用于… + 网站登录…
import { wideHeaderDoors, loginHeld, showLoginGrantPicker, showAnySiteDialog, showAnyAccountDialog } from './vault-login-grants.js';   // the owner 2026-11-17: what a login holds (its two-step door), the three grant dialogs + the wider doors on the «Web logins» head
const LOGIN_DOORS = Object.freeze({ held: loginHeld, grant: showLoginGrantPicker, anySite: showAnySiteDialog, anyAccount: showAnyAccountDialog });   // handed to each login row (it imports no dialog — the paste box's bundle stays as it is)
import { loadTotp, totpExtras, showTotpAddDialog } from './vault-totp-row.js'; // design q-047 L1 (lane vault-totp): a two-step code's row — 看码 + its ring (GET /api/vault/totp/:name), 用于…; lane vault-totp-add: 添加… ▸ 两步验证…
import { totpNote } from './vault-totp-row.js';   // r3275 (4): the two-step grants list's ONE note (its own line: test-vault-kinds-census cuts the line above by its text)
import { fileExtras, showFileAddDialog, keptLineWords, removeKeptFiles } from './vault-file-row.js'; // lane lg-vault-file (B-0830): a FILE's row — its name, size, kind, the passphrase it needs + Download; 文件…
import { addOrderOf, familyOf } from '../vault-kinds.js'; // PURE: THE KIND REGISTRY (lane vault-entry-description: familyOf — which kinds carry a name and a description) — which 添加… doors must exist, in its order (scripts/test-vault-kinds-census.mjs)
import { buttonsOf, savingWords } from '../foryou-actions.js'; // B-ef1b: a band item's DECLARED buttons (the registry's words; runAction runs them)
import { movedLine, controlKey } from './user-todos-row.js'; // r10866: a press refused because its item moved — the row's one line; r10911: a press in flight
import { inboxModel } from './user-todos-actions.js'; // lane vault-window-v2: 「需要你」 = For you's own items (one store, one set of answers)
import { showSecretAddDialog, showSecretPasteDialog, showWordsEditDialog } from './vault-paste-box.js'; // lane vault-paste-request: 「其他密钥或密码…」 + an agent's paste request answered here (THE box, as a dialog)

const ICON = svgIcon16('<rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/><circle cx="8" cy="10.5" r="1"/>');
const MASK = '••••••••';
const vwEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** THE ICONS as elements (this module names no HTML sink — test-vault-inventory ①b): 16-unit stroke glyphs, built node by node. */
const SVG_NS = 'http://www.w3.org/2000/svg';
const GLYPHS = {
  person: [['circle', { cx: 8, cy: 5, r: 3 }], ['path', { d: 'M2.5 14a5.5 5.5 0 0111 0' }]],
  bot: [['rect', { x: 3, y: 5, width: 10, height: 8, rx: 2 }], ['path', { d: 'M8 2v3M6 9h.01M10 9h.01' }]],
  key: [['circle', { cx: 5.5, cy: 10.5, r: 3 }], ['path', { d: 'M8 8l6-6M11 5l2 2M9.5 6.5l1.5 1.5' }]],
  lock: [['rect', { x: 3, y: 7, width: 10, height: 7, rx: 1.5 }], ['path', { d: 'M5.5 7V5a2.5 2.5 0 015 0v2' }]],
  qr: [['rect', { x: 2, y: 2, width: 5, height: 5 }], ['rect', { x: 9, y: 2, width: 5, height: 5 }], ['rect', { x: 2, y: 9, width: 5, height: 5 }], ['path', { d: 'M9 9h2v2M14 9v2h-2M9 14h2M12 12h2v2' }]],
  warn: [['path', { d: 'M8 2l6.5 11.5h-13z' }], ['path', { d: 'M8 7v3M8 12h.01' }]],
  bolt: [['path', { d: 'M9 1.5L3 9h4.5L7 14.5 13 7H8.5z' }]],
  search: [['circle', { cx: 7, cy: 7, r: 4.5 }], ['path', { d: 'M10.5 10.5L14 14' }]],
  plus: [['path', { d: 'M8 3v10M3 8h10' }]],
  eye: [['path', { d: 'M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z' }], ['circle', { cx: 8, cy: 8, r: 2 }]],
  copy: [['rect', { x: 5, y: 5, width: 8, height: 8, rx: 1.5 }], ['path', { d: 'M3 11V4a1 1 0 011-1h7' }]],
  filter: [['path', { d: 'M2 3.5h12M4.5 8h7M7 12.5h2' }]],
};
function glyph(name, size = 12) {
  const s = document.createElementNS(SVG_NS, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'vw-ico' })) s.setAttribute(k, String(v));
  for (const [tag, attrs] of GLYPHS[name] || []) { const c = document.createElementNS(SVG_NS, tag); for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, String(v)); s.append(c); }
  return s;
}
const btnEl = (label, cls, { icon = null, title = null } = {}) => { const b = vwEl('button', `vw-btn ${cls || ''}`.trim()); b.type = 'button'; if (icon) b.append(glyph(icon)); b.append(document.createTextNode(label)); if (title) b.title = title; return b; };
const SIZE_WORDS = { short: () => t('short'), medium: () => t('medium'), long: () => t('long'), 'very long': () => t('very long'), unknown: () => t('unknown length') };
const kindWord = (k) => t(KIND_WORDS[k] || 'Secret');
const whenText = (ms) => when(ms);
const whenShort = (ms) => when(ms);
/** A row's name in the page's words: an integration's / a hub secret's label is an English key (` · <machine>` after it). */
const WORDED = new Set(['integrations', 'secrets']);
const labelWord = (row) => (WORDED.has(row.store) ? String(row.label).split(' · ').map((p, i) => (i ? p : t(p))).join(' · ') : row.label);
const purposeWord = (id) => t((PURPOSES.find((p) => p.id === id) || { label: 'Other' }).label);
const PROV_ICON = { me: 'person', scan: 'qr', 'hub-mint': 'key', 'agent-mint': 'bot', 'agent-put': 'bot', system: 'lock', request: 'person' };
/** The provenance chip's help — where the value came from (a fact of its making; a later reveal does not change it). */
const PROV_HELP = {
  me: () => t('A person stored it — in this window, a card or Settings'),
  scan: () => t('A person scanned or pasted it'),
  'hub-mint': () => t('VibeSpace made it itself — nobody typed it in'),
  'agent-mint': () => t('An agent had VibeSpace make it — the agent never saw the value'),
  'agent-put': () => t('An agent stored a value it had seen — rotate it'),
  system: () => t('VibeSpace uses it itself — it is never shown'),
  request: () => t('You typed it in at an agent\'s request — the conversation that asked is named'),   // lane vault-use-grants
};
const provWord = (id) => t((PROVENANCES.find((p) => p.id === id) || PROVENANCES[0]).label);
/** lane vault-use-grants: a ROW's provenance words — a request-made entry names the conversation that asked. */
const provWordOf = (row) => { const id = provenanceOf(row) || 'me'; return id === 'request' ? t('Filled by you · asked for by {who}', { who: (row.askedBy && row.askedBy.name) || t('an agent') }) : provWord(id); };
/** THE REVEAL DOOR'S HELP (the owner's confusion note 2026-10-20): why a value is shown is the 「显示」 button's own help. */
const showHelp = (row) => (row.store === 'automation'
  ? t('Show the key\'s value — only to hand it to an outside system; agents inside use it by grant and never need to see it')
  : isTotp(row) ? t('Show the seed and its settings as an otpauth link — the second password is asked once; the code itself needs none')   // the owner's amendment to q-047 ①: the seed behind 验证是你
  : t('Show this value — the second password is asked once, then values stay visible for 5 minutes'));
const stateWord = (c) => (c.id === 'expired' ? t('Expired') : c.id === 'expires' ? t('Expires in {n} days', { n: c.days }) : t('Rotate suggested'));
const isTotp = (row) => row.kind === 'totp' || !!(row.doors && row.doors.code);
const isLogin = (row) => row.kind === 'login' && !!(row.doors && row.doors.login);   // lane browser-login
const SORT_CHOICES = [['used', () => t('Recently used')], ['name', () => t('Name')], ['kind', () => t('Kind')], ['created', () => t('Newest')]];   // design q-047 §3.2: 最近使用 first

/** 删除'S CONFIRM WORDS, keyed by the registry's `confirmKey` (src/vault-kinds.js — doorsOf hands it on as the door's
 *  `confirm`): the store cards' own words, one entry per key a family names and none it does not (scripts/
 *  test-vault-kinds-census.mjs reads this table's keys — acceptance r2: no hand-keyed per-kind list outside the registry). */
const CONFIRM_WORDS = {
  account: (row) => (row.field === 'oat'   // an account's long-lived token (the account stays)
    ? { title: t('Remove token'), message: t('Remove the long-lived token from “{name}”? Machines relying on it lose access at their next spawn (running sessions keep working).', { name: row.label }), confirm: t('Remove') }
    : { title: t('Remove account'), message: t('Remove "{name}" from VibeSpace? Sessions already running keep working.', { name: row.label }), confirm: t('Remove') }),
  mount: (row) => ({ title: t('Remove "{name}"?', { name: row.label }), message: t('The mount record and local mountpoint go away. Nothing is deleted remotely.'), confirm: t('Remove'), more: () => notUploadedLine(row.doors.delete.path) }),
  integration: (row) => ({ title: t('Clear my keys'), message: t('Clear the keys you entered for {label}? The row falls back to the cluster default when one exists.', { label: row.label }), confirm: t('Clear') }),
  passkey: (row) => { const [site, user] = String(row.label).split(' · '); const w = passkeyDeleteWords({ site, user: user || '' }, { w: t }); return { title: w.title, message: w.message, confirm: w.confirm }; },
  'app-logins': () => ({ title: t('Forget the logins this app keeps?'), message: t('VibeSpace keeps this app\'s logins for it in its own session; after you forget them the app asks again.'), confirm: t('Forget') }),
  secret: (row) => ({ title: t('Delete "{name}"?', { name: row.label }), message: t('The value leaves the vault. A conversation that uses it in a command loses it at its next run.'), confirm: t('Delete') }),   // lane vault-paste-request: a free entry
  'agent-secret': (row) => ({ title: t('Delete "{name}"?', { name: row.label }), message: t('The value leaves the vault. The conversation that stored it can no longer use it: a command or a job that names it fails at its next run (the conversation may store a new one).'), confirm: t('Delete') }),   // B-3fb5: an agent's own entry (mint / put)
  'web-login': (row) => ({ title: t('Delete the login "{name}"?', { name: row.label }), message: t('Its password leaves the vault and this account\'s own grant goes with it. Agents can no longer be signed in there with it.'), confirm: t('Delete') }),   // lane browser-login
  'proxy-login': (row) => ({ title: t('Delete the proxy login "{name}"?', { name: row.label }), message: t('Its password leaves the vault. A browser profile whose proxy uses it is refused at its next start until you choose a login again.'), confirm: t('Delete') }),   // B-8b87
  keyfile: (row) => ({ title: t('Delete the file "{name}"?', { name: row.label }), message: t('The file leaves the vault and its sealed copy is overwritten. A conversation that uses it in a command loses it at its next run.'), confirm: t('Delete') }),   // lane lg-vault-file
  totp: (row) => ({ title: t('Delete the two-step code "{name}"?', { name: row.label }), message: t('Its seed leaves the vault and every grant of its code stops. A site that asks for this code needs it set up again.'), confirm: t('Delete') }),
  provider: (row, app) => providerRemoveWords(row, namedLiveRows(app), (id) => (app._afterWords ? app._afterWords(id) : '')),   // lane lg-providers (B-d578): ONE wording with the roster's Remove… — the provider by its name, the conversations on it as the sidebar names them
};
function confirmWords(key, row, app = null) {
  const w = Object.prototype.hasOwnProperty.call(CONFIRM_WORDS, key) ? CONFIRM_WORDS[key] : null;
  return w ? w(row, app) : { title: t('Delete'), message: row.label, confirm: t('Delete') };
}

const STATE_WORD = { unlocked: () => t('Unlocked'), locked: () => t('Locked'), not_set_up: () => t('Not set up') };
const IDLE_HOURS = [0, 1, 4, 8, 24];

/** THE HEADER (lane vault-one-door): the old ⚙ System ▸ Vault… dialog, whole — the state line, the doors by state (修改第二密码…
 *  while locked too, as the dialog had it: the change rewraps under the old password), the idle lock. Redrawn from the facts
 *  at every door's answer and every `vault-state` broadcast (vault-unlock.js onVaultFacts). → { head, draw } */
function vaultHead(app = null) {
  const head = vwEl('div', 'vw-head');
  const draw = () => {
    const f = vaultFacts(), state = (f && f.state) || '';
    head.textContent = '';
    head.dataset.state = state;
    if (!state) return;
    const line = vwEl('div', 'vault-state-line');
    line.dataset.state = state;
    const word = vwEl('span', 'vw-state', (STATE_WORD[state] || STATE_WORD.locked)());
    word.dataset.state = state;
    line.append(stateIconEl(state), word);
    const since = state === 'unlocked' ? f.unlockedSince : state === 'locked' ? f.lockedSince : null;
    // v2: the short form (the mock's 「自 10/19 15:28 起」); the full instant is its help
    const whenEl = (text, at) => { const e = vwEl('span', 'vault-state-when', text); e.title = whenText(at); return e; };
    if (since) line.append(whenEl(t('since {when}', { when: when(since, { words: true }) }), since));
    if (f.setUpAt) line.append(whenEl(t('Set up {when}', { when: when(f.setUpAt, { words: true }) }), f.setUpAt));
    const acts = vwEl('div', 'vault-actions');
    const btn = (label, cls, fn) => { const b = vwEl('button', cls, label); b.type = 'button'; b.onclick = fn; acts.append(b); };
    if (state === 'not_set_up') btn(t('Set a second password…'), 'btn-create vault-do-setup', () => showSetup());
    if (state === 'locked') btn(t('Unlock…'), 'btn-create vault-do-unlock', () => showUnlock());
    // WHAT A LOCK DOES TO THE OPEN BROWSERS IS SAID BEFORE THE PRESS (主开发 r20214): under a password or single sign-on it signs every one of them out; one that came by the access code stays (out there nobody has the code at hand), and the question says so
    const signs = !!(app && app._authEnabled), stays = !signs && !!(app && app._asksCode);
    const lock = async () => {
      if (stays && !await showConfirmDialog({ title: t('Lock the vault'), message: t('Open browsers stay signed in. To sign out other browsers, use “Sign out other browsers” in “Other browsers…”.'), confirmText: t('Lock the vault') })) return;
      await lockNow({ openFrontends: app && typeof app._openFrontends === 'function' ? () => app._openFrontends() : null, signInOn: signs });   // row B-3dc8 P2 U3: the toast's one press opens the Paired frontends list (r9143: on a hub with a sign-in, after the person signs in again)
    };
    if (state === 'unlocked') btn(signs ? t('Lock and sign out') : stays ? t('Lock the vault') : t('Lock now'), 'btn-cancel vault-do-lock', lock);
    if (state !== 'not_set_up') btn(t('Change the second password…'), 'btn-cancel vault-do-change', () => showChange());
    head.append(line);
    if (state === 'not_set_up') { head.append(acts); return; }
    const idle = vwEl('label', 'vault-idle');
    const sel = vwEl('select', 'vault-idle-select');
    const cur = String(Number(f.idleLockHours) || 0);
    for (const k of IDLE_HOURS.map(String)) { const o = vwEl('option', null, k !== '0' ? t('{n} h', { n: Number(k) }) : t('Never')); o.value = k; o.selected = k === cur; sel.append(o); }
    sel.title = t('Lock the vault after this long with no keyboard or mouse on any VibeSpace page');
    sel.onchange = () => setIdleHours(sel.value);
    idle.append(vwEl('span', null, t('Lock after idle')), sel);
    acts.append(idle);   // v2: the idle lock on the doors' line (the mock's header: two lines)
    head.append(acts);
  };
  return { head, draw };
}

async function channelAccount(id) {
  const d = await fetchJson('/api/channels?scope=accounts');
  return { a: (d && Array.isArray(d.adapters) ? d.adapters.find((x) => x && x.id === id) : null) || null, kinds: (d && d.kinds) || [] };
}

/** 添加… — the doors that add a stored value, each its own (this window never re-implements one): { id, label: () => string,
 *  run: (app, ctx) => void }. THE KIND REGISTRY (src/vault-kinds.js, lane vault-totp-add — the owner 2026-10-26: 「这种不是应该有个
 *  统一的注册表之类的吗」) says which doors must exist and in what order: a door it does not name is refused, and
 *  scripts/test-vault-kinds-census.mjs fails a kind family whose declared door is not registered here (两步验证 had a rail
 *  category, a row and a route — and no door). */
const ADD_DOORS = [];
export function registerVaultAdd(door) {
  const order = door && typeof door.id === 'string' ? addOrderOf(door.id) : null;
  if (order == null || typeof door.run !== 'function' || ADD_DOORS.some((d) => d.id === door.id)) return false;
  ADD_DOORS.push({ ...door, order }); ADD_DOORS.sort((a, b) => a.order - b.order);
  return true;
}
registerVaultAdd({ id: 'account', label: () => t('Account…'), run: (app) => app._showAgentsDialog?.() });
registerVaultAdd({ id: 'integration', label: () => t('Integration key…'), run: (app) => app.openIntegration?.() });
registerVaultAdd({ id: 'channel', label: () => t('Channel account…'), run: (app) => app.openChannels?.() });
// lane vault-totp-add (design q-047 §3 — the L2 the owner found missing): a two-step code — an otpauth link or the seed, the
// hub's preview first. Registered HERE, beside its siblings: vault-totp-row.js is imported by this module (a registration
// from there would run before ADD_DOORS exists in the bundle)
registerVaultAdd({ id: 'totp', label: () => t('Two-step code…'), run: (app, c) => showTotpAddDialog({ refresh: c.refresh }) });
registerVaultAdd({ id: 'automation', label: () => t('Automation key…'), run: (app, c) => showMintDialog({ refresh: c.refresh, data: c.auto() }) });
// lane vault-paste-request (the owner 2026-10-23: 「我压根没法添加啊」): a plain secret the registry lists no row for — a password, an
// API key, an OAuth client secret — a FREE entry `secret:<id>` (name, kind, value, note), the same masked field as For you's paste box
registerVaultAdd({ id: 'web-login', label: () => t('Website login…'), run: (app, c) => showLoginAddDialog({ refresh: c.refresh }) });   // lane browser-login: the owner's own login (Hub types it on that site; VibeSpace never hands it to agents)
registerVaultAdd({ id: 'secret', label: () => t('Other key or password…'), run: (app, c) => showSecretAddDialog({ refresh: c.refresh }) });
// row B-0b6d (the owner, r7235): a USER NAME — a kind of its own, never masked: the same dialog with that kind chosen (its field shown)
registerVaultAdd({ id: 'user-name', label: () => t('User name…'), run: (app, c) => showSecretAddDialog({ refresh: c.refresh, kind: 'user-name' }) });
// lane lg-vault-file (B-0830, design q-058): a FILE — an SSH key, a certificate, a kubeconfig, a licence file (`keyfile:<id>`)
registerVaultAdd({ id: 'keyfile', label: () => t('File…'), run: (app, c) => showFileAddDialog({ refresh: c.refresh }) });

/** THE WINDOW (singleton). `focus` = a row (or an entry) to bring into view — a 「需要你」 item's door. */
export function openVaultWindow(app, { syncId, focus = null } = {}) {
  for (const [id, w] of app.wm.windows || []) {
    if (w && w.type === 'vault') { app.wm.revealWindow(id, { replay: !!syncId }); if (focus) w._vwFocus?.(focus); return w; }
  }
  const winInfo = app.wm.createWindow({ title: t('Vault'), type: 'vault', syncId, openSpec: { action: 'openVault' }, width: 980, height: 680 });
  const sig = winInfo._listenerCtl?.signal;
  // THE STATE: rows (masked) and the row elements (a value lives only in its row's <input> — nothing here holds one); the
  // reveal window is the page's (src/lib/vault-reveal.js). The view (search / sort / provenance / 只看可显示 / the purpose)
  // is never stored: every open starts at 全部 (design q-047 §3.2)
  const st = { data: null, q: '', sort: 'used', prov: new Set(), revealOnly: false, purpose: 'all', closed: false, wasOpen: false, auto: null, focus };
  const rowEls = new Map(), headEls = new Map(), railEls = new Map(), bandEls = new Map();

  const root = vwEl('div', 'vw');
  const hd = vaultHead(app);   // lane vault-one-door: the old ⚙ dialog, as this window's header
  // 「需要你」 (design q-047 §3.4)
  const band = vwEl('div', 'vw-band');
  band.hidden = true;
  const bandHead = vwEl('div', 'vw-band-head');
  const bandN = vwEl('span', 'vw-band-n');
  bandHead.append(glyph('bolt'), vwEl('span', 'vw-band-title', t('Needs you')), bandN);
  const bandRows = vwEl('div', 'vw-band-rows');
  band.append(bandHead, bandRows);
  // THE BODY: the rail (purposes + counts) and the pane (bar, note, list)
  const body = vwEl('div', 'vw-body');
  const rail = vwEl('div', 'vw-rail');
  rail.setAttribute('role', 'tablist'); rail.setAttribute('aria-label', t('What it is for'));
  const pane = vwEl('div', 'vw-pane');
  const bar = vwEl('div', 'vw-bar');
  const searchBox = vwEl('label', 'vw-search-box');
  const search = vwEl('input', 'vw-search');
  search.type = 'search'; search.placeholder = t('Search names, kinds, where they came from…'); search.setAttribute('aria-label', t('Search')); search.spellcheck = false;
  searchBox.append(glyph('search'), search);
  const filters = vwEl('div', 'vw-filters');
  const sortSel = vwEl('select', 'vw-sort vw-chip');
  sortSel.setAttribute('aria-label', t('Sort'));
  for (const [k, w] of SORT_CHOICES) { const o = vwEl('option', null, w()); o.value = k; o.selected = k === st.sort; sortSel.append(o); }
  const provChips = PROVENANCE_FILTERS.map((f) => { const b = vwEl('button', 'vw-chip vw-fchip', t(f.label)); b.type = 'button'; b.dataset.prov = f.id; b.setAttribute('aria-pressed', 'false'); return b; });
  const onlyShown = vwEl('button', 'vw-chip vw-only-shown', t('Only the ones I can show'));
  onlyShown.type = 'button'; onlyShown.setAttribute('aria-pressed', 'false');
  filters.append(vwEl('span', 'vw-flabel', t('Sort')), sortSel, vwEl('span', 'vw-flabel', t('Where from')), ...provChips, onlyShown);
  const filterB = btnEl(t('Filter…'), 'vw-filter-btn', { icon: 'filter' });   // a phone / a narrow window: the filters behind one door
  const addB = btnEl(t('Add…'), 'vw-add vw-primary', { icon: 'plus' });
  bar.append(searchBox, filters, filterB, addB);
  const note = vwEl('div', 'vw-note');
  const noteText = vwEl('span', 'vw-note-text');
  const timer = vwEl('span', 'vw-timer');
  timer.hidden = true;
  const showAllB = btnEl(t('Show all'), 'vw-show-all', { title: t('Show every value listed — the second password is asked once, then values stay visible for 5 minutes') });
  const hideAllB = btnEl(t('Hide all'), 'vw-hide-all');
  hideAllB.hidden = true;
  note.append(noteText, timer, hideAllB, showAllB);
  const totpNoteEl = vwEl('span', 'vw-note-text vw-totp-note'); totpNoteEl.hidden = true; note.insertBefore(totpNoteEl, timer);   // r3275 (4): the two-step grants list's ONE note
  const list = vwEl('div', 'vw-list');
  pane.append(bar, note, list);
  body.append(rail, pane);
  root.append(hd.head, band, body);
  winInfo.content.appendChild(root);

  // ── the reveal window: its countdown, its end ──
  const openRows = () => [...rowEls.values()].filter((x) => x.plain);
  function hideValue(x) {
    if (!x || !x.plain) return;
    x.plain.value = '';
    x.plain.remove();
    x.plain = null;
    x.mask.hidden = false; x.copy.hidden = true;
    x.show.lastChild.textContent = t('Show');
    x.show.title = showHelp(x.row);
    x.el.classList.remove('vw-open');
  }
  function hideAll() { for (const x of openRows()) hideValue(x); }
  function drawTimer() {
    const left = revealLeftMs();
    if (st.wasOpen && left <= 0) { st.wasOpen = false; const had = openRows().length; hideAll(); forgetReveal(); if (had) showToast(t('Values hidden again — the 5 minutes are over')); }   // wasOpen first: forgetReveal re-enters through onRevealChange
    st.wasOpen = left > 0;
    timer.hidden = !(left > 0);
    hideAllB.hidden = !openRows().length;
    if (left > 0) timer.textContent = t('Visible for {time}', { time: countdownText(left) });
  }
  const tick = setInterval(() => { if (!st.closed) drawTimer(); }, 1000);
  const offReveal = onRevealChange(() => { if (!st.closed) { if (!revealLeftMs()) hideAll(); drawTimer(); } });

  /** ONE value into ONE row (src/lib/vault-reveal.js asks 验证是你 first when this page has no window). → true when shown. */
  async function revealRow(x) {
    if (!x || st.closed) return false;
    const r = await revealValue(x.row.id);
    if (st.closed) return false;
    if (r && r.ok && typeof r.value === 'string') {
      if (!x.plain) {
        x.plain = vwEl('input', 'vw-plain');
        x.plain.type = 'text'; x.plain.readOnly = true; x.plain.spellcheck = false; x.plain.setAttribute('aria-label', labelWord(x.row));
        x.mask.after(x.plain);
      }
      x.plain.value = r.value;   // THE ONE SINK of a value: an input's value (never innerHTML, never kept elsewhere)
      x.mask.hidden = true; x.copy.hidden = false;
      x.show.lastChild.textContent = t('Hide');
      x.show.title = t('Hide this value');
      x.el.classList.add('vw-open');
      drawTimer();
      return true;
    }
    if (r && r.code === 'cancelled') return false;
    if (r && r.code === 'vault_locked') { lockedNow(); return false; }
    showToast(revealWords(r), { type: 'error' });
    return false;
  }

  async function copyValue(x) {
    const v = x.plain ? x.plain.value : x.codeText ? x.codeText.textContent.replace(/\s+/g, '') : '';
    if (!v) return;
    await copyText(v);
    showToast(t('Copied — cleared from the clipboard in 30 s if this tab stays open'));
    // our own timer: clear what we put there (when the page can read it back, only if it is still ours)
    setTimeout(async () => {
      try { if ((await navigator.clipboard.readText()) !== v) return; } catch { /* cannot read it back: clear anyway */ }
      try { await navigator.clipboard.writeText(''); } catch { /* the page is not focused — nothing more it can do */ }
    }, CLIPBOARD_CLEAR_MS);
  }

  /** row B-0b6d (the owner 2026-12-01: a user name is a kind of its own, never masked): a user name's row SHOWS it — a read-only
   *  text + Copy; it is not a secret, so no mask, no 5-minute window, no clipboard clearing. */
  function shownName(row) {
    const nm = vwEl('span', 'vw-shown', row.shown);   // its TEXT (never a field's value — the window's one value sink stays the revealed row's)
    nm.setAttribute('aria-label', labelWord(row));
    const cp = btnEl(t('Copy'), 'vw-copy vw-shown-copy', { icon: 'copy' });
    cp.onclick = async () => { await copyText(String(row.shown)); showToast(t('Copied')); };
    return [nm, cp];
  }
  /** row B-0b6d (主开发 r7504 (1)): THE TURN TOWARD A USER NAME is SAID before it lands — ONE dialog of its own that NAMES the entry
   *  and says what the turn does (shown on this page, never hidden from an agent's text, readable by an agent that may use it), with
   *  the second password and a Confirm that names the moment. It is asked at EVERY such turn, a window of this page open or not: a
   *  turn widens for good, so it never rides a window opened to look at values (its own press opens the hub's window it needs).
   *  → true once turned */
  function askTurnToName(row) {
    return new Promise((resolve) => {
      let done = false;
      const name = labelWord(row);
      // one subject: THIS entry's turn toward a user name
      const { dialog, body, close, raised, ready } = createModalShell({ id: 'vault-kind-turn', key: row.id, title: t('Make {name} a user name?', { name }), dialogClass: 'vault-dialog-box', minWidth: 'min(440px, 92vw)', escapeToClose: true, onClose: () => resolve(done), kind: 'form' });   // a FORM (its second password), as the verify dialog
      if (raised) { resolve(false); return; }
      body.appendChild(vwEl('p', 'vault-text vault-kind-turn-says', t('{name} becomes a user name: it is shown on this page, never hidden from an agent’s text, and an agent that may use it can read it. Enter the second password to turn it.', { name })));
      const pw = vwEl('input', 'vault-pw');
      pw.type = 'password'; pw.id = 'vault-kind-turn-pw'; pw.autocomplete = secretWord('current'); pw.spellcheck = false; pw.placeholder = t('Second password'); pw.setAttribute('aria-label', t('Second password'));
      const err = vwEl('div', 'vault-err'); err.setAttribute('role', 'alert');
      body.append(vaultSecretForm([pw]), err);
      const cancel = btnEl(t('Cancel'), 'btn-cancel'), go = btnEl(t('Make it a user name'), 'btn-create vault-kind-turn-go');
      cancel.onclick = () => close();
      const submit = async () => {
        if (go._vwBusy) return;   // the re-entry guard (no 'disabled' — the window draws no greyed control)
        err.textContent = '';
        if (!pw.value) { pw.focus(); return; }
        go._vwBusy = true;
        const w = await fetchJson('/api/vault/reveal-session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw.value }) });
        pw.value = '';
        if (!(w && w.ok && typeof w.page === 'string')) { go._vwBusy = false; err.textContent = revealWords(w || {}); if (w && w.code === 'vault_locked') { close(); lockedNow(); } else pw.focus(); return; }
        const r = await fetchJson('/api/vault/entry-kind', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Vault-Page': w.page }, body: JSON.stringify({ entry: row.entry, kind: 'user-name' }) });
        // 主开发 r7634 (2): the window this press opened at the hub serves THIS one request — it ends once the turn has landed or failed
        // (its own page secret; this page's own window, if one is open, is another and stays)
        fetchJson('/api/vault/reveal-end', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: w.page }) });
        go._vwBusy = false;
        if (r && r.ok) { done = true; close(); showToast(t('{name} is a user name now — shown, never masked', { name })); try { refresh(); } catch { } return; }
        if (r && r.code === 'vault_locked') { close(); lockedNow(); return; }
        err.textContent = t('It could not be changed: {why}', { why: (r && (r.error || r.code)) || t('server unreachable') });
      };
      go.onclick = submit;
      pw.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(); } });
      const f = vwEl('div', 'dialog-footer'); f.append(cancel, go); dialog.appendChild(f);
      ready.then((s) => { if (s) setTimeout(() => pw.focus(), 0); });   // once it opens (a keyed form may wait behind the open one's ask)
    });
  }
  /** row B-0b6d: THE TURN of a plain entry — «It is a user name» (its own dialog says the turn: askTurnToName) / «It is a secret»
   *  (masked again — a click): the entry's kind flips in place (its name, value, grants and references stay) — POST /api/vault/entry-kind. */
  function kindTurn(row) {
    const un = row.kind === 'user-name';
    const b = btnEl(un ? t('It is a secret') : t('It is a user name'), 'vw-kind-turn', { title: un ? t('Hide it again: masked wherever an agent’s text shows it') : t('A user name is shown, never hidden — it is not masked in what agents write') });
    b.onclick = async () => {
      if (b._vwBusy) return;   // the re-entry guard (no 'disabled' — the window draws no greyed control)
      b._vwBusy = true;
      try {
        if (!un) { await askTurnToName(row); return; }
        const r = await fetchJson('/api/vault/entry-kind', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entry: row.entry, kind: 'secret' }) });
        if (r && r.ok) { showToast(t('{name} is a secret now — masked again', { name: labelWord(row) })); try { refresh(); } catch { } return; }
        if (r && r.code === 'vault_locked') { lockedNow(); return; }
        showToast(t('It could not be changed: {why}', { why: (r && (r.error || r.code)) || t('server unreachable') }), { type: 'error' });
      } finally { b._vwBusy = false; }
    };
    return b;
  }
  async function doDelete(row) {
    const d = row.doors && row.doors.delete;
    if (!d) return;
    if (d.open === 'channel-remove') {
      const { a } = await channelAccount(d.id);
      if (!a) { showToast(t('That stored value is not there any more'), { type: 'error' }); return; }
      if (await removeAccount(app, a)) refresh();
      return;
    }
    const w = confirmWords(d.confirm, row, app);
    if (w.more) w.message = [w.message, await w.more()];   // a sentence read at the press (a storage: its files not uploaded)
    if (!(await showConfirmDialog({ title: w.title, message: w.message, confirmText: w.confirm, danger: true }))) return;
    const r = await fetchJson(d.path, { method: d.method, headers: { 'Content-Type': 'application/json' }, ...(d.method === 'POST' ? { body: '{}' } : {}) });
    if (r && r.code === 'providers_torn_named') {   // (r3106 (1)) the old key a damaged list still names: removed only by a CONFIRMED press
      if (!(await showConfirmDialog({ title: t('Remove this old key?'), message: t('The list of model providers was damaged. VibeSpace kept its damaged bytes aside, and they still name this key\'s provider — nothing was removed. A provider added again is a new provider to VibeSpace with a NEW key, so this old key is not taken back: if you added it again, or it is of no use any more, press Remove again and confirm to remove this old key.') + ' ' + t('The damaged list still names this key\'s provider. A provider added again has a new key, so this old key is no longer used by any provider in the list. Remove it?'), confirmText: t('Remove'), danger: true }))) return;
      const r2 = await fetchJson(d.path + (d.path.includes('?') ? '&' : '?') + 'kept=remove', { method: d.method, headers: { 'Content-Type': 'application/json' } });
      if (!r2 || r2.error || r2.ok === false) { showToast(t('Could not delete — {reason}', { reason: heldWordsOf(r2) || (r2 && (r2.error || r2.code)) || t('server unreachable') }), { type: 'error' }); return; }
      showToast(t('Deleted')); refresh(); return;
    }
    if (!r || r.error || r.ok === false) { showToast(t('Could not delete — {reason}', { reason: heldWordsOf(r) || (r && (r.error || r.code)) || t('server unreachable') }), { type: 'error' }); return; }   // (r3106 (4)) a held store's refusal in the page's words
    showToast(r.newer ? t('Deleted. The conversation has stored a new value under this name since; that one stays, without the permissions of the old one.') : t('Deleted'));   // B-574d
    refresh();
  }
  async function doRenew(row) {
    const r = row.doors && row.doors.rotate;
    if (!r) return false;
    if (r.open === 'integration') { app.openIntegration?.(r.id); return true; }
    if (r.open === 'channel-reauth') {
      const { a, kinds } = await channelAccount(r.id);
      if (a) showReauthAccountDialog(app, a, { kinds }); else showToast(t('That stored value is not there any more'), { type: 'error' });
      return true;
    }
    return false;
  }

  // ── the rows (keyed: a row element lives while its row's facts do; a search, a filter or a sort moves it) ──
  const autoOf = (row) => (row.store === 'automation' && st.auto ? ((st.auto.keys || []).find((k) => `apikey:${k.id}` === row.entry) || null) : null);
  // a row's signature leaves its last use out: a reveal moves the store key's last use, and an open value must survive the
  // next refresh — the 「最近使用」 cell is patched in place instead
  const loginOf = (row) => (isLogin(row) && st.logins ? ((st.logins.entries || []).find((e) => e.name === row.entry) || null) : null);   // lane browser-login: a web login's grant chips are part of its row's facts
  const sigOf = (row) => JSON.stringify([{ ...row, lastUsed: null, run: row.run ? { ...row.run, use: !!row.run.use } : row.run }, autoOf(row), row.store === 'automation' ? !!st.auto : 0, loginOf(row)]);   // lane vault-use-grants: a member moving patches the row's «Who may use it» box in place (an open value stays open)
  // lane vault-key-row-compact: an automation key's 最近使用 is its last USE by a conversation (the head's one — the old extra line went)
  const keyUsed = (row) => { const k = autoOf(row); return k ? (k.lastUsedAt ? whenShort(k.lastUsedAt) : t('Never used')) : null; };
  const usedText = (row) => keyUsed(row) ?? (row.lastUsed ? (row.lastUsed.by === 'human' ? t('{when} · you', { when: when(row.lastUsed.at, { words: true }) }) : t('{when} · VibeSpace', { when: when(row.lastUsed.at, { words: true }) })) : '');
  const usedHelp = (row) => { const k = autoOf(row); if (k) return k.lastUsedAt ? t('Last used {when}', { when: when(k.lastUsedAt, { words: true }) }) : ''; return row.lastUsed ? (row.lastUsed.by === 'human' ? t('last opened {when} by you', { when: when(row.lastUsed.at, { words: true }) }) : t('key last used {when} by VibeSpace', { when: when(row.lastUsed.at, { words: true }) })) : ''; };
  /** lane vault-run-door (design q-043 decision ⑤): «Usable by agent runs» — OFF by default; ON asks 验证是你 FIRST (in the
   *  press's own task), OFF never asks. The hub refuses a row with its own door by name whatever the page sends. */
  async function setRun(row, box) {
    if (box._vwBusy) return;   // SEAM (int330): re-entry guard, no 'disabled' — vault-window-v2 forbids a greyed control (test-vault-inventory)
    const on = box.checked;
    box._vwBusy = true;
    try {
      if (on && !revealLeftMs() && !(await askRevealPassword())) { box.checked = false; return; }
      const r = await fetchJson('/api/vault/runnable', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(on ? revealHeaders() : {}) }, body: JSON.stringify({ id: row.id, on }) });
      if (r && r.ok) { row.run = { ...(row.run || {}), open: !!r.open }; box.checked = !!r.open; showToast(r.open ? t('Agents may use it in a run now — each new command asks you first') : t('Agents can no longer use it in a run')); return; }
      const half = halfStands(r); if (half) row.run = { ...(row.run || {}), open: on };   // B-574d: the switch is off, and only the disk is late (its words: `error`, utils.js grantHalfWords)
      box.checked = half ? on : !on;
      if (r && r.code === 'reveal_needs_password') forgetReveal();
      showToast(revealWords(r || {}), { type: 'error' });
    } finally { box._vwBusy = false; }
  }

  /** lane vault-entry-description: does the row's kind carry its OWN name and description (the registry's `words` surface)? */
  const hasWords = (row) => { const f = familyOf(row.store, row.entry, row.kind == null ? null : String(row.kind)), w = f && f.surfaces && f.surfaces.words;   /* row B-0b6d: the box kind picks a user name's row */ return !!(w && !w.none); };
  /** Is an agent's proposal of this entry's words waiting in For you? (the same store the band reads) */
  const wordsPending = (entry) => { try { return ((inbox && inbox.todos && inbox.todos.open) || []).some((i) => i && i.action && i.action.entry === entry && i.status === 'open' && bandDoorsOf(i).includes('allow')); } catch { return false; } };   // the band's own doors name a words ask (src/vault-inventory.js bandDoorsOf)
  function rowFor(row) {
    const e = vwEl('div', 'vw-row');
    const purpose = purposeOf(row) || 'other', prov = provenanceOf(row) || 'me';
    e.dataset.id = row.id; e.dataset.store = row.store; e.dataset.purpose = purpose; e.dataset.prov = prov;
    const main = vwEl('div', 'vw-main');
    const label = vwEl('div', 'vw-label', labelWord(row));
    main.append(label);
    const meta = [];
    if (row.detail && row.store !== 'automation' && !(hasWords(row) && row.note && row.note.startsWith(row.detail))) meta.push(WORDED.has(row.store) ? t(row.detail) : row.detail);   // lane vault-entry-description r2: a free entry's detail IS its description — said once, on its own line   // an integration's field label is an English key (the registry's); an automation key's why is its 显示's help, never a line beside it (the owner's confusion note)
    if (!row.file) meta.push(kindWord(row.kind));   // lane lg-vault-file (主开发 r5043 (e)): a FILE's row says its kind ONCE — on its file line (fileExtras: SSH key · Certificate or PEM · File)
    if (!(row.store === 'secrets' && row.size === 'unknown') && !row.file) meta.push(t('length: {size}', { size: (SIZE_WORDS[row.size] || SIZE_WORDS.unknown)() }));   // a hub secret: names and dates only
    if (row.createdAt) meta.push(t('saved {when}', { when: when(row.createdAt, { words: true }) }));
    if (Array.isArray(row.hosts) && row.hosts.length) meta.push(t('for {hosts}', { hosts: row.hosts.join(', ') }));   // lane vault-use-grants: the hosts its request named
    // lane vault-agent-own: what an agent kept itself says its rule — its own conversation uses it with no switch, no card —
    // on its OWN line under the meta (the meta is one clipped line: words past its width were never read)
    const pv = row.provenance && row.provenance.by === 'agent' ? row.provenance : null;
    const ruleWords = row.run && row.run.own ? t('Its own conversation uses it directly · another one only as you share it («Who may use it…»)') : pv && pv.owner ? t('Its own conversation uses it directly · other conversations need a grant') : null;
    const ownRule = ruleWords ? vwEl('div', 'vw-own-rule', pv && pv.actor ? `${ruleWords} · ${t('kept by {name}', { name: pv.actor })}` : ruleWords) : null;
    if (ownRule) ownRule.title = t('What a conversation stored is used by the next copy a resume makes of it, and by that conversation itself if you open it again; each alone uses what it stores since. A copy that is copied in its turn hands it on.');   // row B-f2ad: the rule in one sentence, on the line that says it is its own
    // lane vault-key-row-compact: an automation key's head is ONE line — its kind is the chip and a minted value's length says
    // nothing, so the meta line goes; the name's title keeps when it was made
    if (row.store === 'automation') label.title = row.createdAt ? `${labelWord(row)} · ${t('saved {when}', { when: when(row.createdAt, { words: true }) })}` : labelWord(row);
    else main.append(vwEl('div', 'vw-meta', meta.join(' · ')));
    if (ownRule) main.append(ownRule);
    // lane vault-entry-description: its DESCRIPTION under the name (or that it has none), and a mark while an agent's proposal of
    // new words waits in For you; a description the owner wrote before the rule says it is the owner's alone until it is saved again
    const words = hasWords(row);
    let pend = null;
    if (words) {
      const desc = vwEl('div', `vw-desc${row.note ? '' : ' vw-desc-none'}`, row.note || t('No description yet — Edit… says what it is for'));
      if (row.note && !row.noteShared) { desc.classList.add('vw-desc-private'); desc.title = t('Only you read this description — save it with Edit… to let the agents that may use it read it'); }
      pend = vwEl('div', 'vw-desc-pending', t('An agent proposes new words for it — answer it in For you'));
      pend.hidden = !wordsPending(row.entry);
      main.append(desc, pend);
    }
    // THE CHIPS: kind · provenance · state (a fact the row holds — never a hint, never a greyed control)
    const chips = vwEl('div', 'vw-chips');
    chips.append(vwEl('span', 'vw-chip vw-chip-kind', kindWord(row.kind)));
    const pc = vwEl('span', `vw-chip vw-chip-prov vw-prov-${prov}`);
    pc.dataset.prov = prov; pc.title = PROV_HELP[prov] ? PROV_HELP[prov]() : '';
    pc.append(glyph(PROV_ICON[prov] || 'person', 11), vwEl('span', 'vw-chip-words', provWordOf(row)));   // lane vault-key-row-compact: the words in a span (a phone's key row shows the glyph; aria-label keeps them)
    pc.setAttribute('aria-label', provWordOf(row));
    chips.append(pc);
    for (const c of stateChipsOf(row, Date.now())) { const s = vwEl('span', 'vw-chip vw-chip-state'); s.dataset.state = c.id; s.append(glyph('warn', 11), document.createTextNode(stateWord(c))); chips.append(s); }
    const used = vwEl('div', 'vw-used', usedText(row));
    used.title = usedHelp(row);
    if (row.run && row.run.can) {   // lane vault-run-door: a storage secret / an app login — the owner opens it for runs, one by one
      const lab = vwEl('label', 'vw-run');
      const box = vwEl('input', 'vw-run-box');
      box.type = 'checkbox'; box.checked = !!row.run.open;
      lab.title = t('An agent may use it in vibespace-vault run without ever seeing it — each new command asks you first');
      lab.append(box, vwEl('span', null, t('Usable by agent runs')));
      box.onchange = () => setRun(row, box);
      main.append(lab);
    }
    // THE VALUE + THE DOORS (by kind — a door the row has not is not drawn; design q-047 §3.3)
    const val = vwEl('div', 'vw-value');
    const mask = vwEl('span', 'vw-mask', MASK);
    mask.setAttribute('aria-label', t('Hidden'));
    const show = btnEl(t('Show'), 'vw-show', { icon: 'eye', title: showHelp(row) });
    const copy = btnEl(t('Copy'), 'vw-copy', { icon: 'copy' });
    copy.hidden = true;
    const x = { row, el: e, mask, show, copy, used, plain: null, codeText: null, codeLeft: null, sig: sigOf(row), pend };
    let totpTx = null;   // design q-047 L1: lazily holds the ported totpExtras (its box / doors land once `doors` exists)
    if (isTotp(row)) {
      // design q-047 L1 (lane vault-totp): 看码 + its ring + 复制 + 用于… (its own door GET /api/vault/totp/:name) — never a mask for the code;
      // the SEED and its settings stay behind 验证是你 (显示), the owner's amendment to ① — so a revealable two-step row also draws mask + show
      totpTx = totpExtras(row, st.totp, { refresh, signal: sig, show });
      x.stopCode = totpTx.stop;
      val.append(...totpTx.value);
      if (row.revealable !== false) val.append(mask, show);
    } else if (row.file) { /* lane lg-vault-file: a FILE — its line and its Download (fileExtras below), never a mask, never 显示 */ } else if (row.kind === 'user-name' && typeof row.shown === 'string') val.append(...shownName(row));   /* row B-0b6d: a USER NAME is drawn in its row — never a mask, never 验证是你 */ else if (row.revealable === false) val.append(mask);   // int317: a machine's link token / a sealed file's key — never shown (the hub refuses it by name): no 显示 at all
    else val.append(mask, show, copy);
    const doors = vwEl('div', 'vw-doors');
    let wide = null;   // lane vault-key-row-compact: an automation key's head chips count, its limits line + grants fold sit UNDER the head (full width)
    if (row.store === 'automation' && st.auto) { const ex = automationExtras(row, st.auto, { refresh }); chips.append(...(ex.chips || [])); wide = ex.box; doors.append(...ex.doors); }
    if (row.run && row.run.use) { const ux = useExtras(row, { app, refresh }); main.append(ux.box); doors.append(...ux.doors); x.use = ux; x.useSig = useSigOf(row); }   // lane vault-use-grants: who may use it with no card
    if (Array.isArray(row.jobs) && row.jobs.length) main.append(jobExtras(row, { refresh }).box);   // lane vault-job-approval: its Background jobs' chips (each ✕ stops it)
    if (totpTx) { main.append(totpTx.box); doors.append(...totpTx.doors); }   // design q-047 L1: the code's grant chips + 用于…
    if (isLogin(row) && st.logins) { const lx = loginExtras(row, st.logins, { refresh, show, doors: LOGIN_DOORS }); main.append(lx.box); doors.append(...lx.doors); }   // lane browser-login: who may have it filled + 用于…
    if (row.file) { const fx = fileExtras(row); main.append(fx.box); chips.append(...fx.chips); doors.append(...fx.doors); }   // lane lg-vault-file: the file's line + the passphrase chip + Download
    if (words) { const b = btnEl(t('Edit…'), 'vw-words-edit', { title: t('Its name and description') }); b.onclick = () => showWordsEditDialog({ row, refresh }); doors.append(b); }   // lane vault-entry-description
    if (row.store === 'secrets' && /^secret:/.test(String(row.entry || ''))) doors.append(kindTurn(row));   // row B-0b6d: THE TURN — one press, both ways
    if (row.doors && row.doors.rotate) { const b = btnEl(t('Renew…'), 'vw-renew'); b.onclick = () => doRenew(row); doors.append(b); }
    if (row.doors && row.doors.delete) { const b = btnEl(t('Delete'), 'vw-del'); b.onclick = () => doDelete(row); doors.append(b); }
    show.onclick = () => (x.plain ? hideValue(x) : revealRow(x));
    copy.onclick = () => copyValue(x);
    const tech = vwEl('details', 'vw-tech');
    tech.append(vwEl('summary', null, t('Technical details')), vwEl('div', 'vw-tech-body', `${row.store} · ${row.entry} · ${row.field}`));
    const act = vwEl('div', 'vw-act');
    act.append(val, doors);
    e.append(main, chips, used, act, ...(wide ? [wide] : []), tech);
    return x;
  }
  /** The rows after a refresh: a row whose facts did not change KEEPS its element (an open value stays open); a changed one
   *  is drawn again; a gone one leaves. */
  function build() {
    const d = st.data;
    const rows = d && Array.isArray(d.rows) ? d.rows : [];
    const live = new Set(rows.map((r) => r.id));
    for (const [id, x] of rowEls) if (!live.has(id)) { x.stopCode?.(); hideValue(x); x.el.remove(); rowEls.delete(id); }
    for (const row of rows) {
      const old = rowEls.get(row.id);
      if (old && old.sig === sigOf(row)) { old.row = row; const u = usedText(row); if (old.used.textContent !== u) { old.used.textContent = u; old.used.title = usedHelp(row); } if (old.use && old.useSig !== useSigOf(row)) { old.use.redraw(row); old.useSig = useSigOf(row); } continue; }
      if (old) { old.stopCode?.(); hideValue(old); old.el.remove(); }
      rowEls.set(row.id, rowFor(row));
    }
  }
  function headFor(id) {
    if (headEls.has(id)) return headEls.get(id);
    const h = vwEl('div', 'vw-group');
    h.dataset.purpose = id;
    const n = vwEl('span', 'vw-group-n');
    h.append(vwEl('span', 'vw-group-name', purposeWord(id)), n);
    const help = (PURPOSES.find((p) => p.id === id) || {}).help;   // lane vault-agent-own: «Kept by agents» says its rule under its name
    if (help) h.append(vwEl('span', 'vw-group-help', t(help)));
    headEls.set(id, { el: h, n, mint: null });
    return headEls.get(id);
  }
  const wordsOf = (r) => [kindWord(r.kind), purposeWord(purposeOf(r)), provWordOf(r), labelWord(r)];
  /** THE VIEW → the rail, the group heads and the rows in place (nodes MOVED, never rebuilt). */
  function place() {
    const d = st.data;
    const locked = !d || d.state === 'locked';
    drawRail(locked ? null : d, { locked: !!d && d.state === 'locked' });
    if (locked) return;
    const v = viewOf(d.rows || [], { q: st.q, prov: [...st.prov], revealOnly: st.revealOnly, purpose: st.purpose, sort: st.sort, wordsOf, reading: (d.stores || []).filter((s) => s && s.reading).map((s) => s.store), failed: (d.stores || []).filter((s) => s && s.error).map((s) => ({ store: s.store, code: s.error })) });   // r11719 M1, r11907 E1
    const want = [];
    const filtered = !!(st.q || st.prov.size || st.revealOnly);
    const errorSaid = new Set();   // r11910 W2: the stores whose error a group's line said on this view
    for (const g of v.groups) {
      const heldAuto = g.id === 'automation' && !!(st.auto && st.auto.held);   // r3074 (2): the keys could not be read — said, never «nothing stored»
      if (!g.rows.length && !heldAuto && (st.purpose === 'all' || filtered)) continue;
      const h = headFor(g.id);
      h.n.textContent = g.error ? '!' : g.reading ? '…' : String(g.rows.length);   // r11719 M1: a group whose store is being read counts no number; r11907 E1: one in error draws its error
      // design q-046: 铸造… on the «Automation keys» head — the vault unlocked only (a key's value is sealed at once)
      if (g.id === 'automation' && d.state === 'unlocked' && !h.mint) { h.mint = btnEl(t('Mint…'), 'vw-ak-mint'); h.mint.onclick = () => showMintDialog({ refresh, data: st.auto }); h.el.append(h.mint); }
      if (h.mint) h.mint.hidden = d.state !== 'unlocked';
      // the owner 2026-11-17: the WIDER web-login grants have their own doors HERE, on the «Web logins» head — «任何网站…» and «某个网站的任何
      // 账号…», each its own dialog — with one line of what they hold (never reachable by a slip from one login's dialog)
      if (g.id === 'web-logins' && st.logins && !h.wide) { h.wide = wideHeaderDoors(() => st.logins, { refresh }); h.el.append(h.wide.el); }
      if (h.wide) { h.wide.el.hidden = !st.logins || d.state !== 'unlocked'; if (st.logins) h.wide.update(); }
      want.push(h.el);
      // the automation store's next touch (r3001 / the round w2y5w89y4 (1)(2)): the hold is said WHENEVER its mark is set (the rows come from
      // one fetch, the mark from a later one), in the ONE table's words (r3310: familyHeldWords) — never a data/ path; my door adds only what
      // that table cannot know: the key grants are read once at the start (a restart is load-bearing), or the bytes are torn
      if (heldAuto) {
        const f = String(st.auto.held.file || ''), why = String(st.auto.held.why || '');
        const more = /grants\.json$/.test(f) ? t('The key grants are read once, when VibeSpace starts: mend that list by hand, then restart VibeSpace — the restart is what reads them again.') : /did not parse/.test(why) ? t('The saved list is damaged; it needs mending by hand, then a restart.') : '';
        want.push(emptyEl([familyHeldWords('automation_unread'), more].filter(Boolean).join(' '), `held-${g.id}`));
      }
      // r11907 E1 + r11910 W2: a store in error is drawn as its error, never «nothing stored» — in a purpose view (no filter) the picked
      // group's line says it, empty or not (a purpose two stores feed draws one's rows and the other's error); elsewhere the top line
      if (g.error && st.purpose !== 'all' && !filtered) { want.push(emptyEl(storeErrorWords(g.error.store, g.error.code), `error-${g.id}`)); errorSaid.add(g.error.store); if (!g.rows.length) continue; }
      if (!g.rows.length) { if (!heldAuto && !g.reading) want.push(emptyEl(t('Nothing stored here'), `empty-${g.id}`)); continue; }   // r11719 M1: never «nothing stored» while it is read
      for (const r of g.rows) { const x = rowEls.get(r.id); if (x) want.push(x.el); }
    }
    // r3223 (3): a part of a store a HOLD kept out of this listing (an account's own sealed file that could not be read) — said, never a
    // silently shorter list
    { const heldParts = (d.stores || []).flatMap((s) => (Array.isArray(s.held) ? s.held : [])).map((h) => h.label).filter(Boolean);
      if (heldParts.length) want.unshift(emptyEl(t("Some stored values cannot be listed right now: {what}. Nothing is lost — their file could not be read, and VibeSpace reads it again by itself.", { what: [...new Set(heldParts)].join(', ') }), 'held-parts')); }
    // 主开发 r11547 V8 (family six): a store whose FIRST read still runs (the app logins, read one store a turn) is said at the top —
    // never an empty list as if read
    const readingNames = (d.stores || []).filter((s) => s && s.reading).map((s) => s.label).filter(Boolean);
    if (readingNames.length) want.unshift(emptyEl(t('Reading {what}… they appear here in a moment.', { what: readingNames.map((x) => t(x)).join(', ') }), 'reading-stores'));   // r11910 W4: the stores' names in the person's language
    // r11907 E1: where empty groups are not drawn (the «all» view, a filter) a store in error is said at the top, each by its words
    const failedStores = (d.stores || []).filter((s) => s && s.error);
    // r11910 W2: WHEREVER A COUNT IS DRAWN AS THE ERROR MARK, THE SENTENCE THAT SAYS WHY IS ON THAT VIEW, ONCE — the rail marks a store in
    // error in every view: what the picked group's line did not say stands at the top
    const notSaid = failedStores.filter((s) => !errorSaid.has(s.store));
    if (notSaid.length) want.unshift(emptyEl(notSaid.map((s) => storeErrorWords(s.store, s.error)).join(' '), 'error-stores'));
    const unread = [...readingNames, ...failedStores.map((s) => s.label).filter(Boolean)];   // r11907: stores no filter has searched
    // U1c (主开发 r4774 B): the sealed files the record does not name — ONE line with its door on the line, at the top
    if (d.kept && d.kept.count > 0) want.unshift(keptEl(d.kept));
    // r11907: a filter over stores still read or in error never answers as if they were empty — it names what it could not search
    if (!v.rows.length && filtered) want.push(st.q ? noMatchEl(v, unread) : emptyEl(unread.length ? t('No stored value matches these filters among the values read so far — not searched: {what}', { what: unread.map((x) => t(x)).join(', ') }) : t('No stored value matches these filters'), 'empty-match'));
    else if (!v.rows.length && st.purpose === 'all' && !readingNames.length && !failedStores.length) want.push(emptyEl(t('Nothing stored here'), 'empty-all'));
    reconcile(list, want);
    railCounts(v.counts, v.errors);
    if (st.focus) { const f = st.focus; st.focus = null; focusRow(f); }
  }
  // lane vault-use-grants: «no match» NAMES what was searched — the fields, and the purpose when one is picked (a value
  // under another purpose is one press away: 「Search all」) — the owner's search word answered nothing while the rail stood elsewhere
  let noMatch = null;
  function noMatchEl(v, unread = []) {
    if (!noMatch) { noMatch = { el: vwEl('div', 'vw-empty vw-nomatch'), txt: vwEl('span', 'vw-nomatch-text'), all: btnEl(t('Search all'), 'vw-nomatch-all') }; noMatch.el.dataset.key = 'empty-match'; noMatch.all.onclick = () => { st.purpose = 'all'; place(); }; noMatch.el.append(noMatch.txt, noMatch.all); }
    const fields = SEARCHED_FIELDS.map((f) => t(f)).join(', ');
    const elsewhere = st.purpose !== 'all' ? (v.counts && v.counts.all) || 0 : 0;
    const text = unread.length ? (st.purpose === 'all' ? t('No stored value matches “{q}” among the values read so far — not searched: {what}', { q: st.q, what: unread.map((x) => t(x)).join(', ') })   // r11907: never as if those stores were empty
        : t('No stored value matches “{q}” in «{purpose}» among the values read so far — not searched: {what}', { q: st.q, purpose: purposeWord(st.purpose), what: unread.map((x) => t(x)).join(', ') }))   // r11910 W3: the purpose searched stays named
      : st.purpose === 'all' ? t('No stored value matches “{q}” — searched: {fields}', { q: st.q, fields })
      : t('No stored value matches “{q}” in «{purpose}» — searched: {fields}', { q: st.q, purpose: purposeWord(st.purpose), fields }) + (elsewhere ? ' · ' + t('{n} match under other purposes', { n: elsewhere }) : '');
    if (noMatch.txt.textContent !== text) noMatch.txt.textContent = text;
    noMatch.all.hidden = st.purpose === 'all';
    return noMatch.el;
  }
  const empties = new Map();
  // U1c: the kept files' line — ONE element for the window's life (keyed reconciliation: never rebuilt under a press)
  let keptBox = null;
  function keptEl(kept) {
    if (!keptBox) {
      keptBox = vwEl('div', 'vw-empty vw-kept'); keptBox.dataset.key = 'kept-files';
      const b = vwEl('button', 'vw-btn vw-kept-remove'); b.type = 'button';
      b.onclick = () => removeKeptFiles(keptBox._kept, { refresh: () => refresh() });   // a second press while one runs is ignored there (nothing greyed: test-vault-inventory)
      keptBox.append(vwEl('span', 'vw-kept-text'), b);
    }
    keptBox._kept = kept;
    const [txt, b] = keptBox.children, words = keptLineWords(kept.count), door = kept.count === 1 ? t('Remove it…') : t('Remove them…');
    if (txt.textContent !== words) txt.textContent = words;
    if (b.textContent !== door) b.textContent = door;
    return keptBox;
  }
  function emptyEl(text, key) { let e = empties.get(key); if (!e) { e = vwEl('div', 'vw-empty'); e.dataset.key = key; empties.set(key, e); } if (e.textContent !== text) e.textContent = text; return e; }
  /** Keyed reconciliation: `want` in order, by MOVING nodes (an element already in place is never touched; nothing is rebuilt). */
  function reconcile(box, want) {
    const keep = new Set(want);
    for (const c of [...box.children]) if (!keep.has(c)) c.remove();
    want.forEach((node, i) => { if (box.children[i] !== node) box.insertBefore(node, box.children[i] || null); });
  }
  // ── the rail ──
  function railItem(id, label) {
    let it = railEls.get(id);
    if (it) return it;
    const b = vwEl('button', 'vw-rail-item');
    b.type = 'button'; b.dataset.purpose = id; b.setAttribute('role', 'tab');
    const n = vwEl('span', 'vw-rail-n');
    b.append(vwEl('span', 'vw-rail-name', label), n);
    const help = (PURPOSES.find((p) => p.id === id) || {}).help;
    if (help) b.title = t(help);   // lane vault-agent-own: the rail item's help — the same sentence
    b.onclick = () => { if (b.classList.contains('vw-rail-off')) return; st.purpose = id; place(); list.scrollTop = 0; };   // before the first answer too: the pick waits for the rows
    it = { el: b, n };
    railEls.set(id, it);
    return it;
  }
  /** `locked` = the hub said locked: a table of what is kept, its counts «—», nothing to pick; no rows yet (the first answer
   *  still on its way) = the purposes with no count, a pick already kept. */
  function drawRail(d, { locked = false } = {}) {
    const ids = ['all', ...PURPOSES.filter((p) => !p.onlyWhenAny || (d && (d.rows || []).some((r) => purposeOf(r) === p.id))).map((p) => p.id)];
    const want = ids.map((id) => railItem(id, id === 'all' ? t('All') : purposeWord(id)).el);
    reconcile(rail, want);
    for (const [id, it] of railEls) {
      const on = id === st.purpose;
      it.el.classList.toggle('on', on); it.el.setAttribute('aria-selected', on ? 'true' : 'false');
      it.el.classList.toggle('vw-rail-off', locked);
      it.el.tabIndex = locked ? -1 : 0;
      if (locked) it.n.textContent = '—'; else if (!d) it.n.textContent = '';
    }
  }
  function railCounts(counts, errors = {}) { for (const [id, it] of railEls) it.n.textContent = errors && errors[id] ? '!' : counts[id] === null ? '…' : String(counts[id] || 0); }   // r11719 M1: a count of a store being read is no number; r11907 E1: a store in error draws its error
  // r11907 E1: A STORE IN ERROR IS DRAWN AS ITS ERROR — one sentence, the store named, its cause in plain words by its code (the code beside)
  function storeErrorWords(store, code) {   // a declaration (hoisted): place() may draw before this line has run
    const CAUSE_WORDS = { EACCES: () => t('VibeSpace has no permission to read it'), EPERM: () => t('VibeSpace has no permission to read it'), EIO: () => t('the disk answered with an error'), EMFILE: () => t('too many files were open at once'), ENFILE: () => t('too many files were open at once'), ENOTDIR: () => t('a file stands where its folder should be'), ESTALE: () => t('its network folder went away'), 'key-malformed': () => t('its key could not be opened') };
    const s = (st.data && (st.data.stores || []).find((x) => x && x.store === store)) || {}, c = String(code || 'error');
    const why = (Object.prototype.hasOwnProperty.call(CAUSE_WORDS, c) ? CAUSE_WORDS[c]() : t('it could not be read')) + ` (${c})`;
    return t('{what} could not be read — {why}. VibeSpace changed nothing; it is read again by itself.', { what: t(s.label || store), why });   // r11910 W1: what the hub did, never «nothing is lost» (it cannot know)
  }
  /** Bring a row (an id, or an entry's rows) into view, flashed — a 「需要你」 item's 打开 / For you's door. */
  function focusRow(ref) {
    const s = String(ref || '');
    const x = rowEls.get(s) || [...rowEls.values()].find((y) => y.row.entry === s || `${y.row.store}:${y.row.entry}` === s);
    if (!x) { if (s.startsWith('apikey:')) { st.purpose = 'automation'; place(); } return false; }
    if (!x.el.isConnected) { st.q = ''; search.value = ''; st.prov.clear(); st.revealOnly = false; st.purpose = 'all'; syncFilters(); place(); }
    x.el.scrollIntoView({ block: 'center' });
    x.el.classList.remove('vw-flash'); void x.el.offsetWidth; x.el.classList.add('vw-flash');
    return true;
  }
  winInfo._vwFocus = (ref) => { if (st.data && st.data.rows) focusRow(ref); else st.focus = ref; };

  // ── 「需要你」 — For you's own open items of origin 'vault' (the same store; answered here = answered there) ──
  const inbox = (() => { try { return inboxModel(app); } catch { return null; } })();
  function bandDoor(item, { door, words = null, hint = null, alone = false }) {   // (row B-5418: `words`, `alone`: one of a team asks, src/vault-inventory.js bandOf)
    // B-ef1b: a declared button (src/foryou-actions.js buttonsOf) — its own words, run by THE tray's answer (runAction's declared-buttons door)
    if (door.startsWith('btn:')) {
      const answer = door.slice(4), bt = (buttonsOf((item.action && item.action.type) || '') || []).find((x) => x.answer === answer);
      const b = btnEl(bt ? t(bt.label) : answer, `vw-band-btn${(buttonsOf((item.action && item.action.type) || '') || [])[0] === bt ? ' vw-primary' : ''}`);
      if (bt && bt.title) b.title = t(bt.title);
      b.dataset.door = door;
      b.onclick = async () => { const k = controlKey(b); if (inbox.isWorking(item.id, k)) return; await inbox.trackWorking(item.id, k, inbox.runAction(item, answer)); };   // r10911: it says it works until its answer
      return b;
    }
    const upd = !!(item && item.action && item.action.update);   // B-ab6c (主开发 r5287 must 3): an UPDATE ask says the card's own words — one ask, one set of words
    const label = words ? t(words.key, words.params) : door === 'paste' && item && item.action && item.action.kind === 'file' ? t('Choose a file…')   // lane lg-vault-file (B-0830 U2): a FILE ask's door
      : { allow: t('Allow'), once: t('Allow once'), always: t('Always for this conversation'), deny: upd ? t('It still works') : t('Deny'), unlock: t('Unlock…'), renew: t('Renew…'), ack: t('Got it'), open: t('Open the row'), paste: upd ? t('Change password') : t('Paste and save…') }[door];
    const b = btnEl(label, `vw-band-${door}${alone ? '-alone' : ''}${door === 'once' || door === 'allow' || door === 'unlock' || door === 'paste' ? ' vw-primary' : ''}${door === 'deny' ? ' vw-del' : ''}`);
    b.dataset.door = door; if (hint) b.title = t(hint.key, hint.params);
    const press = async () => {
      if (door === 'paste') { showSecretPasteDialog(inbox, item, { words: inbox.wordsOf(item), detail: inbox.detailOf(item) }); return; }   // lane vault-paste-request: THE paste box (the store resolves the item — the band follows)
      if (door === 'once' || door === 'always' || door === 'deny' || door === 'allow') { await inbox.runAction(item, door, alone ? { alone: true } : {}); return; }   // allow: lane vault-entry-description (an agent's proposal of an entry's words)   // THE tray's own answer (src/lib/user-todos-actions.js)
      if (door === 'unlock') { showUnlock(); return; }
      if (door === 'ack') { await inbox.setStatus(item.id, 'done', { shown: item.rowShown || null }); return; }   // r10866: the copy THIS row drew (its closure's)
      const entry = item.action && item.action.entry;
      if (door === 'renew') { const x = [...rowEls.values()].find((y) => y.row.entry === entry); if (!(x && (await doRenew(x.row)))) focusRow(entry); return; }
      if (entry) focusRow(entry); else inbox.jump(item.sessionKey, item);
    };
    b.onclick = async () => { const k = controlKey(b); if (inbox.isWorking(item.id, k)) return; await inbox.trackWorking(item.id, k, press()); };   // r10911: a press in flight says it works; a second press of it does nothing
    return b;
  }
  function drawBand() {
    if (!inbox) { band.hidden = true; return; }
    const { items, total } = bandItemsOf((inbox.todos && inbox.todos.open) || []);
    band.hidden = !items.length;
    bandN.textContent = String(total);
    const want = [];
    for (const it of items) {
      const sigB = JSON.stringify([it.id, it.text, it.i18n, it.action, it.urgency, it.rowShown || null, it.team || null]);   // r10866: the row is rebuilt from the copy it presses with — whatever moved in it
      let r = bandEls.get(it.id);
      if (!r || r.sig !== sigB) {
        const el = vwEl('div', 'vw-band-row');
        el.dataset.id = it.id;
        if (it.action && it.action.type) el.dataset.type = it.action.type;
        // lane vault-key-row-compact (the card grammar): the HEAD speaks (a use failure: who · the key · the verb · refused), a
        // use failure's CAUSE is the second line (its first detail line, with the door), the rest under ONE fold — nothing raw
        const words = vwEl('div', 'vw-band-words');
        const head = inbox.wordsOf(it);
        const txt = vwEl('span', 'vw-band-txt', head);
        txt.title = head;
        words.append(txt);
        const lines = inbox.detailLinesOf ? inbox.detailLinesOf(it) : String(inbox.detailOf(it) || '').split('\n').filter(Boolean);
        const failed = !!(it.action && it.action.type === 'vault-use-failed');
        if (failed && lines[0]) words.append(vwEl('div', 'vw-band-cause', lines[0]));
        const rest = failed ? lines.slice(1) : lines;
        if (rest.length) { const more = vwEl('details', 'vw-band-more'); more.append(vwEl('summary', null, t('Details')), vwEl('div', 'vw-band-more-body', rest.join('\n'))); words.append(more); }
        if (savingWords(it, t)) { const s = vwEl('div', 'vw-band-cause', savingWords(it, t)); s.setAttribute('role', 'status'); words.append(s); }   // B-574d
        const doors = vwEl('span', 'vw-band-doors'), its = bandOf(it); if (its.line) words.append(vwEl('div', 'vw-band-cause', t(its.line.key, its.line.params)));
        for (const d of its.doors) doors.append(bandDoor(it, d));
        el.append(words, doors);
        r = { el, sig: sigB };
        bandEls.set(it.id, r);
      }
      movedLine(r.el.querySelector(':scope > .vw-band-words'), inbox.movedOf && inbox.movedOf(it.id) ? inbox.movedWords() : '', 'vw-band-moved');   // r10866: its one line
      want.push(r.el);
    }
    for (const id of [...bandEls.keys()]) if (!items.some((i) => i.id === id)) bandEls.delete(id);
    reconcile(bandRows, want);
    for (const x of rowEls.values()) if (x.pend) x.pend.hidden = !wordsPending(x.row.entry);   // lane vault-entry-description: the rows' «an agent proposes» marks follow the tray
  }
  inbox?.on('todos', () => { if (!st.closed) drawBand(); }, { signal: sig });

  // ── the bar ──
  function syncFilters() {
    for (const b of provChips) { const on = st.prov.has(b.dataset.prov); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    onlyShown.classList.toggle('on', st.revealOnly); onlyShown.setAttribute('aria-pressed', st.revealOnly ? 'true' : 'false');
    for (const o of sortSel.options) o.selected = o.value === st.sort;
    filterB.classList.toggle('on', !!(st.prov.size || st.revealOnly));
  }
  const toggleProv = (id) => { if (st.prov.has(id)) st.prov.delete(id); else st.prov.add(id); syncFilters(); place(); };
  for (const b of provChips) b.onclick = () => toggleProv(b.dataset.prov);
  onlyShown.onclick = () => { st.revealOnly = !st.revealOnly; syncFilters(); place(); };
  /** 筛选… (a phone): the same filters in a modal — each press applies at once (the list behind it follows). */
  filterB.onclick = () => {
    // one subject: the vault list’s one filter
    const { dialog, body: mb, close, raised } = createModalShell({ id: 'vault-filter-dialog', title: t('Filter'), dialogClass: 'vault-dialog-box vw-filter-dialog', minWidth: 'min(340px, 92vw)', escapeToClose: true, kind: 'form' });
    if (raised) return null;   // raised: the same subject's form, as it was
    const mk = (label, on, fn, cls) => { const b = vwEl('button', `vw-chip ${cls}${on ? ' on' : ''}`, label); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.onclick = () => { fn(); const now = b.classList.toggle('on'); b.setAttribute('aria-pressed', now ? 'true' : 'false'); }; return b; };
    const sortRow = vwEl('div', 'vw-fsec');
    const sel2 = vwEl('select', 'vw-sort vw-chip');
    for (const [k, w] of SORT_CHOICES) { const o = vwEl('option', null, w()); o.value = k; o.selected = k === st.sort; sel2.append(o); }
    sel2.onchange = () => { st.sort = sel2.value; syncFilters(); place(); };
    sortRow.append(vwEl('div', 'vw-flabel', t('Sort')), sel2);
    const provRow = vwEl('div', 'vw-fsec vw-fchips');
    provRow.append(vwEl('div', 'vw-flabel', t('Where from')), ...PROVENANCE_FILTERS.map((f) => { const b = mk(t(f.label), st.prov.has(f.id), () => toggleProv(f.id), 'vw-fchip'); b.dataset.prov = f.id; return b; }));
    const onlyRow = vwEl('div', 'vw-fsec');
    onlyRow.append(mk(t('Only the ones I can show'), st.revealOnly, () => { st.revealOnly = !st.revealOnly; syncFilters(); place(); }, 'vw-only-shown'));
    mb.append(sortRow, provRow, onlyRow);
    const footer = vwEl('div', 'dialog-footer');
    const done = vwEl('button', 'btn-create vw-filter-done', t('Close'));
    done.type = 'button'; done.onclick = () => close();
    footer.append(done);
    dialog.append(footer);
  };
  addB.onclick = (ev) => {
    const r = addB.getBoundingClientRect();
    const ctx = { refresh, auto: () => st.auto };
    showContextMenu(r.left, r.bottom + 4, ADD_DOORS.map((d) => ({ label: d.label(), action: () => d.run(app, ctx) })));
    ev.stopPropagation();
  };

  function drawHead() {
    const d = st.data, state = d ? d.state : null;
    const locked = state === 'locked';
    root.classList.toggle('vw-nobar', !d || state !== 'unlocked');   // lane vault-one-door: no greyed controls — the bar shows once there is something to search (and 添加… once the vault can take a value)
    root.classList.toggle('vw-locked', locked);
    noteText.textContent = '';
    showAllB.hidden = state !== 'unlocked';
    { const tn = state === 'unlocked' && st.totp ? totpNote(st.totp) : null; totpNoteEl.textContent = tn || ''; totpNoteEl.hidden = !tn; }   // r3275 (4): once, in the window's head (no two-step entry ⇒ no grant to lose: nothing to say)
    if (state === 'not_set_up') noteText.textContent = t('Set a second password first — stored values are shown only behind it');
    // r11907 M1b: WHILE ANY STORE IS BEING READ (or in error) THE HEAD'S SENTENCE CARRIES NO NUMBER — its count would leave that store out
    else if (d && !locked && (d.stores || []).some((s) => s && (s.reading || s.error))) noteText.textContent = t('Stored values, sealed in the vault — their number follows once every store is read. Showing one asks for the second password again; they stay visible for 5 minutes. Every reveal is recorded.');
    else if (d && !locked) noteText.textContent = t('{n} stored values, sealed in the vault. Showing one asks for the second password again; they stay visible for 5 minutes. Every reveal is recorded.', { n: (d.rows || []).length });
    if (locked) {
      // design q-047 §3.5: the list says it is locked + 解锁… — no 添加… (locked = read-only), nothing greyed
      const box = vwEl('div', 'vw-locked-box');
      const icon = vwEl('div', 'vw-locked-icon');
      icon.append(glyph('lock', 28));
      const txt = vwEl('div', 'vw-locked-text');
      txt.append(vwEl('div', null, t('The vault is locked — Unlock… shows what it holds (For you names what is waiting on it).')), vwEl('div', null, t('While it is locked every use answers «locked» — nothing fails in another way.')));
      if (d && d.unreadable) txt.append(vwEl('div', 'vw-locked-unread', t('The vault record could not be read just now — nothing is lost; VibeSpace reads it again every few minutes, and Unlock… opens it once it reads.')));   // r3230's reader table (r3002 (b)): the record held, said in the locked box
      const u = btnEl(t('Unlock…'), 'vw-unlock vw-primary');
      u.onclick = () => showUnlock();
      box.append(icon, txt, u);
      reconcile(list, [box]);
    }
  }
  function lockedNow() { forgetReveal(); hideAll(); drawTimer(); refresh(); }
  // EVERY read of the list is counted in flight (`contentsBusy`) — the window's FIRST read too (r2966: a notify that landed while the
  // first read was out was dropped, so a job's chip kept no start count until another change); its end hands a notify it met to ONE read
  async function refresh() {
    contentsBusy++;
    try { await readList(); } finally { contentsBusy--; contentsSettled(); }
  }
  async function readList() {
    // lane vault-slow-load (inc-mvk5jyv3 «保险库操作好像加载时间有点长»): until the first answer the list SAYS it is reading — a busy
    // hub left it blank, the rail without counts — and the keys' grants are asked WITH the list, not after it (one round trip,
    // not two; q-046's order below is kept: no row is published before them)
    if (!st.data) reconcile(list, [vaultWaitLine(t('Reading the vault…'))]);
    const autoEarly = vaultFacts()?.state === 'unlocked' ? loadAutomation() : null;
    const r = readAnswer(await fetchJson('/api/vault/contents/read', { method: 'POST', headers: revealHeaders() }));
    if (st.closed) return;
    if (!r || r.ok === false) { st.data = null; drawHead(); reconcile(list, []); noteText.textContent = revealWords(r || {}); drawRail(null, { locked: !!r && r.code === 'vault_locked' }); return; }
    // design q-046: the keys' grants + the picker's subjects (never a value) — read BEFORE the new rows are published: a pick in
    // the rail between the two drew the purpose with no row and a 铸造… with no choices (test-automation-keys-chrome ⑨b, 2/3)
    const auto = r.state === 'unlocked' ? await (autoEarly || loadAutomation()) : null;
    if (st.closed) return;
    st.data = { state: r.state, stores: r.stores || [], rows: r.rows || [], ...(r.unreadable ? { unreadable: true } : {}), ...(r.kept && r.kept.count > 0 ? { kept: r.kept } : {}) };   // U1c: the sealed files the record does not name   // r3230's reader table (r3002 (b)): the record held
    st.auto = auto;
    st.totp = r.state === 'unlocked' && st.data.rows.some(isTotp) ? await loadTotp() : null;   // design q-047 L1: the codes' grants + the picker's subjects (never a value)
    st.logins = r.state === 'unlocked' && st.data.rows.some(isLogin) ? await loadLogins() : null;   // lane browser-login: the logins' grants + the picker's subjects (never a password)
    if (r.reveal && r.reveal.open) noteRevealLeft(r.reveal.leftMs); else forgetReveal();
    drawTimer();
    if (r.state === 'locked') { hideAll(); for (const [id, x] of rowEls) { x.stopCode?.(); x.el.remove(); rowEls.delete(id); } }
    build(); drawHead(); place();
  }

  search.addEventListener('input', () => { st.q = search.value; place(); }, { signal: sig });
  sortSel.onchange = () => { st.sort = sortSel.value; place(); };
  showAllB.onclick = async () => {
    if (showAllB._vwBusy) return;   // a re-entry guard, never a greyed control (vault-window-v2)
    const shown = [...rowEls.values()].filter((x) => x.el.isConnected).sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
    const todo = shown.filter((x) => x.row.revealable !== false && !isTotp(x.row) && !x.plain);   // int317: never-shown rows are skipped (not a stop)
    if (!todo.length || (!revealLeftMs() && !(await askRevealPassword()))) return;
    // lane vault-slow-load: the press says how far it is — one reveal per value, each its own answer
    showAllB._vwBusy = true;
    const word = showAllB.lastChild.textContent;
    try {
      for (const [i, x] of todo.entries()) {
        showAllB.lastChild.textContent = t('Showing {n} of {total}…', { n: i + 1, total: todo.length });
        if (!x.plain && !(await revealRow(x))) break;
      }
    } finally { showAllB._vwBusy = false; showAllB.lastChild.textContent = word; }
  };
  hideAllB.onclick = () => { hideAll(); drawTimer(); };
  // a lock anywhere (another tab, an agent's lock, the idle lock) hides every value at once
  // lane vault-use-grants (the owner 2026-10-27 «我现在完全无法在 vault 里看到刚才建立的密码» — measured: an OPEN window learnt nothing
  // until it was reopened): the vault's ONE notify (`vault-contents`, a counter — a paste, mint / put, a delete, a grant, in this
  // tab or any other client) ⇒ the list read again and PATCHED in place (keyed rows: the search box, the scroll and an open
  // value stay; a row the search now matches shows, the counts and the «N stored values» line follow). One read at a time.
  // r2966: a notify that lands while ANY read is in flight — the first one included — is marked, and taken by exactly ONE read after
  // the reads have published (many notifies in one span: one more read); a read that failed, or a locked list, keeps the mark
  let contentsDue = null, contentsBusy = 0, contentsAgain = false;
  const contentsMoved = () => {
    if (st.closed || (st.data && st.data.state === 'locked')) return;
    if (contentsBusy) { contentsAgain = true; return; }
    if (!st.data) return;
    clearTimeout(contentsDue);
    contentsDue = setTimeout(() => { contentsDue = null; refresh(); }, 120);
  };
  const contentsSettled = () => {
    if (contentsBusy || !contentsAgain || st.closed || !st.data || st.data.state === 'locked') return;
    contentsAgain = false;
    contentsMoved();
  };
  const off = app.ws?.onGlobal?.((msg) => {
    if (msg && msg.type === 'vault-contents') { contentsMoved(); return; }
    if (!msg || msg.type !== 'vault-state' || st.closed) return;
    if (msg.state !== 'unlocked') { if (st.data && st.data.state !== msg.state) lockedNow(); else { forgetReveal(); hideAll(); drawTimer(); } }
    else if (st.data && st.data.state !== 'unlocked') refresh();
  });
  const offFacts = onVaultFacts(() => { if (!st.closed) hd.draw(); });
  sig?.addEventListener('abort', () => {
    st.closed = true;
    clearTimeout(contentsDue);   // lane vault-use-grants
    offFacts();
    hideAll();
    clearInterval(tick);
    offReveal();
    try { off?.(); } catch { /* the socket is gone */ }
    document.getElementById('vault-reveal-dialog')?.remove();
    document.getElementById('vault-filter-dialog')?.remove();
    endReveal();   // the window closed: this page's reveal window ends with it
  });
  hd.draw(); refreshVaultFacts();
  syncFilters(); drawRail(null); drawBand();
  refresh();
  return winInfo;
}

/** The sidebar's System panel: one line — the vault's state, how many values it seals, 「查看内容…」. */
export async function paintVaultLine(host, app) {
  if (!host) return;
  const f = await fetchJson('/api/vault/state').catch(() => null);
  if (!host.isConnected || !f || !f.state) return;
  host.textContent = '';
  const line = vwEl('div', 'sys-search-line sys-vault-line');
  const word = f.state === 'unlocked' ? t('Unlocked') : f.state === 'locked' ? t('Locked') : t('Not set up');
  line.append(vwEl('span', null, t('{label}: {value}', { label: t('Vault'), value: word })));   // the colon is the language's (zh / ja ：)
  // lane ui-controls-and-bugs (the walk's system-ports-11: «保险库: 未设置 [查看内容…]»): a vault not set up has nothing to
  // view — its door says what it does; the button is the theme's secondary one
  const btn = vwEl('button', 'mounts-btn sys-search-rebuild sys-vault-open', ['unlocked', 'locked'].includes(f.state) ? t('View contents…') : t('Set up the vault…'));
  btn.type = 'button';
  btn.onclick = () => openVaultWindow(app);
  line.append(btn);
  host.append(line);
}

registerWindowType({
  type: 'vault', label: 'Vault', singleton: true, icon: ICON, persist: false,
  action: 'openVault',
  replay: (app, spec, { syncId } = {}) => openVaultWindow(app, { syncId, focus: (spec && spec.focus) || null }),
});
/** ⚙ System ▸ Vault… — THE ONE ROW (lane vault-one-door: the old dialog's row and Vault contents… became this one). */
registerMenuItem({
  menu: 'gear', parent: 'system', order: 62, icon: UI_ICONS.lock, // gear-menu.js head 'system'; Integrations… 55 · Change password… 60 · this 62 (test-gear-menu: Integrations sits right before the password row; ONE vault row)
  label: () => t('Vault…'),
  run: (c) => openVaultWindow(c.app),
});
