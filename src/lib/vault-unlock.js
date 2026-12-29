// THE VAULT IN THE PAGE (lane vault-e2e-password — the owner 2026-10-19: "vibespace 重启后的第一次登陆必须输入 secondary
// password 解锁 vault"). Every credential the hub stores is sealed under one vault key that only the second password opens
// (src/server/vault-engine.js; the doors are src/routes/vault.js). This module draws it:
//   · LOCKED (every start) ⇒ the unlock modal right after the page loads behind its sign-in — a phone gets the same modal;
//     「稍后」 leaves a lock chip in the taskbar (the door back) and every feature that needs a key says
//     「保险库已锁定——先解锁」 (key-file-words.js);
//   · NOT SET UP ⇒ the setup modal ONLY once a secret is stored (lane door-day-one-landing — the naive-user studies: it met
//     seven testers at their first chat and again at every sign-in, before anything was stored): the hub's facts say
//     `secretWaiting` (a store's first key, a device's link token, a store the vault refused) and PURE src/day-one.js
//     vaultSetupAsk decides — at a load (`maybeNagVault`, from the tour's end and app.js's onboarding check) and at the
//     broadcast that turns it true (the store itself asks at once); 「稍后」 snoozes it for 3 days on this device;
//   · the Vault WINDOW's header (src/lib/vault-window.js; ⚙ System ▸ Vault…, the ONE row — lane vault-one-door) draws the
//     state and its doors: set up / unlock / lock now / change the second password / the idle lock (default never). This
//     module keeps the modals those doors open and the requests behind them (`lockNow`, `setIdleHours`, `onVaultFacts`).
// The `vault-state` broadcast keeps every open page on one state (the multi-client law). Passwords live in the inputs and
// one request body each — never stored, never logged, never in an error line.
// lane vault-locked-loud (the owner 2026-10-20: "如果 vault 没解锁应该直接在界面上有个显著提醒"): what a LOCKED vault says on the first
// screen — the dialog (once per lock in a tab), the ⚙ button's red mark (a press unlocks first, then the menu) — is ONE table,
// PURE src/vault-loud.js `vaultLoudState`, asked here and only here; the hub's urgent For-you item asks the same table.
import { t } from './i18n.js';
import { createModalShell, fetchJson, showToast, familyHeldWords } from './utils.js';
import { UI_ICONS } from './icons.js';
import { enterSubmits } from './chat-enter-keys.js';
import { vaultSecretForm, secretWord } from './vault-secret-form.js';   // B-b589: the vault's fields pair only with their own
import { replayOpenSpec } from './window-types.js'; // the door (vs-vault-door) opens the Vault window while unlocked (src/lib/vault-window.js registers it)
import { vaultLoudState, LATER_KEY } from '../vault-loud.js'; // lane vault-locked-loud: THE table — the dialog, the ⚙ mark, the item
import { slotBeside } from './customize-mode.js'; // lane vault-chip-zone-errors: the chip sits beside For-you, in whichever zone the chrome put it
import { vaultSetupAsk, vaultLaterUntil } from '../day-one.js'; // lane door-day-one-landing: the setup ask only once a secret is stored

const MIN = 8;
let facts = null;
let appRef = null;
let activityAt = 0;
const factsListeners = new Set();   // the Vault window's header (onVaultFacts)

