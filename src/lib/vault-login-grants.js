// WHO MAY HAVE A WEB LOGIN FILLED — THE THREE GRANT DIALOGS (the owner 2026-11-17: «这个界面逻辑有点问题 最上面那个选项会影响下面的表格
// 内容，容易引起困惑。另外这里配置apply之后似乎会直接对所有网站login生效？反正我没用明白»). The arithmetic is PURE in
// src/lib/login-grant-model.js; the house picker is src/lib/principal-picker.js. THE LAWS (主开发 19:53Z / 19:59Z):
//   · a login's 用于… dialog is about THAT login alone — its title, its list, its Save; no radio, nothing that changes the list's meaning;
//   · «any account on a site» and «any site» are their own dialogs, opened from the Vault's «Web logins» header (and from a locked
//     row's «through» press), each with its title and its consequence in plain words;
//   · a subject a wider row admits is drawn ticked AND locked, «through» that row, with its door — the hub's «by what», never a test here;
//   · «除了» under a Task Group or Everyone; nothing ticked is lost silently (the unsaved guard covers the whole dialog);
//   · the same two routes as before (POST /api/vault/web-logins/grants — now with the exceptions — and /ungrant), the same store;
//   · WHAT THE LOGIN HOLDS (主开发 20:28Z) — on its row and at the top of its dialog: the bound two-step code FIRST, by name or «none»,
//     with its door (POST /api/vault/web-logins/totp — change or unbind), then the slots it keeps, with when. Names and times only.
import { t } from './i18n.js';
import { fetchJson, showToast, createModalShell, agoText, halfStands } from './utils.js';
import { principalPicker } from './principal-picker.js';
import { goneGroupWords } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import { rowToPick, pickToRow, picksOver, seenAgain } from './principal-picker-model.js';
import { nowLine, whoNow, rowsAgain, oneSave, onePress, changedLine } from './save-over.js';   // row B-708a: a form whose list was changed elsewhere
import { LIST_CHANGED } from '../list-stamp.js';   // PURE
import { showUnlock } from './vault-unlock.js';
import { loadTotp } from './vault-totp-row.js';
import { ownRowOf } from './use-login-words.js';   // lane login-request-card: one login, several sites — a login's OWN row per scope (its first site)
import { SCOPES, EVERYONE_KEY, rosterFromSubjects, drawPlan, rowAt, savePlan, writtenOn, sitesOf, wideSummary, principalKeyOf, pickKeyOf, heldFacts } from './login-grant-model.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const post = (url, body = {}) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const siteOf = (origin) => String(origin || '').replace(/^https:\/\//, '');
const throughWords = (scope) => (scope === 'any-site' ? t('through: any site') : t('through: any account on this site'));
const doorWords = () => t('Open that grant…');   // a door's label names the ACT (主开发 03:26Z) — the «through» words beside it name the grant
const stillWords = (scope) => (scope === 'any-site' ? t('still through: any site') : t('still through: any account on this site'));   // left out HERE, still admitted wider
const alsoWords = (scope) => (scope === 'any-site' ? t('also through: any site') : t('also through: any account on this site'));
const leftOutWords = (scope) => (scope === 'any-site' ? t('left out of Everyone — any site') : scope === 'any-account' ? t('left out of Everyone — any account on this site') : t('left out of Everyone — this account'));
const FENCE = () => t('VibeSpace never hands them the password and types it only on the matching site into a password or code field; our fence stops accidental reads and wrong sites, and we do not promise to stop an agent that deliberately digs into a page it controls.');
/** A refusal in the page's words, with its door (the vault locked ⇒ Unlock…). */
function refusalOf(r) {
  const code = r && r.code;
  if (code === 'vault_locked') return { text: t('The vault is locked — press Unlock…, then save again.'), door: { label: t('Unlock…'), run: () => { try { showUnlock(); } catch { /* the vault's own */ } } } };
  if (code === LIST_CHANGED) return { text: t('This grant changed while the dialog was open — close it and open it again') };   // …and could not be read again
  if (code === 'bad_except') return { text: t('An exception is a running conversation, under a Task Group or Everyone.') };
  if (code === 'bad_totp') return { text: t('No two-step code of that name is in this vault any more — choose one from the list.') };
  if (r && r.grantHalf) return { text: r.error };   // B-574d: which half of it stands, a sentence of its own (utils.js grantHalfWords)
  return { text: code ? t('Not saved ({code}).', { code: String(code) }) : t('Not saved — the server did not answer.') };
}