const post = (url, body = {}) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** A door's refusal in the person's words. */
export function vaultWords(r) {
  const c = r && r.code;
  if (r && r.grantHalf) return r.error;   // B-574d: which half of it stands, a sentence of its own (utils.js grantHalfWords, said by fetchJson)
  if (c === 'wrong_password') return t('That is not the second password');
  if (c === 'paced') return t('Too many wrong passwords — try again in {n} s', { n: Math.max(1, Math.ceil((Number(r.retryInMs) || 60e3) / 1000)) });
  if (c === 'corrupt') return t('The vault record is damaged — nothing can be opened; restore data/vault.json from a backup');
  if (c === 'record_unreadable') return familyHeldWords(c);   // r3002 (b): a read that failed is not a damaged record
  if (c === 'password_too_short') return t('At least 8 characters');
  if (c === 'same_as_sign_in') return t('The second password must not be the sign-in password');
  if (c === 'same_password') return t('The new second password is the old one');
  if (c === 'migration_failed') return t('The key files could not be moved into the vault — nothing changed ({why})', { why: (r && (r.file || r.why)) || '?' });
  if (c === 'vault_not_set_up') return t('The vault is not set up yet');
  if (c === 'already_set_up') return t('The vault is already set up');
  if (c === 'busy') return t('The vault is being set up — try again in a moment');
  if (c === 'human_only') return t('Only a person can do this');
  return t('Could not reach the vault — {reason}', { reason: (r && (r.error || r.code)) || t('server unreachable') });
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function pwInput(id, placeholder, autocomplete = secretWord('current')) {   // B-b589: the standard words (current-password / new-password), in the vault's own form
  const i = el('input', 'vault-pw');
  i.type = 'password'; i.id = id; i.placeholder = placeholder; i.autocomplete = autocomplete; i.spellcheck = false;
  i.setAttribute('aria-label', placeholder);
  return i;
}
function footerOf(dialog, buttons) {
  const f = el('div', 'dialog-footer');
  for (const b of buttons) f.appendChild(b);
  dialog.appendChild(f);
}
/** SAY THE WAIT (lane vault-slow-load — the owner, inc-mvk5jyv3: «保险库操作好像加载时间有点长»): a spinner and the step's name,
 *  one line (role=status) — what a vault door, the Vault window's list and a key's audit show from the press to the answer,
 *  never a blank second. */
export function vaultWaitLine(words) {
  const w = el('div', 'vault-wait');
  w.setAttribute('role', 'status');
  w.append(el('span', 'vault-spin'), el('span', 'vault-wait-text', words));
  return w;
}
/** A dialog door's press: its button disabled and saying the step (`busy` — 「正在解锁…」) and the wait line (`step`) above
 *  the error line, until the answer. → done(): the button's own word back, the line gone. */
export function sayVaultWait(go, err, busy, step) {
  const word = go.textContent;
  const line = vaultWaitLine(step);
  go.disabled = true; go.textContent = busy;
  err.before(line);
  return () => { go.disabled = false; go.textContent = word; line.remove(); };
}

// ── the lock chip (taskbar + phone nav): the door back while locked ──
// lane vault-chip-zone-errors (inc-mvi50qdh-ygmh): the chip sits BESIDE the For-you button wherever the chrome put it
// (customize-mode.js `slotBeside` — its own zone, e.g. the toolbar's second row), else at the host's end. The old line
// inserted into the taskbar tray before a For-you button that Customize had moved out of it: insertBefore threw «not a
// child of this node» at every start, and the throw stopped the strip, the ⚙ mark and the load-time dialog behind it.
// Re-seated after every arrangement (app.js → `placeVaultChip`), so the chip follows For-you when it moves.
const CHIP_SLOTS = [['taskbar-tray', 'taskbar-user-todos', 'taskbar-vault'], ['mobile-nav', 'mobile-nav-todos', 'mobile-nav-vault']];
function drawChip() {
  const locked = !!facts && facts.state === 'locked';
  for (const [hostId, besideId, id] of CHIP_SLOTS) {
    let chip = document.getElementById(id);
    if (!locked) { chip?.remove(); continue; }
    const slot = slotBeside(besideId, document.getElementById(hostId));
    if (!slot) continue;
    if (!chip) {
      chip = el('button', 'vault-chip');
      chip.id = id; chip.type = 'button';
      chip.innerHTML = UI_ICONS.lock || '';
      chip.appendChild(el('span', 'vault-chip-label', t('Vault locked')));
      chip.title = t('Vault locked — click to unlock (For you names what is waiting on it)');
      chip.onclick = () => showUnlock();
    }
    if (chip.parentNode !== slot.parent || chip.nextSibling !== slot.before) slot.parent.insertBefore(chip, slot.before);
  }
}
/** Re-seat the lock chip beside For-you — app.js calls it after the chrome applied an arrangement (Customize mode, another
 *  client's arrangement, the settings arriving after the boot read). Nothing while not locked. */
export const placeVaultChip = () => drawChip();

// ── the persistent lock-warning strip (lane vault-relock-door, owner 2026-10-20 「那需要一个常驻的警告提醒还没解锁」): while the
// vault is LOCKED a strip at the top of the workspace says so with an Unlock button — the maintenance banner's shape and
// place (a flex child of #main-wrapper, BELOW it when both show). It is NOT dismissable (no ×, no 「稍后」 — only the
// unlock dialog's 「稍后」 closes the dialog). Drawn by applyVaultFacts: shown WHENEVER locked (incl. after a person's lock
// act), removed as soon as the vault is unlocked or not set up. lane vault-locked-refusal-notice: once the lock has stopped
// someone (`facts.blocked` — the callers a vault_locked refusal noted this lock epoch) the strip says HOW MANY; the For-you
// item names them. Re-worded in place on every facts change (the count grows; the unlock removes the strip). ──
const stripWords = (n) => (n > 0 ? t('The vault is locked — {n} waiting on it (For you names them). Unlock… enters the second password.', { n }) : t('The vault is locked — device links, the relay and account switching are waiting (For you names whatever it stops). Unlock… enters the second password.'));
function drawLockStrip() {
  const locked = !!facts && facts.state === 'locked';
  let strip = document.getElementById('vault-lock-strip');
  if (!locked) { strip?.remove(); return; }
  const n = Math.max(0, Math.floor(Number(facts.blocked) || 0));
  if (strip) {
    const tx = strip.querySelector('.vls-text');
    if (tx && strip.dataset.blocked !== String(n)) { tx.textContent = stripWords(n); strip.dataset.blocked = String(n); }
    return;
  }
  const wrap = document.getElementById('main-wrapper');
  if (!wrap) return;
  strip = el('div', 'vault-lock-strip');
  strip.id = 'vault-lock-strip';
  strip.setAttribute('role', 'status');
  const ic = el('span', 'vls-ic'); ic.innerHTML = UI_ICONS.lock || '';
  const go = el('button', 'vls-unlock', t('Unlock…'));
  go.type = 'button';
  go.onclick = () => window.dispatchEvent(new CustomEvent(VAULT_DOOR_EVENT));
  strip.dataset.blocked = String(n);
  strip.append(ic, el('span', 'vls-text', stripWords(n)), go);
  // below the maintenance banner (that one inserts itself as #main-wrapper's first child), else the first strip at the top
  const mb = document.getElementById('maintenance-banner');
  if (mb && mb.parentNode === wrap) wrap.insertBefore(strip, mb.nextSibling);
  else wrap.insertBefore(strip, wrap.firstChild);
}

// ── the ⚙ button's red mark (lane vault-locked-loud): while LOCKED the global-settings button — the toolbar's and the phone
// nav's — wears a red lock in its corner and says «Vault locked — click to unlock»; a press opens the unlock dialog first, then
// the menu (`unlockFirst`). Drawn by applyVaultFacts from THE table's `mark`, so every client follows the broadcast. ──
const GEAR_IDS = ['btn-global-settings', 'mobile-nav-gear'];
function drawGearMark(on) {
  for (const id of GEAR_IDS) {
    const b = document.getElementById(id);
    if (!b) continue;
    const mark = b.querySelector(':scope > .vault-gear-mark');
    if (!on) {
      mark?.remove();
      b.classList.remove('vault-locked');
      if (b.dataset.vaultTitle != null) { b.title = b.dataset.vaultTitle; delete b.dataset.vaultTitle; }
      continue;
    }
    if (mark) continue;
    if (b.dataset.vaultTitle == null) b.dataset.vaultTitle = b.title;
    b.title = t('Vault locked — click to unlock (For you names what is waiting on it)');   // int332: the chip's full words (test-vault-words: a person sentence says told + where)
    const m = el('span', 'vault-gear-mark');
    m.setAttribute('aria-hidden', 'true');
    m.innerHTML = UI_ICONS.lock || '';
    b.classList.add('vault-locked');
    b.appendChild(m);
  }
}

// the lock whose ask this tab set aside (「稍后」 / Esc / ✕) — sessionStorage: a reload asks no more for it, a new lock asks again
function dismissedLock() { try { return sessionStorage.getItem(LATER_KEY); } catch { return null; } }
function dismissLock(f) { const s = vaultLoudState({ facts: f }); if (!s.lock) return; try { sessionStorage.setItem(LATER_KEY, s.lock); } catch { } }

function applyVaultFacts(f) {
  if (!f || !f.state) return;
  facts = f;
  // lane vault-chip-zone-errors: each lock sign draws on its own — one sign's throw never stops the others or the dialog
  const signs = [
    drawChip,
    drawLockStrip,   // lane vault-relock-door: the persistent warning while locked (shown/removed with the state, never per restart)
    () => { drawGearMark(vaultLoudState({ facts: f }).mark); },   // lane vault-locked-loud: the ⚙ button's red mark
  ];
  for (const draw of signs) { try { draw(); } catch (e) { console.error('[vault] a lock sign could not be drawn', e); } }
  if (f.state !== 'locked') document.getElementById('vault-unlock-dialog')?.remove();
  if (f.state !== 'not_set_up') document.getElementById('vault-setup-dialog')?.remove();
  for (const fn of [...factsListeners]) { try { fn(f); } catch { /* one header's error never stops another */ } }
}

/** The vault's facts as this page knows them (null before the first read). */
export const vaultFacts = () => facts;
/** Follow the facts — every door's answer and the `vault-state` broadcast → `off()`. The Vault window's header. */
export function onVaultFacts(fn) { factsListeners.add(fn); return () => factsListeners.delete(fn); }
/** Read the state now (the Vault window's header, when the window opens). */
export async function refreshVaultFacts() { const f = await fetchJson('/api/vault/state'); if (f && f.state) applyVaultFacts(f); return facts; }
/** 立即锁定 (the Vault window's header). A lock signs every login out (vault-e2e-password-fix-r2): the page may land on the sign-in.
 *  row B-3dc8 P2 U3 (主开发 r8764 choice (B), r8980 (1)): paired frontends KEEP WORKING after the person's Lock (they read For you only,
 *  nothing of the vault) — so when one or more are pinned the toast says how many, with ONE press that opens the Paired frontends list
 *  (`openFrontends`, the app's opener — the Vault window always hands it), where each is revoked. A start's own lock says nothing new. */
//  主开发 r9143 must 2 — A HUB WITH A SIGN-IN: the lock signs every page out BEFORE its reply (src/server/vault-hooks.js) and this
//  page lands on the sign-in, so the count is read BEFORE the lock is posted, and there the toast offers no press (the list cannot
//  open on the sign-in page). Its words are CARRIED in this tab (sessionStorage, ten minutes) to the first load after the person
//  signs in again, where the toast says them once more WITH the press (`initVault`).
const LOCK_CARRY = 'vibespace.lockedFrontends', LOCK_CARRY_MS = 600000, LOCK_STAY_MS = 5000;   // r9240 (4): a page still here this long after the press was not signed out
const carryLocked = (n) => { try { sessionStorage.setItem(LOCK_CARRY, JSON.stringify({ n, at: Date.now() })); } catch { /* no storage: the toast alone */ } };
const dropCarried = () => { try { sessionStorage.removeItem(LOCK_CARRY); } catch { } };
function takeCarried() {
  let c = null;
  try { c = JSON.parse(sessionStorage.getItem(LOCK_CARRY) || 'null'); } catch { c = null; }
  dropCarried();
  return c && Number.isInteger(c.n) && c.n > 0 && Number.isFinite(c.at) && Date.now() - c.at < LOCK_CARRY_MS ? c : null;
}
/** the pinned count as the hub reads it now — a read that failed: 0, the plain words (never a guessed count) */
async function pinnedNow() { const f = await fetchJson('/api/frontends/read', { method: 'POST' }); return f && typeof f.error !== 'string' && Number.isInteger(f.pinned) ? f.pinned : 0; }
function sayKeepWorking(n, openFrontends) {
  showToast(t('Vault locked. Paired frontends that keep working: {n} — they read For you only.', { n }), typeof openFrontends === 'function' ? { action: { label: t('Paired frontends…'), run: openFrontends } } : {});
}
export async function lockNow({ openFrontends = null, signInOn = false } = {}) {
  const n = await pinnedNow();
  if (n && signInOn) carryLocked(n);   // before the post: the sign-out can land before its reply
  const r = await post('/api/vault/lock');
  if (r && r.ok) {
    applyVaultFacts(r);
    if (!n) showToast(t('Vault locked'));
    else sayKeepWorking(n, signInOn ? null : openFrontends);   // a page about to be signed out offers no press it cannot keep
    // r9240 (4): SAID ONCE stays true — a page that was NOT signed out after all (still here after LOCK_STAY_MS: the measured landing
    // is ~60 ms) has said the words itself, so its carry is dropped; a page that leaves never runs this
    if (n && signInOn) setTimeout(dropCarried, LOCK_STAY_MS);
  } else { dropCarried(); showToast(vaultWords(r), { type: 'error' }); }
  return r;
}
/** 闲置后锁定 (the Vault window's header): hours, 0 = never. The door answers `{ok, idleLockHours}` — merged into the facts. */
export async function setIdleHours(hours) {
  const r = await post('/api/vault/idle', { hours: Number(hours) });
  if (r && r.ok) { if (facts) applyVaultFacts({ ...facts, idleLockHours: r.idleLockHours }); } else showToast(vaultWords(r), { type: 'error' });
  return r;
}
/** The state's icon as an element — the Vault window's header (that module names no HTML sink: test-vault-inventory ①b). */
export function stateIconEl(state) { const s = el('span', 'vault-state-icon'); s.innerHTML = (state === 'unlocked' ? UI_ICONS.unlock : UI_ICONS.lock) || ''; return s; }

/** THE DOOR (lane vault-e2e-password-fix-r2): every card that cannot read its secret while the vault is LOCKED (a channel, the
 *  voice sign-in, the relay, a machine's session) says 「保险库已锁定——先解锁」 and offers this — the unlock modal (or, once
 *  unlocked meanwhile, the Vault window; not set up, the setup modal). One event (`window.dispatchEvent(new CustomEvent('vs-vault-door'))`), so a card
 *  needs no import of this module. */
const VAULT_DOOR_EVENT = 'vs-vault-door';
/** THE DOOR LISTENS FROM THE START (B-6f65): app.js calls this in the App's construction, before /api/home is asked — a door a
 *  card shows is heard however slow the hub is (initVault ran only in /api/home's then, which nothing ordered before
 *  app.ready: a press right after the splash was lost). A press before the facts are known WAITS for them (the boot read in
 *  flight, else its own read), then opens what the state asks — never the unlock dialog over an unlocked vault; presses
 *  while it waits are one open. A hub that answers nothing within DOOR_WAIT_MS (a held loop) gets the unlock dialog — it
 *  removes itself when the facts land, and the press is still answered then (unlocked: the Vault window; not set up: setup). */
const DOOR_WAIT_MS = 3000;
let bootRead = null, doorWait = null, doorPast = false, doorHeard = false;
function doorOpens() { if (facts && facts.state === 'unlocked') replayOpenSpec(appRef, { action: 'openVault' }); else if (facts && facts.state === 'not_set_up') showSetup(); else showUnlock(); }   // lane vault-one-door: the window, not the old ⚙ dialog
function pressDoor() {
  if (facts) { doorOpens(); return; }
  if (doorWait && doorPast) { showUnlock(); return; }   // a press AFTER the bound, the facts still unknown: the dialog again (raised, or back after 「稍后」) — never a silent press; the one answer still comes
  doorWait ||= (async () => {
    const read = (async () => { try { await bootRead; } catch { } if (!facts) await refreshVaultFacts().catch(() => null); })();
    const bound = new Promise((r) => setTimeout(r, DOOR_WAIT_MS));
    await Promise.race([read, bound]);
    if (facts) { doorWait = null; doorOpens(); return; }
    doorPast = true;
    showUnlock();   // the state is not known yet: the dialog says what the door is for
    await read;   // …and the press is answered once it is — a later press while it waits joins THIS answer (one window, never two)
    doorWait = null;
    doorPast = false;
    if (facts && facts.state !== 'locked') doorOpens();
  })();
}
export function listenVaultDoor(app) {
  if (app) appRef = app;
  if (doorHeard) return;
  doorHeard = true;
  window.addEventListener(VAULT_DOOR_EVENT, pressDoor);
}

/** THE UNLOCK MODAL — right after the page loads while the vault is locked. lane vault-locked-loud: 「稍后」, Esc and ✕ close it
 *  and set THIS lock's ask aside for the tab (the strip, the chip and the ⚙ mark stay); `then` runs once it closes, whichever
 *  way (the ⚙ press: the menu after the dialog). */
export function showUnlock({ then = null, opener = 'person' } = {}) {
  const onClose = () => {
    if (facts && facts.state === 'locked') dismissLock(facts);   // closed while still locked = set aside (an unlock is not)
    if (typeof then === 'function') setTimeout(then, 0);   // after the closing press: the menu's outside-click never sees it
  };
  // one subject: the one vault, unlocked once
  const { dialog, body, close, raised } = createModalShell({ id: 'vault-unlock-dialog', opener, title: t('Unlock the vault'), dialogClass: 'vault-dialog-box', minWidth: 'min(420px, 92vw)', closeOnBackdrop: false, escapeToClose: true, onClose, kind: 'form' });   // a FORM (lane dialog-yield r3 — 带填空的对话框不阻塞聊天: only stored credentials wait for it, the chat does not)
  if (raised) return;   // one unlock (the door pressed while it is open raises it; `then` runs when it closes)
  body.appendChild(el('p', 'vault-text', t('The credentials VibeSpace stores (accounts, mounts, channels, integrations, app logins, passkeys, the links to paired machines, the relay and voice sign-ins) stay locked until you enter the second password — after every restart and every lock.')));
  const pw = pwInput('vault-unlock-pw', t('Second password'));
  const err = el('div', 'vault-err'); err.setAttribute('role', 'alert');
  body.append(vaultSecretForm([pw]), err);
  const later = el('button', 'btn-cancel vault-later', t('Later'));
  later.onclick = () => close();
  const go = el('button', 'btn-create vault-unlock-go', t('Unlock'));
  const submit = async () => {
    err.textContent = '';
    if (!pw.value) { pw.focus(); return; }
    const done = sayVaultWait(go, err, t('Unlocking…'), t('Checking the second password…'));
    unlockAsked++;   // this page's own unlock is in flight: the hub's broadcast of it may land BEFORE this answer (unlockThen `here`)
    let r; try { r = await post('/api/vault/unlock', { password: pw.value }); } finally { unlockAsked--; }
    done();
    if (r && r.ok) { pw.value = ''; applyUnlockHere(r); close(); showToast(t('Vault unlocked')); return; }
    if (!unlockAsked) ownUnlockMissed();   // this page's unlock did not land (and no other press of it is still in flight — a second Enter): a `here` wait another page's unlock raced ends unrun (the restack read)
    pw.value = ''; pw.focus();
    err.textContent = vaultWords(r);
    if (r && r.state) applyVaultFacts(r);
  };
  go.onclick = submit;
  pw.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); submit(); } });
  footerOf(dialog, [later, go]);
  setTimeout(() => pw.focus(), 0);
}