/** ONE grant dialog for ONE resource. `scope` names it; `resource` is its row; `name` = a login of its reach (what the route reads the
 *  resource from); `byWhat` = the hub's verdict for that login (who a WIDER row admits); `openWider(scope)` = the wider door. */
function grantDialog({ id, scope, resource, name, title, head = null, consequence, data, byWhat, openWider, refresh }) {
  // row B-708a: the form is of the row AS IT WAS READ (`stored`, in the catalog `data`); a Save says which one (`base`, its stamp), and where that was changed elsewhere nothing is written:
  // the catalog is read again, what stands is drawn with the person's own picks over it, and the form stays open
  let stored = null, base = '', drawn = null, picker = null, start = null, nameNow = (k) => k, sent = [], could = [], elsewhere = false, last = null, unread = null;   // last: the last write of a Save, to be sent once more (landed); sent: the picks of a Save, till the catalog is read again; unread: …and it could not be (its answer): what stands is not known; could, elsewhere: readAgain, below
  const picks = () => ({ selected: picker.selected(), except: picker.except({ held: drawn.except }), only: drawn.only });
  const stateOf = () => { if (!picker) return ''; const p = picks(); return JSON.stringify([p.selected.slice().sort(), p.except.slice().sort()]); };
  const wordsOf = (d) => ({ everyoneKey: EVERYONE_KEY, notRunning: t('not running now'), ...goneGroupWords(d && d.subjects) });
  /** the row of this resource in a catalog → what the picker draws of it */
  const readOf = (d) => { const roster = rosterFromSubjects((d && d.subjects) || {}), row = rowAt(((d && d.entries) || []).flatMap((e) => e.grants || []), resource); return { roster, row, pick: rowToPick(row, roster, wordsOf(d)) }; };
  // THE KEY IS THE RESOURCE — one row, one dialog (a login's `origin#user`, a site's `origin#*`, the star `*`)
  // not the subject: name — a login within the resource's reach (what the route reads the resource from)
  // not the subject: scope — the resource's own scope (the key names the resource)
  // not the subject: data — the vault's catalog (its entries and subjects), the same for every dialog
  // not the subject: data.entries — the vault's logins (where the stored row is read)
  // not the subject: data.subjects — the conversations and groups the picker offers
  // not the subject: byWhat — the hub's verdict for the resource's logins: what is drawn locked, never what the key chooses
  const { body, close, raised, live } = createModalShell({ id, kind: 'form', key: resource, title, dialogClass: 'vault-dialog-box vw-ak-dialog vw-login-grant-dialog', escapeToClose: true,
    unsaved: { isDirty: () => start !== null && stateOf() !== start, save: () => doSave() } });
  if (raised) return null;
  const changed = changedLine(body, live), who = el('div', 'vw-login-who');
  body.append(changed.node);
  if (head) body.append(head);
  body.append(el('div', 'vw-ak-hint vw-login-consequence', consequence), who);
  /** the row of `data`, and over it `mine` (what the person changed in the form that read `read`, its picker `before`) */
  const draw = (read = null, mine = null, before = null) => {
    const now = readOf(data), roster = now.roster, words = wordsOf(data);
    stored = now.row; base = (stored && stored.stamp) || ''; drawn = now.pick;
    const extra = drawn.extra || [], p = mine ? picksOver(read, mine, drawn) : drawn;
    // THE ONE DRAWING (主开发 00:28Z — login-grant-model drawPlan): from «by what» and THIS login's own rows, nothing else. The rows at
    // this scope and wider only (a narrower row is another dialog's); no fallback to other logins' rows (another site's origin#* row).
    const at = SCOPES.indexOf(scope);
    const rowsBy = {};
    const loginRows = (((data && data.entries) || []).find((e) => e.name === name) || {}).grants || [];
    // one login, several sites (lane login-request-card): the list carries the rows of EVERY site of a login — a wider row is read at
    // the login's FIRST site (ownRowOf: `<origin>#*`, `*`), never an added site's row of the same scope
    const ownLogin = ((data && data.entries) || []).find((e) => e.name === name) || {};
    for (const sc of SCOPES) if (SCOPES.indexOf(sc) > at) { const g = ownRowOf({ origin: ownLogin.origin, user: ownLogin.user, grants: loginRows }, sc); rowsBy[sc] = g ? { to: g.to || [], except: g.except || [] } : null; }
    rowsBy[scope] = stored;
    // the subjects: Everyone, the Task Groups, the running conversations — and a stopped one a row names (in its «to» or its «除了»)
    const subjects = [{ key: 'everyone', groupIds: [] }, ...roster.map((r) => ({ key: r.kind === 'group' ? `group:${r.id}` : `conversation:${r.id}`, ...(r.kind === 'group' ? { groupIds: [] } : { groupIds: r.ownGroupIds || [], inheritedGroupIds: r.aboveGroupIds || [] }) }))];   // row B-96a4: the hub's two lists as they are (its archived groups marked): the model reads them
    const named = new Map();
    for (const r of Object.values(rowsBy)) for (const p of [...((r && r.to) || []), ...((r && r.except) || [])]) if (p && p.kind === 'conversation' && p.key != null && !subjects.some((x) => x.key === `conversation:${p.key}`)) { subjects.push({ key: `conversation:${p.key}`, groupIds: [] }); named.set(`conversation:${p.key}`, p.name || null); }
    const plan = drawPlan({ byWhat: byWhat || {}, scope, rows: rowsBy, subjects });
    const pk = (k) => pickKeyOf(k, EVERYONE_KEY);
    const nameOfKey = (k) => { const r = roster.find((x) => x.key === pk(k)); return r ? r.name : String(named.get(k) || k.replace(/^(conversation|group):/, '')).slice(0, 12); };
    const evWords = plan.everyone && plan.everyone.except.length ? ` · ${t('except {names}', { names: plan.everyone.except.map(nameOfKey).join(', ') })}` : '';
    const own = rowsAgain(roster, extra, before, p);
    const isStopped = (k) => k.startsWith('conversation:') && !own.some((r) => r.key === pk(k));
    // a stopped conversation's lock says so in its OWN words (a locked row hides the row's own hint, «not running now» among them)
    const locked = plan.locked.map((l) => ({ key: pk(l.key), why: (l.still ? stillWords(l.through) : throughWords(l.through)) + (l.key === 'everyone' ? evWords : '') + (isStopped(l.key) ? ` · ${words.notRunning}` : ''), door: { label: doorWords(), run: () => openWider && openWider(l.through) } }));
    const hintOf = new Map();
    for (const [k, sc] of Object.entries(plan.also)) hintOf.set(pk(k), alsoWords(sc) + (k === 'everyone' ? evWords : ''));
    for (const [k, sc] of Object.entries(plan.leftOut)) hintOf.set(pk(k), leftOutWords(sc));
    for (const k of plan.unread) hintOf.set(pk(k), t('unknown — its Task Groups could not be read'));   // row B-96a4: the fill answers the same until the folder is read
    // a stopped conversation the plan speaks of has its row too — «not running now» (its name as the row stored it)
    const spoken = [...plan.locked.map((l) => l.key), ...Object.keys(plan.also), ...Object.keys(plan.leftOut)];
    const stopped = [...new Set(spoken)].filter((k) => k.startsWith('conversation:') && !own.some((r) => r.key === pk(k)))
      .map((k) => ({ key: pk(k), kind: 'agent', id: k.slice(13), name: nameOfKey(k), hint: words.notRunning, groupIds: [], groupNames: [] }));
    const items = [...own, ...stopped].map((r) => (hintOf.has(r.key) ? { ...r, hint: [r.hint, hintOf.get(r.key)].filter(Boolean).join(' · ') } : r));
    nameNow = (k) => (k === EVERYONE_KEY ? t('Everyone') : (items.find((x) => String(x.key) === String(k)) || {}).name || String(k).replace(/^(agent|group):/, '').slice(0, 12));
    picker = principalPicker({ items: () => items, multi: true, selected: p.selected,
      placeholder: t('Search conversations and groups…'), label: t('Who may have it filled'), emptyText: t('No conversation is running'),
      everyone: { key: EVERYONE_KEY, name: t('Everyone'), hint: hintOf.get(EVERYONE_KEY) || t('every conversation on this instance, now and later') }, except: { selected: p.except, held: drawn.except, extra, kept: false }, locked });   // the Everyone row's own text: «also through» + its wider row's exceptions. `kept`: with no group picked nobody is left out by it, and no Save here takes it away: no line that offers to
    who.replaceChildren(el('div', 'vw-ak-sec', t('Who')), ...(mine && p.beside ? [nowLine(whoNow(drawn, nameNow))] : []), picker.el,
      ...(locked.length ? [el('div', 'vw-ak-hint vw-login-locked-note', t('Ticked and locked: a wider grant already lets them — change it at its own door.'))] : []));
  };
  draw();
  /** Read after a Save of this form's own that did not go through: `could` = the lists that stand by its writes alone (the one before the write that failed, and that one written); `elsewhere`: it was
   *  refused as changed elsewhere, which holds till what stands has been read → 'changed': by somebody else (said, the Save ends) · 'drawn': by this form alone, on what stands now · 'stands': what stands is what this form holds (an answer was lost on its way; `landed` says whether it is on the disk) · null: the row could not be read (`unread`
   *  says why). A locked vault lists no login: that is not «nobody may», and neither is a login that is gone, nor a row the hub could not read. `half`: one of its own writes did not reach the disk and a half of it stands
   *  (B-574d): the words are that half's */
  const readAgain = async (since, half = false) => {
    const d = await fetchJson('/api/vault/web-logins'), here = !!d && !d.error && Array.isArray(d.entries), e = here ? d.entries.find((x) => x.name === name) : null, dark = here && d.entries.some((x) => (x.grants || []).some((g) => g.resource === resource && g.unknown));
    if (!here || d.state === 'locked' || (!e && !(scope !== 'this-account' && d.entries.some((x) => (x.grants || []).some((g) => g.resource === resource)))) || dark) { unread = !here ? d || {} : { code: d.state === 'locked' ? 'vault_locked' : dark ? 'unknown_shape' : 'not_found' }; return null; }
    const now = readOf(d), mine = picks(), before = picker, seen = seenAgain(drawn, sent, mine, now.pick);
    if (half) could.push(now.pick);   // (what a half of its own write left)
    const theirs = elsewhere || !could.some(seen.as);
    unread = null; elsewhere = false; sent = []; could = []; data = d; if (e && scope !== 'any-site') byWhat = e.byWhat || {};
    if (half) changed.node.hidden = true;
    if (seen.same) { base = now.row.stamp || ''; return 'stands'; }
    if (!theirs && (now.row.stamp || '') === (stored.stamp || '')) return 'drawn';   // nothing of it went in: the form is of what stands as it is
    if (theirs && changed.left()) return 'changed';   // (its own is drawn though the form was closed: the plan of a Save still on its way is made against what stands)
    draw(); start = stateOf(); draw(seen.read, mine, before); refusal.hidden = doorB.hidden = true; if (theirs) changed.say(since);
    return theirs ? 'changed' : 'drawn';
  };
  const refusal = el('div', 'vw-ak-hint vw-login-refusal'); refusal.hidden = true;
  const doorB = el('button', 'vw-btn vw-login-refusal-door'); doorB.type = 'button'; doorB.hidden = true;
  body.append(refusal, doorB);
  const f = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel'));
  const save = el('button', 'btn-create vw-login-save', t('Save'));
  cancel.type = save.type = 'button';
  cancel.onclick = () => close();
  /** what stands is what the form holds: its last write once more over that, for only an answer says that it is on the disk (B-574d: a write that finds nothing to change is held for the row that is on its way) → null, or why not */
  const landed = async () => { const r = last ? await last() : { ok: true }; return r && r.ok ? null : r || {}; };
  const doSave = oneSave(async (since) => {
    save.disabled = true;
    try {
      const again = unread ? await readAgain(since) : null; let bad = unread;   // what stands first: this Save's plan is made against it
      if (again === 'changed') { refresh?.(); return false; }
      if (again === 'stands') bad = await landed();
      const exNow = picker.except({ held: drawn.except });
      const picked = pickToRow(picker.knownRows(), picker.selected(), exNow, { held: exNow });
      const plan = bad || again === 'stands' ? { grant: [], ungrant: [] } : savePlan(stored, picked);
      if (plan.grant.length || plan.ungrant.length) sent = [picks()];
      let stood = drawn; const took = (r, write) => { const next = writtenOn(stood, write); if (r && r.ok) { could = [stood = next]; return r; } bad = r || {}; could = [stood, next]; return null; };
      for (const g of plan.grant) { last = () => post('/api/vault/web-logins/grants', { name, scope, subject: g.subject, ...(g.except ? { except: g.except } : {}), base }); const r = took(await last(), g); if (!r) break; if (typeof r.stamp === 'string') base = r.stamp; }   // each answer brings the stamp the next one is written over
      if (!bad) for (const k of plan.ungrant) { last = () => post('/api/vault/web-logins/ungrant', { resource, principal: k }); if (!took(await last(), { principal: k })) break; }
      // a part of it may have gone in, or all of it and its answer was lost: what stands is read, and the next Save is over that
      if (bad && !unread) { elsewhere = bad.code === LIST_CHANGED; const then = await readAgain(since, halfStands(bad)); if (then === 'changed') { refresh?.(); return false; } if (then === 'stands') bad = await landed(); else if (unread && unread.code) bad = unread; }   // (locked by now: that is what the person can do something about)
      if (bad) { const w = refusalOf(bad); if (!live()) showToast(w.text, { type: 'error' }); refusal.textContent = w.text; refusal.hidden = false; doorB.hidden = !w.door; if (w.door) { doorB.textContent = w.door.label; doorB.onclick = w.door.run; } refresh?.(); return false; }
      start = stateOf();
      showToast(t('Saved'));
      close();
      refresh?.();
      return true;
    } finally { save.disabled = false; }
  }, () => [who]);
  save.onclick = onePress(doSave);
  f.append(cancel, save);
  body.parentNode.append(f);
  start = stateOf();
  return { close };
}