/** The ⚙ button's press (app.js, mobile-nav.js — lane vault-locked-loud): while LOCKED the unlock dialog first, then `open` (the
 *  menu, as today) once it closes; otherwise `open` at once. */
export function unlockFirst(open) {
  if (vaultLoudState({ facts }).mark) { unlockThen(open, { here: true }); return; }   // B-864f cure: an unlock in this dialog removes it (`then` alone never opened the menu) — and only THIS page's unlock opens it (cure 2)
  open();
}

/** THE SETUP MODAL — the second password, twice, with the plain warning. `nag` = the ask a stored secret raised (「稍后」 snoozes
 *  it for 3 days on this device — localStorage `vs-vault-later`, the epoch ms the chrome suites' scratch hubs preset too). */
export function showSetup({ nag = false } = {}) {
  // one subject: the vault's one second password, set once
  const { dialog, body, close, raised } = createModalShell({ id: 'vault-setup-dialog', title: t('Set a second password'), dialogClass: 'vault-dialog-box', minWidth: 'min(460px, 92vw)', closeOnBackdrop: false, kind: 'form' });   // a FORM (r3: 「稍后」 puts it off — nothing waits on it but the secrets it will guard)
  if (raised) return;   // the second password being set, as it was
  if (nag) body.appendChild(el('p', 'vault-text vault-why', t('A credential was just stored here — a second password keeps it sealed.')));
  body.appendChild(el('p', 'vault-text', t('Every credential VibeSpace stores is sealed in a vault that only this second password opens. After every restart, the first sign-in asks for it; until then nothing stored can be read.')));
  body.appendChild(el('p', 'vault-warn', t('There is no recovery: forget it and the stored credentials are gone — you would connect every account again. An export of the credentials is not part of this version.')));
  const a = pwInput('vault-setup-pw', t('Second password'), secretWord('new'));
  const b = pwInput('vault-setup-pw2', t('Repeat the second password'), secretWord('new'));
  const err = el('div', 'vault-err'); err.setAttribute('role', 'alert');
  body.append(vaultSecretForm([a, b]), err);
  const later = el('button', 'btn-cancel vault-later', t('Later'));
  later.onclick = () => { if (nag) { try { localStorage.setItem('vs-vault-later', String(vaultLaterUntil(Date.now()))); } catch { } } close(); };
  const go = el('button', 'btn-create vault-setup-go', t('Set'));
  const submit = async () => {
    err.textContent = '';
    if ([...a.value].length < MIN) { err.textContent = t('At least 8 characters'); a.focus(); return; }
    if (a.value !== b.value) { err.textContent = t('The two passwords differ'); b.focus(); return; }
    const done = sayVaultWait(go, err, t('Setting…'), t('Sealing every stored key under the second password…'));
    const r = await post('/api/vault/setup', { password: a.value });
    done();
    if (r && r.ok) { a.value = ''; b.value = ''; applyVaultFacts(r); close(); showToast(t('Vault set up — {n} key(s) sealed', { n: (r.sealed || []).length })); return; }
    err.textContent = vaultWords(r);
  };
  go.onclick = submit;
  b.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); submit(); } });
  footerOf(dialog, [later, go]);
  setTimeout(() => a.focus(), 0);
}