/** WHAT THE LOGIN HOLDS besides its secret (the owner 2026-11-17: «这里也无法显示除了密码之外的信息，比如绑定了哪个两步验证码»;
 *  主开发 20:28Z) — the bound two-step code FIRST, by name or «none», with its door (`onTotp(entry)` — change or unbind it); then the
 *  slots it keeps, named as kept, with when. Names and times only — never a value, a seed or a code. */
export function heldBlock(entry, { onTotp = null } = {}) {
  const held = heldFacts(entry);
  const box = el('div', 'vw-login-held');
  const otp = el('div', 'vw-login-held-otp');
  otp.append(el('span', 'vw-login-held-otp-name', held.totpName ? t('Two-step code: {name}', { name: held.totpName }) : t('Two-step code: none')));
  if (typeof onTotp === 'function') {
    const b = el('button', 'vw-ak-door vw-login-held-otp-door', held.totpName ? t('Change…') : t('Bind…'));
    b.type = 'button';
    b.title = held.totpName ? t('Change or unbind the two-step code this login uses') : t('Bind one of this vault\'s two-step codes to this login');
    b.onclick = () => onTotp(entry);
    otp.append(b);
  }
  box.append(otp);
  if (held.hasPrevious) box.append(el('div', 'vw-login-held-kept', held.previousReplacedAt ? t('Previous password kept — replaced {ago}', { ago: agoText(held.previousReplacedAt) }) : t('Previous password kept')));
  if (held.pending) box.append(el('div', 'vw-login-held-kept', held.pendingCreatedAt ? t('Pending password kept — made {ago}', { ago: agoText(held.pendingCreatedAt) }) : t('Pending password kept')));
  return box;
}
/** The row's `held` (src/lib/vault-login-row.js loginExtras draws it FIRST): the block with the two-step door. */
export function loginHeld(entry, data, { refresh } = {}) {
  return heldBlock(entry, { onTotp: (e) => showLoginTotpDialog(e, { refresh }) });
}

/** The two-step code a login uses — bound to one this vault holds, or none (POST /api/vault/web-logins/totp). The list is the vault's
 *  two-step codes BY NAME (GET /api/vault/totp); a name bound but gone from the vault stays listed as itself until it is changed.
 *  `onSaved(name)` = the caller redraws what it shows ('' = unbound). */
export function showLoginTotpDialog(entry, { refresh, onSaved } = {}) {
  const login = entry.user ? `${entry.user} · ${siteOf(entry.origin)}` : entry.name;
  const bound = heldFacts(entry).totpName;
  const sel = el('select', 'vw-login-totp-select');
  let start = null;
  // THE KEY IS THE LOGIN — one login, one binding
  // not the subject: entry.user — the title's words for the login the key names
  // not the subject: entry.origin — the title's words for the login the key names
  // not the subject: entry.totpName — the name bound now (where the choice starts)
  const { body, close, raised, ready } = createModalShell({ id: 'vault-login-totp', kind: 'form', key: entry.name, title: t('The two-step code «{login}» uses', { login }), dialogClass: 'vault-dialog-box vw-ak-dialog vw-login-totp-dialog', escapeToClose: true,
    unsaved: { isDirty: () => start !== null && sel.value !== start, save: () => doSave() } });
  if (raised) return null;
  body.append(el('div', 'vw-ak-hint', t('VibeSpace types its code only on this login\'s site, into the field an agent names — no agent is ever shown the code or its seed.')));
  const none = el('option', null, t('None — no two-step code'));
  none.value = '';
  sel.append(none);
  const label = el('label', 'vault-secret-field');
  label.append(el('span', 'vault-secret-label', t('Two-step code')), sel);
  const empty = el('div', 'vw-ak-hint vw-login-totp-empty', t('This vault holds no two-step code yet — add one with Add… ▸ Two-step code…, then bind it here.'));
  empty.hidden = true;
  const refusal = el('div', 'vw-ak-hint vw-login-refusal'); refusal.hidden = true;
  const doorB = el('button', 'vw-btn vw-login-refusal-door'); doorB.type = 'button'; doorB.hidden = true;
  body.append(label, empty, refusal, doorB);
  const f = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel'));
  const save = el('button', 'btn-create vw-login-totp-save', t('Save'));
  cancel.type = save.type = 'button';
  cancel.onclick = () => close();
  save.disabled = true;
  let busy = false;
  async function doSave() {
    if (busy) return false;
    busy = true; save.disabled = true;
    try {
      const want = sel.value;
      const r = await post('/api/vault/web-logins/totp', { name: entry.name, totpName: want || null });
      if (!r || !r.ok) { const w = refusalOf(r || {}); refusal.textContent = w.text; refusal.hidden = false; doorB.hidden = !w.door; if (w.door) { doorB.textContent = w.door.label; doorB.onclick = w.door.run; } return false; }
      start = want;
      showToast(want ? t('Two-step code bound: {name}', { name: want }) : t('Two-step code unbound'));
      close();
      onSaved?.(want);
      refresh?.();
      return true;
    } finally { busy = false; save.disabled = false; }
  }
  save.onclick = () => { doSave(); };
  f.append(cancel, save);
  body.parentNode.append(f);
  // the vault's codes are read once it OPENS (a keyed form may wait behind the open one's ask; null = the person kept that one)
  ready.then((shell) => (shell ? loadTotp() : undefined)).then((d) => {
    if (d === undefined) return;
    const names = ((d && d.entries) || []).map((x) => String((x && x.name) || '')).filter(Boolean);
    for (const n of names) { const o = el('option', null, n); o.value = n; sel.append(o); }
    if (bound && !names.includes(bound)) { const o = el('option', null, t('{name} (not in this vault any more)', { name: bound })); o.value = bound; sel.append(o); }
    sel.value = bound || '';
    empty.hidden = names.length > 0;
    start = sel.value;
    save.disabled = false;
  }).catch(() => { sel.value = bound || ''; start = sel.value; save.disabled = false; });
  return { close };
}