/** 修改第二密码… (the Vault window's header, locked or unlocked — the change rewraps under the old password either way). */
export function showChange() {
  // one subject: the vault's one second password, changed
  const { dialog, body, close, raised } = createModalShell({ id: 'vault-change-dialog', title: t('Change the second password'), dialogClass: 'vault-dialog-box', minWidth: 'min(440px, 92vw)', escapeToClose: true, kind: 'form' });   // a FORM (r3: the change rewraps the vault server-side — nothing else waits on this dialog)
  if (raised) return;   // the change being typed, as it was
  const o = pwInput('vault-old-pw', t('Current second password'));
  const a = pwInput('vault-new-pw', t('New second password'), secretWord('new'));
  const b = pwInput('vault-new-pw2', t('Repeat the second password'), secretWord('new'));
  const err = el('div', 'vault-err'); err.setAttribute('role', 'alert');
  body.append(vaultSecretForm([o, a, b]), err);
  const cancel = el('button', 'btn-cancel', t('Cancel'));
  cancel.onclick = () => close();
  const go = el('button', 'btn-create vault-change-go', t('Change'));
  go.onclick = async () => {
    err.textContent = '';
    if ([...a.value].length < MIN) { err.textContent = t('At least 8 characters'); return; }
    if (a.value !== b.value) { err.textContent = t('The two passwords differ'); return; }
    const done = sayVaultWait(go, err, t('Changing…'), t('Checking the current password and sealing every key again…'));
    const r = await post('/api/vault/change', { old: o.value, new: a.value });
    done();
    if (r && r.ok) { o.value = a.value = b.value = ''; applyVaultFacts(r); close(); showToast(t('Second password changed')); return; }
    o.value = ''; err.textContent = vaultWords(r);
  };
  footerOf(dialog, [cancel, go]);
  setTimeout(() => o.focus(), 0);
}