/** The top of a login's 用于… dialog — the login itself: its user name, its site, what it holds (the two-step code first, with its door). */
function loginHead(entry, { refresh } = {}) {
  const head = el('div', 'vw-login-head');
  const draw = (e) => {
    head.replaceChildren(el('div', 'vw-login-head-id', t('User name: {name}', { name: e.user || '' })), el('div', 'vw-login-head-id', t('Site: {site}', { site: siteOf(e.origin) })),
      heldBlock(e, { onTotp: (x) => showLoginTotpDialog(x, { refresh, onSaved: (name) => draw({ ...x, totpName: name || undefined }) }) }));
  };
  draw(entry);
  return head;
}

/** 用于… — who may have THIS login filled (its own row, `origin#user`). */
export function showLoginGrantPicker(entry, data, { refresh } = {}) {
  const login = entry.user ? `${entry.user} · ${siteOf(entry.origin)}` : entry.name;
  return grantDialog({ id: 'vault-login-grant', scope: 'this-account', resource: `${entry.origin}#${entry.user}`, name: entry.name,
    title: t('Who may have «{login}» filled', { login }), head: loginHead(entry, { refresh }),
    consequence: t('These conversations can sign in as you with this account, on this site only.') + ' ' + FENCE(),
    data, byWhat: entry.byWhat || {}, refresh,
    openWider: (scope) => (scope === 'any-site' ? showAnySiteDialog(data, { refresh }) : showAnyAccountDialog(data, { refresh, site: entry.origin })) });
}