/** THIS page's own unlock answer (the dialog's submit) — applied with `unlockedHere` raised, so a wait that asked for THIS
 *  page's unlock (unlockThen `here`) tells it from another tab's or device's (the broadcast applies the same facts). */
let unlockedHere = false, unlockAsked = 0;
// the restack read (a narrow race): `here` waits that saw ANOTHER page's unlock while this page's own was in flight wait for its
// answer — applied ⇒ they run (applyUnlockHere); NOT ok (a network error, a refusal) ⇒ they end unrun (ownUnlockMissed), never
// left armed with no dialog to pop the menu at some later unlock here
const raceWaits = new Set();
function applyUnlockHere(r) { unlockedHere = true; try { applyVaultFacts(r); } finally { unlockedHere = false; raceWaits.clear(); } }
function ownUnlockMissed() { for (const end of [...raceWaits]) end(); raceWaits.clear(); }

/** RUN `go` ONCE AFTER THE UNLOCK ASK (B-864f cure — the reader round's must): when the person closes the unlock dialog (an
 *  unlock, 「稍后」, Esc, ✕) OR the vault turns unlocked (this dialog, another tab, another device), whichever comes first.
 *  applyVaultFacts REMOVES the unlock dialog when the facts say unlocked, and a removed form runs none of its closers — so a
 *  `then` alone never ran after a successful unlock. The boot offer's «Unlock and resume all n» (src/lib/layout.js). A RESET
 *  (not_set_up) while it waits is no unlock: `go` never runs; `ended` (when given) runs once instead (cure 4). */