/** «任何网站…» — who may have ANY saved web login filled, on every site (the star row, `*`). */
export function showAnySiteDialog(data, { refresh } = {}) {
  const entries = (data && data.entries) || [];
  if (!entries.length) { showToast(t('No web login is saved yet')); return null; }
  return grantDialog({ id: 'vault-login-grant-any-site', scope: 'any-site', resource: '*', name: entries[0].name,
    title: t('Who may have ANY web login filled — on every site'),
    consequence: t('Every web login this vault holds, on every site — the ones added later too. Grant this only to conversations you would trust with all of them.') + ' ' + FENCE(),
    data, byWhat: {}, refresh, openWider: null });
}

/** «某个网站的任何账号…» — the site chosen from the sites the vault holds (a site per dialog), then who may have any account of it
 *  filled (`origin#*`) — which also lets an agent register a NEW account there through the vault. */
export function showAnyAccountDialog(data, { refresh, site = null } = {}) {
  const entries = (data && data.entries) || [];
  const sites = sitesOf(entries);
  const openFor = (origin) => {
    const of = entries.filter((e) => e.origin === origin);
    if (!of.length) return null;
    const byWhat = of[0].byWhat || {};   // the login's whole «by what»: drawPlan reads this row's scope and the wider one
    return grantDialog({ id: 'vault-login-grant-any-account', scope: 'any-account', resource: `${origin}#*`, name: of[0].name,
      title: t('Who may have any account of {site} filled', { site: siteOf(origin) }),
      consequence: t('Any login this vault holds for {site} — the ones added later too — and an agent may register a NEW account there through the vault.', { site: siteOf(origin) }) + ' ' + FENCE(),
      data, byWhat, refresh, openWider: (scope) => (scope === 'any-site' ? showAnySiteDialog(data, { refresh }) : null) });
  };
  if (site && sites.includes(site)) return openFor(site);
  if (sites.length === 1) return openFor(sites[0]);
  if (!sites.length) { showToast(t('No web login is saved yet')); return null; }
  // the site first — one site, one dialog: a list of the vault's sites, each with how many accounts it holds and whether a grant stands
  // its subject: the sites the vault holds (the chooser's one input)
  const { body, close, raised } = createModalShell({ id: 'vault-login-site-pick', kind: 'form', key: sites.join(' '), title: t('Any account on which site?'), dialogClass: 'vault-dialog-box vw-ak-dialog vw-login-site-pick', escapeToClose: true });
  if (raised) return null;
  const held = new Set(wideSummary(entries).anyAccountSites);
  body.append(el('div', 'vw-ak-hint', t('Choose the site; its own dialog then says who may have any of its accounts filled.')));
  for (const s of sites) {
    const n = entries.filter((e) => e.origin === s).length;
    const b = el('button', 'vw-btn vw-login-site');
    b.type = 'button';
    b.append(el('span', 'vw-login-site-name', siteOf(s)), el('span', 'vw-login-site-n', t('{n} account(s)', { n })));
    if (held.has(s)) b.append(el('span', 'vw-login-site-held', t('granted')));
    b.onclick = () => { close(); openFor(s); };
    body.append(b);
  }
  const f = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel')); cancel.type = 'button'; cancel.onclick = () => close();
  f.append(cancel); body.parentNode.append(f);
  return { close };
}