export function unlockThen(go, { here = false, ended = null } = {}) {
  let ran = false, off = null;
  const once = () => { if (ran) return; ran = true; if (off) off(); setTimeout(go, 0); };   // after the closing press / outside the facts loop — a zero timer, as a close always ran it
  // `here`: only an unlock made in THIS page counts (the ⚙ press asked for this page's menu — another device's unlock minutes
  // later must not pop it open); the close here still runs it
  // cure 2b (the read): another page's unlock ENDS a `here` wait unrun — left armed, a later unlock here for another reason
  // would pop the menu hours after the press; one that lands while THIS page's own unlock is in flight waits for its answer
  const endUnrun = () => { if (ran) return; ran = true; if (off) off(); };
  off = onVaultFacts((f) => {
    if (!f) return;
    if (f.state === 'not_set_up') { if (ran) return; endUnrun(); if (typeof ended === 'function') setTimeout(ended, 0); return; }   // cure 4 (主开发): a RESET is no unlock — the wait ends unrun, nothing it waited for runs; a caller that asked to hear it (`ended` — the boot offer) gives its door back
    if (f.state !== 'unlocked') return;
    if (!here || unlockedHere) { once(); return; }
    if (!unlockAsked) endUnrun(); else raceWaits.add(endUnrun);
  });
  if (facts && facts.state === 'unlocked') { once(); return; }
  showUnlock({ then: once });
}

/** The setup ask while NOT SET UP — at a load (after the welcome tour, or straight away when there is none: app.js
 *  `_maybeShowOnboarding`) and at the broadcast that says a secret was just stored (onVaultState). PURE src/day-one.js
 *  vaultSetupAsk decides: only once a secret waits (`secretWaiting`), never on day one; snoozed by 「稍后」 or by
 *  `vs-vault-later` (an epoch ms in localStorage — the chrome suites' scratch hubs preset it: scripts/scratch.mjs). */
export async function maybeNagVault() {
  if (!facts) { const f = await fetchJson('/api/vault/state'); if (f && f.state) applyVaultFacts(f); }
  let snoozedUntil = 0;
  try { snoozedUntil = Number(localStorage.getItem('vs-vault-later') || 0); } catch { }
  if (!vaultSetupAsk({ facts, snoozedUntil, now: Date.now() })) return;
  if (document.getElementById('vault-setup-dialog')) return;
  showSetup({ nag: true });
}

/** A `vault-state` this page received (the boot fetch, the broadcast, a reconnect's re-read): apply it, then decide whether
 *  to RE-ASK. lane vault-relock-door: a LOCKED state whose `startedAt` differs from the one this page last saw is a RESTART
 *  (the server booted again — the DEK was zeroed by law) — open the unlock modal ONCE for that boot. A lock ACT (the SAME
 *  startedAt: 立即锁定 from another device, an agent's lock, the idle lock) draws only the chip + the persistent strip
 *  (applyVaultFacts); the dialog stays closed, and a 「稍后」 within one boot survives every later lock act. */