/** The «Web logins» header's wider doors and their one line — what the wider rows hold (the star row: who; the site rows: which sites).
 *  `getData()` = the window's current logins facts. → { el, update() }. */
export function wideHeaderDoors(getData, { refresh } = {}) {
  const box = el('span', 'vw-login-wide');
  const line = el('span', 'vw-login-wide-line');
  const anySite = el('button', 'vw-btn vw-login-wide-any-site', t('Any site…'));
  const anyAccount = el('button', 'vw-btn vw-login-wide-any-account', t('Any account on a site…'));
  anySite.type = anyAccount.type = 'button';
  anySite.title = t('Who may have ANY web login filled — on every site');
  anyAccount.title = t('Who may have any account of one site filled');
  anySite.onclick = () => showAnySiteDialog(getData(), { refresh });
  anyAccount.onclick = () => showAnyAccountDialog(getData(), { refresh });
  box.append(line, anySite, anyAccount);
  const nameOf = (p, subjects) => {
    const k = principalKeyOf(p);
    if (k === 'everyone') return t('Everyone');
    const roster = rosterFromSubjects(subjects || {});
    const hit = roster.find((r) => (k.startsWith('group:') ? r.key === k : r.key === `agent:${k.slice(13)}`));
    return hit ? hit.name : (p.name || k.replace(/^(group|conversation):/, '').slice(0, 8));
  };
  const update = () => {
    const d = getData() || {};
    const s = wideSummary(d.entries || []);
    const parts = [];
    if (s.anySite.length) parts.push(t('Any site: {who}', { who: s.anySite.map((p) => nameOf(p, d.subjects)).join(', ') }));
    if (s.anyAccountSites.length) parts.push(t('Any account on: {sites}', { sites: s.anyAccountSites.map(siteOf).join(', ') }));
    line.textContent = parts.join(' · ');
    line.hidden = !parts.length;
  };
  update();
  return { el: box, update };
}