function onVaultState(f, on = 'broadcast') {
  const seen = facts ? facts.startedAt : undefined;
  const wasWaiting = !!(facts && facts.secretWaiting);
  applyVaultFacts(f);
  // lane door-day-one-landing: the broadcast that says the FIRST secret was just stored (no vault yet) — the setup ask's moment
  if (on === 'broadcast' && !wasWaiting && f && f.state === 'not_set_up' && f.secretWaiting) maybeNagVault();
  // lane vault-locked-loud: THE table decides — a load / reconnect asks unless this tab set THIS lock aside; a broadcast asks
  // only for a new boot (the relock-door rule above)
  if (vaultLoudState({ facts: f, dismissed: dismissedLock(), on, seen }).dialog) showUnlock({ opener: 'system' });   // (a load / a broadcast asks: the system's open — it waits behind, the strip and the chip say it; lane dialog-yield r3)
}

/** Boot: read the state, follow the broadcast, and ask for the second password while locked. */
export async function initVault(app) {
  appRef = app;
  appRef?.ws?.onGlobal?.((msg) => { if (msg && msg.type === 'vault-state') onVaultState(msg, 'broadcast'); });
  // lane vault-relock-door: a bundle-preserving restart (a crash, the Restart=always respawn, a same-build systemctl
  // restart) reconnects this tab WITHOUT a reload — the stale-bundle reload fires only when the bundle CHANGED (app.js
  // `_checkBundleFreshness`). So on every reconnect AFTER the boot read, re-read the state: a NEW boot (`startedAt`) re-asks
  // the second password, while a reconnect to the SAME process (the same startedAt) changes nothing. The gate matters: the
  // page's first ws connect is the load itself — the boot read below is the one that asks then, after the app's DOM exists.
  let vaultBooted = false;
  appRef?.ws?.onStateChange?.((connected) => { if (connected && vaultBooted) fetchJson('/api/vault/state').then((f) => { if (f && f.state) onVaultState(f, 'reconnect'); }).catch(() => {}); });
  // the idle lock's clock: a person's keyboard / pointer, at most one ping per 5 min, only while an idle lock is set
  const ping = () => {
    if (!facts || facts.state !== 'unlocked' || !facts.idleLockHours || Date.now() - activityAt < 300e3) return;
    activityAt = Date.now();
    post('/api/vault/active');
  };
  document.addEventListener('pointerdown', ping, { capture: true, passive: true });
  document.addEventListener('keydown', ping, { capture: true, passive: true });
  listenVaultDoor(app);   // (app.js already did, at the construction — B-6f65; once)
  const f = await (bootRead = fetchJson('/api/vault/state'));   // a press before it answers waits for it (pressDoor)
  vaultBooted = true;   // from here a reconnect may re-ask; the first connect was the load, handled by this read
  // r9143 must 2: a lock on a hub with a sign-in signed this tab out — its words, carried, are said here, signed in, with the press
  const carried = takeCarried();
  if (carried) sayKeepWorking(carried.n, app && typeof app._openFrontends === 'function' ? () => app._openFrontends() : null);
  if (!f || !f.state) return;
  // the LOAD-TIME ask never looks at startedAt (`maybeNagVault` (app.js) may have pre-read the facts — the relock-door trap):
  // a load asks while locked unless this tab set THIS lock aside (lane vault-locked-loud: a reload after 「稍后」 asks no more)
  onVaultState(f, 'load');
}
