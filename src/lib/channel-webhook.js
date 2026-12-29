// THE WEBHOOK CHANNEL — THE OWNER'S SURFACE (lane webhook-l2-ui, docs/design-webhook.zh.md §12 L2): the section's
// "New path…" wizard, the caller panel (register = the token shown ONCE, HMAC by default, rotate / revoke, delivery)
// and "Send a message…" (one proposal per picked caller, through the agents' `compose --caller` door). Every owner
// action toasts its outcome; no native dialogs; the words and models are DOM-free in webhook-view.js.
//
// THE TOKEN LAW (§9): a register / rotate answer's token goes to showTokenOnce and NOWHERE else — no list row, no
// module state, no re-render; closing that dialog drops the last reference (test-webhook-ui's census + RED control).
// THE CODE LAW (lane webhook-pair-join, B-5ee0): the same for a pairing code — the pair-code answer's code goes to
// showPairCodeOnce alone; a pasted code lives in the join box alone (no module state; closing empties it).
import { fetchJson, showToast, createModalShell, freshKey, showConfirmDialog, copyText } from './utils.js';
import { t } from './i18n.js';
import { needLine, needDoorButton, settingsDoor } from './need-line.js'; // lane ui-needs-a-button (channels-groups-outbox-10)
import { icon, el, btn } from './channel-chrome.js';
import { routeErrorText } from './channel-words.js';
import * as V from './webhook-view.js';
import { attachDictation, voiceField } from './voice-input.js'; // lane voice-everywhere: the microphone on every message box
import { follow, layRows, settle } from './person-input.js';

const JSON_HDR = { 'Content-Type': 'application/json' };
const BASE = '/api/channels/webhook/paths';
const enc = encodeURIComponent;
const post = (url, body) => fetchJson(url, { method: 'POST', headers: JSON_HDR, body: JSON.stringify(body || {}) });
/** a refusal in the server's own words (the validator's detail), else the code worded — a held file's in the page's words */
const why = (r) => V.heldWords(r) || (r && r.error) || routeErrorText(r);
const hookUrl = (slug) => `${location.origin}/hook/${slug}`;

function whInput(value = '', placeholder = '', type = 'text') {
  const i = el('input', 'chan-opt-input'); i.type = type; i.value = String(value); i.placeholder = placeholder;
  i.autocapitalize = 'off'; i.spellcheck = false; return i;
}
function field(label, ctl, note = null) { const f = el('div', 'chan-wh-field'); f.append(el('div', 'chan-opt-label', label), ctl); if (note) f.appendChild(note); return f; }
function whSelect(opts, value) {
  const s = el('select', 'chan-opt-input');
  for (const o of opts) { const op = el('option', '', o.label); op.value = o.value; op.selected = o.value === value; s.appendChild(op); }
  return s;
}
function whNote(text, warn = false) { return el('div', 'chan-flow-note' + (warn ? ' chan-warn' : ''), text); }
function footer(m, ...buttons) { const f = el('div', 'dialog-footer'); f.append(...buttons); m.dialog.appendChild(f); return f; }
/** The address with Copy — the wizard's last step and the caller panel's head. */
function urlRow(slug) {
  const r = el('div', 'chan-wh-url');
  const code = el('code', 'chan-wh-url-text', hookUrl(slug));
  code.dataset.whUrl = slug;
  const c = btn(t('Copy'), () => copyText(hookUrl(slug)).then(() => showToast(t('Address copied'))), 'chan-wh-copy');
  c.prepend(icon('copy', 11));
  r.append(code, c);
  return r;
}
const deliveryOpts = () => [{ value: 'none', label: t('No replies') }, { value: 'reply-url', label: t('POST replies to a URL') }, { value: 'poll', label: t('It fetches replies (poll)') }];
/** the delivery choice + its URL field (shown only for reply-url) — `.value()` = the wire shape */
function deliveryPicker(d = { mode: 'none' }) {
  const box = el('div', 'chan-wh-delivery');
  const sel = whSelect(deliveryOpts(), d.mode || 'none');
  const url = whInput(d.replyUrl || '', 'https://example.com/hooks/vibespace', 'url');
  const sync = () => { url.style.display = sel.value === 'reply-url' ? '' : 'none'; };
  sel.onchange = sync; sync();
  box.append(sel, url);
  return { box, sel, url, value: () => (sel.value === 'reply-url' ? { mode: 'reply-url', replyUrl: url.value.trim() } : { mode: sel.value }) };
}

/** THE "New path…" WIZARD — slug (judged live by the server's own rule), name, the reply name, the mapping, declared
 *  facts, rate, allow-list (+ the proxy note), policy, wake budget; on create the address with Copy. */
export function showNewPathDialog(app, { adapterId = 'webhook' } = {}) {
  const m = createModalShell({ id: 'chan-wh-new', key: adapterId, title: t('New webhook path'), dialogClass: 'chan-wh-dialog', escapeToClose: true, kind: 'form' });
  if (m.raised) return null;   // raised: the same subject's form, as it was
  m.dialog.dataset.whWizard = '1';
  const slug = whInput('', 'deploys'); slug.dataset.whSlug = '1';
  const slugNote = whNote('', true); slugNote.dataset.whSlugNote = '1';
  const at = el('div', 'chan-flow-note chan-wh-at');
  const title = whInput('', t('e.g. CI deploys'));
  const replyName = whInput('', 'VibeSpace');
  const textPath = whInput('', 'message'), senderKey = whInput('', 'sender.name'), titleKey = whInput('', 'title');
  const facts = [];
  const factsBox = el('div', 'chan-wh-facts');
  const drawFacts = () => {
    factsBox.textContent = '';
    facts.forEach((f, i) => {
      const r = el('div', 'chan-wh-fact');
      const k = whInput(f.key, t('key, e.g. event')), p = whInput(f.path, t('JSON path, e.g. event.type'));
      k.oninput = () => { f.key = k.value.trim(); }; p.oninput = () => { f.path = p.value.trim(); };
      const x = el('button', 'icon-btn'); x.type = 'button'; x.title = t('Remove'); x.setAttribute('aria-label', t('Remove')); x.appendChild(icon('close', 11));
      x.onclick = () => { facts.splice(i, 1); drawFacts(); };
      r.append(k, p, x); factsBox.appendChild(r);
    });
  };
  const addFact = btn(t('Add a fact'), () => { facts.push({ key: '', path: '' }); drawFacts(); }, 'chan-wh-add');
  addFact.prepend(icon('plus', 11));
  const rate = whInput(V.RATE_DEFAULT, '', 'number'); rate.min = '1'; rate.max = '600';
  const wakes = whInput(V.WAKES_DEFAULT, '', 'number'); wakes.min = '1'; wakes.max = '60';
  const ipAllow = whInput('', '203.0.113.7, 198.51.100.0/24');
  const policy = whSelect([{ value: 'direct', label: t('Direct — replies go out at once') }, { value: 'review', label: t('Review — replies wait for your approval') }], 'direct');
  const slugNow = () => {
    const v = slug.value.trim();
    const w = v ? V.slugText(v) : null;
    slugNote.textContent = w || ''; slugNote.style.display = w ? '' : 'none';
    at.textContent = v && !w ? t('Its address: {url}', { url: hookUrl(v) }) : '';
    return !w && !!v;
  };
  slug.oninput = slugNow; slugNow();
  m.body.append(
    field(t('Path name (its address)'), slug, slugNote), at,
    field(t('Title'), title),
    field(t('Replies are signed from'), replyName, whNote(t('Blank = VibeSpace. A caller never sees which agent wrote a reply.'))),
    el('div', 'chan-q', t('Reading a call')),
    field(t('Message text at'), textPath, whNote(t('A JSON path into the call; blank = the whole body as a code block.'))),
    field(t('Sender at'), senderKey), field(t('Title at'), titleKey),
    field(t('Facts rules can match'), factsBox), addFact,
    el('div', 'chan-q', t('Limits')),
    field(t('Calls per minute, per caller'), rate),
    field(t('Wakes per hour for this path'), wakes, whNote(t('Each wake is a billed agent turn; past this the path waits for the next hour.'))),
    field(t('Only from these addresses'), ipAllow, needLine({ words: t('Blank accepts any address. Behind a reverse proxy, set the proxy first — until then every call comes from its address.'), tone: 'info', cls: 'chan-flow-note', doors: [settingsDoor(app, 'webhook.trustProxyHops', { label: t('Proxy setting…'), kind: 'secondary' })] })),
    field(t('Sending policy'), policy),
  );
  const create = btn(t('Create path'), null, 'mounts-btn-primary');
  create.dataset.whCreate = '1';
  create.onclick = async () => {
    if (!slugNow()) { slug.focus(); return; }
    const s = slug.value.trim();
    const body = { slug: s, title: title.value.trim() || s, rateLimit: Number(rate.value), wakesPerHour: Number(wakes.value),
      ipAllow: ipAllow.value.split(',').map((x) => x.trim()).filter(Boolean), facts: facts.filter((f) => f.key || f.path) };
    for (const [k, inp] of [['replyName', replyName], ['textPath', textPath], ['senderKey', senderKey], ['titleKey', titleKey]]) if (inp.value.trim()) body[k] = inp.value.trim();
    create.disabled = true;
    const r = await post(BASE, body);
    create.disabled = false;
    if (!r || !r.ok) { showToast(t('Path not created: {why}', { why: why(r) }), { type: 'error' }); return; }
    if (policy.value === 'review') {
      const p = await fetchJson(`/api/channels/${enc(adapterId)}/${enc(s)}/policy`, { method: 'PUT', headers: JSON_HDR, body: JSON.stringify({ mode: 'review' }) });
      if (!p || p.error) showToast(t('Path created, but its policy was not saved: {why}', { why: why(p) }), { type: 'warn' });
    }
    showToast(t('Path {slug} created', { slug: s }));
    // THE LAST STEP: the address with Copy, and the next act (a path takes no call until it has a caller)
    m.body.textContent = '';
    m.body.append(whNote(t('Path {slug} is ready. It takes calls once a caller is registered.', { slug: s })), urlRow(s));
    f.textContent = '';
    const reg = btn(t('Register a caller…'), () => { m.close(); showCallersDialog(app, s, { adapterId, title: body.title, register: true }); }, 'mounts-btn-primary');
    f.append(btn(t('Done'), () => m.close()), reg);
  };
  const f = footer(m, btn(t('Cancel'), () => m.close()), create);
  setTimeout(() => slug.focus(), 0);
}

/** THE TOKEN, SHOWN ONCE (§9) — with Copy and how to use it; the ONLY place a token is ever drawn. Closing drops it. */
export function showTokenOnce({ caller, token, rotated = false }) {
  let secret = String(token || '');
  const name = (caller && caller.name) || '';
  const m = createModalShell({ id: 'chan-wh-token', key: freshKey('token'), title: rotated ? t('New token for {name}', { name }) : t('Token for {name}', { name }), dialogClass: 'chan-wh-dialog', closeOnBackdrop: false, escapeToClose: true,
    onClose: () => { secret = ''; }, kind: 'form' });
  if (m.raised) return;   // raised: the same subject's form, as it was
  m.dialog.dataset.whTokenOnce = '1';
  m.body.appendChild(whNote(t('Shown once — rotate to get a new one.'), true));
  const code = el('code', 'chan-wh-token', secret);
  code.dataset.whToken = '1';
  const copy = btn(t('Copy'), () => copyText(secret).then(() => showToast(t('Token copied'))), 'chan-wh-copy');
  copy.prepend(icon('copy', 11));
  const r = el('div', 'chan-wh-url'); r.append(code, copy);
  m.body.appendChild(r);
  // verify r1 #3: a Bearer caller's limits are SAID where its holder is handed the token
  if (caller && caller.auth === 'bearer') for (const w of V.bearerLimitsText({ t })) m.body.appendChild(whNote(w, true));
  m.body.appendChild(whNote(caller && caller.auth === 'bearer'
    ? t('Send it on each call as Authorization: Bearer <token>.')
    : t('Sign each call: X-Webhook-Caller {id}, X-Webhook-Timestamp (Unix seconds) and X-Webhook-Signature v1=HMAC-SHA256(token, timestamp + ".POST./hook/<path>." + body).', { id: (caller && caller.id) || '' })));
  footer(m, btn(t('Done'), () => m.close(), 'mounts-btn-primary'));
}

/** THE CALLER PANEL of one path: the list (keyed by caller id, patched in place — another client's register lands
 *  live), Register a caller (HMAC by default), Rotate / Revoke (each confirmed), the delivery editor. */
export function showCallersDialog(app, slug, { adapterId = 'webhook', title = '', register = false } = {}) {
  let off = null;
  // lane dialog-unsaved-guard: what is typed and not sent — an open Delivery… editor with a change, a caller's name in
  // Register — makes ✕ / Esc / the backdrop ask; Save there saves each of them (the first refusal keeps the dialog open)
  const edits = new Set();
  const m = createModalShell({ id: 'chan-wh-callers', key: slug, title: t('Callers of {path}', { path: title || slug }), dialogClass: 'chan-wh-dialog', escapeToClose: true, onClose: () => { if (off) off(); off = null; },
    unsaved: {
      isDirty: () => [...edits].some((x) => x.dirty()),
      save: async () => { for (const x of [...edits]) if (x.dirty()) { const r = await x.save(); if (r !== true) return r || false; } return true; },
    }, kind: 'form' });
  if (m.raised) return null;   // raised: the same subject's form, as it was
  m.dialog.dataset.whCallersDialog = slug;
  m.body.appendChild(urlRow(slug));
  const list = el('div', 'chan-wh-list');
  list.dataset.whCallers = slug;
  m.body.appendChild(list);
  const rows = new Map();
  let callers = [], asked = 0, drawn = 0;   // the asks counted; the newest answer drawn
  async function load() {
    const mine = ++asked, r = await fetchJson(BASE);
    if (mine < drawn) return;   // a newer answer is drawn already (one only asked for draws nothing yet: calls that come faster than the answers would keep a dialog just opened empty)
    // r3145: a held list is said IN PLACE (the list's own place), once — never «No caller yet»
    const hw = V.heldWords(r); if (hw || (r && r.ok)) drawn = mine;
    list.querySelector('.chan-wh-held')?.remove();
    if (hw) { const n = whNote(hw, true); n.classList.add('chan-wh-held'); list.prepend(n); return; }
    if (!r || !r.ok) { showToast(t('Could not read the callers: {why}', { why: why(r) }), { type: 'error' }); return; }
    const p = (r.paths || []).find((x) => x.hookUrl === `/hook/${slug}`);
    callers = p ? p.callers || [] : [];
    draw();
    const tw = V.tornWords(r.torn);   // r3145: a torn lift of this run — said in place, above the list it emptied
    if (tw) { const n = whNote(tw, true); n.classList.add('chan-wh-held'); list.prepend(n); }
  }
  function draw() {
    const seen = new Set();
    if (!callers.length) { if (!list.querySelector('.chan-wh-empty')) list.prepend(whNote(t('No caller yet — register one to give a system its token.'))); list.firstChild.classList.add('chan-wh-empty'); }
    else list.querySelector('.chan-wh-empty')?.remove();
    for (const c of callers) {
      const v = V.callerRow(c);
      seen.add(v.id);
      const row = rows.get(v.id);
      if (row && row.revoked === v.revoked) row.draw(v); else rows.set(v.id, callerEl(v));   // a row is made once: each call of that caller moves its «last call», and an open Delivery… stands (row B-b4ff)
    }
    for (const id of [...rows.keys()]) if (!seen.has(id)) rows.delete(id);
    layRows(list, [...[...list.children].filter((n) => !n.dataset.whCaller), ...callers.map((c) => rows.get(String(c.id)).el)]);
  }
  /** one caller's row, made once → { el, revoked, draw(v) } */
  function callerEl(v) {
    const r = el('div', 'chan-wh-caller' + (v.revoked ? ' chan-wh-revoked' : ''));
    r.dataset.whCaller = v.id;
    const head = el('div', 'chan-wh-caller-head'), name = el('b', 'chan-wh-caller-name', v.name), auth = el('span', 'chan-wh-chip', v.auth);
    head.append(icon('robot', 12), name, el('span', 'chan-wh-chip', v.id), auth);
    const delivery = el('div', 'chan-wh-caller-line', v.delivery), facts = el('div', 'chan-wh-caller-line chan-wh-dim', v.facts.join(' · '));
    r.append(head, delivery, facts);
    let editing = null;   // its Delivery… while it stands open
    const made = { el: r, revoked: v.revoked, draw: (now) => { v = now; name.textContent = v.name; auth.textContent = v.auth; delivery.textContent = v.delivery; facts.textContent = v.facts.join(' · '); editing?.follow(); } };
    if (v.revoked) return made;
    const acts = el('div', 'chan-wh-acts');
    const rot = btn(t('Rotate…'), async () => {
      if (!(await showConfirmDialog({ title: t('Rotate the token'), message: t('Rotate the token of {name}? Its old token stops working at once.', { name: v.name }), confirmText: t('Rotate'), danger: true }))) return;
      const a = await post(`${BASE}/${enc(slug)}/callers/${enc(v.id)}/rotate`, {});
      if (!a || !a.ok) { const ns = V.notSavedWords(a, { name: v.name, t }); showToast(ns || t('Not rotated: {why}', { why: why(a) }), { type: 'error' }); if (ns) load(); return; }   // r14486 M1: the true state (the old token stopped)
      showTokenOnce({ caller: a.caller, token: a.token, rotated: true });
      load();
    });
    rot.prepend(icon('refresh', 11)); rot.dataset.whRotate = v.id;
    const rev = btn(t('Revoke…'), async () => {
      if (!(await showConfirmDialog({ title: t('Revoke the caller'), message: t('Revoke {name}? Its calls are refused from now on; its messages stay.', { name: v.name }), confirmText: t('Revoke'), danger: true }))) return;
      const a = await post(`${BASE}/${enc(slug)}/callers/${enc(v.id)}/revoke`, {});
      if (!a || !a.ok) { const ns = V.notSavedWords(a, { name: v.name, t }); showToast(ns || t('Not revoked: {why}', { why: why(a) }), { type: 'error' }); if (ns) load(); return; }   // r14486 R2: refused here, not saved yet
      showToast(t('{name} revoked', { name: v.name }));
      load();
    });
    rev.prepend(icon('block', 11)); rev.dataset.whRevoke = v.id;
    const edit = btn(t('Delivery…'), () => {
      if (editing) return;
      const dp = deliveryPicker({ mode: v.mode, replyUrl: v.replyUrl }), stored = () => JSON.stringify(v.mode === 'reply-url' ? { mode: v.mode, replyUrl: v.replyUrl } : { mode: v.mode });
      let was = stored(); settle(dp.url);
      const ed = editing = {
        dirty: () => dp.box.isConnected && JSON.stringify(dp.value()) !== was,
        follow: () => { if (ed.dirty()) return; dp.sel.value = v.mode; follow(dp.url, v.replyUrl); dp.sel.onchange(); was = stored(); },   // nobody typed: another device's save is shown (an address typed and put aside for another choice stands in its box)
        save: async () => {
          const sent = dp.value(), a = await post(`${BASE}/${enc(slug)}/callers/${enc(v.id)}/delivery`, { delivery: sent });
          if (!a || !a.ok) { const w = t('Delivery not saved: {why}', { why: why(a) }); showToast(w, { type: 'error' }); return w; }
          was = JSON.stringify(sent); if (sent.replyUrl) settle(dp.url, sent.replyUrl);
          if (!ed.dirty()) { edits.delete(ed); dp.box.remove(); editing = null; }   // typed on meanwhile: it stands
          showToast(t('Delivery saved'));
          load();
          return true;
        },
      };
      edits.add(ed);
      const save = btn(t('Save'), () => { ed.save(); }, 'mounts-btn-primary');
      dp.box.appendChild(save);
      r.appendChild(dp.box);
    });
    edit.dataset.whDelivery = v.id;
    acts.append(edit, rot, rev);
    r.appendChild(acts);
    return made;
  }
  // REGISTER — folded under its button; the answer's token goes straight to showTokenOnce
  const form = el('div', 'chan-wh-register');
  form.dataset.whRegister = '1';
  const name = whInput('', t('e.g. CI deploy-bot'));
  const authSel = whSelect([{ value: 'hmac', label: t('HMAC-signed (recommended)') }, { value: 'bearer', label: t('Bearer token') }], V.AUTH_MODES[0]);
  const dp = deliveryPicker();
  const registerCaller = async () => {
    if (!name.value.trim()) { name.focus(); return false; }
    go.disabled = true;
    const a = await post(`${BASE}/${enc(slug)}/callers`, { name: name.value.trim(), auth: authSel.value, delivery: dp.value() });
    go.disabled = false;
    if (!a || !a.ok) { const w = t('Caller not registered: {why}', { why: why(a) }); showToast(w, { type: 'error' }); return w; }
    name.value = '';
    form.style.display = 'none';
    showTokenOnce({ caller: a.caller, token: a.token });
    load();
    return true;
  };
  const go = btn(t('Register'), () => { registerCaller(); }, 'mounts-btn-primary');
  edits.add({ dirty: () => form.style.display !== 'none' && !!name.value.trim(), save: registerCaller });
  // verify r1 #3: the Bearer limits beside the picker, shown while Bearer is picked
  const bearerNote = whNote(V.bearerLimitsText({ t }).join(' '), true);
  bearerNote.dataset.whBearerLimits = '1';
  bearerNote.hidden = authSel.value !== 'bearer';
  authSel.addEventListener('change', () => { bearerNote.hidden = authSel.value !== 'bearer'; });
  form.append(field(t('Name'), name), field(t('Signing'), authSel, bearerNote), field(t('Replies'), dp.box), go);
  form.style.display = register ? '' : 'none';
  const open = btn(t('Register a caller'), () => { form.style.display = ''; name.focus(); }, 'chan-wh-add');
  open.prepend(icon('plus', 11));
  // lane webhook-pair-join: THE MINT DOOR — another VibeSpace becomes a `peer` caller of this path
  const pair = btn(t('Pair with another VibeSpace…'), () => mintPairCode(slug, title), 'chan-wh-add');
  pair.prepend(icon('link', 11)); pair.dataset.whPairOpen = slug;
  const doors = el('div', 'chan-wh-acts'); doors.append(open, pair);
  m.body.append(doors, form);
  footer(m, btn(t('Close'), () => m.close()));
  // MULTI-CLIENT: a broadcast naming this path (a caller registered / rotated / revoked on another client) re-reads it
  const key = `${adapterId}/${slug}`;
  off = app && app.ws && typeof app.ws.onGlobal === 'function'
    ? app.ws.onGlobal((msg) => { if (msg && msg.type === 'channels-updated' && (!msg.partial || (Array.isArray(msg.changedKeys) && msg.changedKeys.includes(key)))) load(); }) : null;
  load();
  if (register) m.ready.then((s) => { if (s) setTimeout(() => name.focus(), 0); });   // once it opens (r4: a queued form waits behind the open one's ask)
}

/** lane webhook-pair-join (B-5ee0; the owner via 主开发 2026-10-14: "a code that can only come from curl is no door"): the
 *  server mints ONE code (10 min, single use) — its answer goes to showPairCodeOnce and nowhere else (THE CODE LAW). */
async function mintPairCode(slug, title = '') {
  const a = await post(`${BASE}/${enc(slug)}/pair-code`, {});
  if (!a || !a.ok) { showToast(t('No code: {why}', { why: V.mintWhyText(a, { t }) }), { type: 'error' }); return; }
  showPairCodeOnce({ code: a.code, expiresAt: a.expiresAt, path: title || slug });
}
/** THE PAIRING CODE, SHOWN ONCE — Copy, where to paste it, its clock; at the deadline the box says so and drops the code;
 *  closing drops it too. */
export function showPairCodeOnce({ code, expiresAt, path = '' }) {
  let secret = String(code || ''), tick = null;
  const m = createModalShell({ id: 'chan-wh-paircode', key: freshKey('code'), title: t('Pairing code for {path}', { path }), dialogClass: 'chan-wh-dialog', closeOnBackdrop: false, escapeToClose: true,
    onClose: () => { secret = ''; if (tick) clearInterval(tick); tick = null; }, kind: 'form' });
  if (m.raised) return;   // raised: the same subject's form, as it was
  m.dialog.dataset.whPairCodeOnce = '1';
  m.body.appendChild(whNote(t('Shown once — paste it on the other VibeSpace: Channels → Webhook ⋯ → Join with a pairing code…'), true));
  const shown = el('code', 'chan-wh-token', secret);
  shown.dataset.whPairCode = '1';
  const copy = btn(t('Copy'), () => { if (secret) copyText(secret).then(() => showToast(t('Code copied'))); }, 'chan-wh-copy');
  copy.prepend(icon('copy', 11));
  const r = el('div', 'chan-wh-url'); r.append(shown, copy);
  m.body.appendChild(r);
  const clock = whNote('');
  clock.dataset.whPairClock = 'running';
  m.body.appendChild(clock);
  m.body.appendChild(whNote(t('Anyone holding this code can pair with this path — send it only to the other VibeSpace\'s owner.')));
  const draw = () => {
    const w = V.codeClockText(expiresAt, { t });
    if (w) { clock.textContent = w; return; }
    secret = ''; shown.textContent = '—'; copy.disabled = true;
    clock.textContent = t('Expired — make a new code'); clock.classList.add('chan-warn'); clock.dataset.whPairClock = 'expired';
    if (tick) clearInterval(tick); tick = null;
  };
  draw();
  if (secret) tick = setInterval(draw, 1000);
  footer(m, btn(t('Done'), () => m.close(), 'mounts-btn-primary'));
}

/** THE JOIN BOX (lane webhook-pair-join, B-5ee0 a) — the Webhook section's "Join with a pairing code…": paste the code
 *  another VibeSpace's owner gave you. The server reads it as it lands (`check: true`: who offers it, their path, the path
 *  here — nothing posted); Pair runs the same join route; every refusal is said BY NAME (webhook-view.js words it). */
export function showJoinDialog(app) {
  let seq = 0, ck = null, slugTouched = false, timer = null;
  const box = el('textarea', 'chan-opt-input chan-wh-paste');
  box.rows = 3; box.spellcheck = false; box.autocapitalize = 'off'; box.placeholder = 'vswp_…'; box.setAttribute('autocomplete', 'off');
  box.dataset.whJoinCode = '1'; box.dataset.noDictation = '1'; // a pairing code is a credential: never a dictation's context (lane voice-follows-focus)
  // one subject: one join box — the code pasted into it is what it is about
  const m = createModalShell({ id: 'chan-wh-join', title: t('Join another VibeSpace'), dialogClass: 'chan-wh-dialog', escapeToClose: true, onClose: () => { box.value = ''; seq++; clearTimeout(timer); }, kind: 'form' });
  if (m.raised) return;   // raised: the same subject's form, as it was
  m.dialog.dataset.whJoin = '1';
  const intro = whNote(t('Paste the pairing code the other VibeSpace\'s owner gave you. It starts vswp_, works once and lives 10 minutes.'));
  m.body.appendChild(intro);
  const codeField = field(t('Pairing code'), box);
  m.body.appendChild(codeField);
  // `display`, never `hidden`: .chan-wh-field / a note set their own display, which beats the attribute
  const show = (x, on) => { x.style.display = on ? '' : 'none'; };
  const said = whNote('');
  said.dataset.whJoinSaid = ''; said.setAttribute('aria-live', 'polite'); show(said, false);
  m.body.appendChild(said);
  const slug = whInput('', t('path name here'));
  slug.dataset.whJoinSlug = '1';
  const slugNote = whNote('');
  slugNote.dataset.whJoinSlugNote = '1';
  const slugField = field(t('Path here'), slug, slugNote);
  show(slugField, false);
  m.body.appendChild(slugField);
  const done = el('div', 'chan-wh-join-done');
  done.dataset.whJoinDone = '1'; show(done, false);
  m.body.appendChild(done);
  const say = (text, kind) => { show(said, !!text); said.textContent = text || ''; said.classList.toggle('chan-warn', kind === 'refused'); said.dataset.whJoinSaid = kind || ''; };
  // lane ui-needs-a-button pick 5: a refusal a person here can cure carries its door (https-required ⇒ the private-reply-URL row)
  const sayDoor = (r) => { if (V.joinNeedsPrivateUrls(r)) { const d = settingsDoor(app, 'webhook.allowPrivateReplyUrl', { label: t('Allow private reply URLs…'), kind: 'secondary' }); if (d) said.append(' ', needDoorButton(d)); } };
  const pasted = () => box.value.trim();
  async function read() {
    const mine = ++seq;
    ck = null; go.disabled = true;
    if (!pasted()) { say('', ''); show(slugField, false); return; }
    const sv = slugTouched ? slug.value.trim() : '';
    if (sv && V.slugText(sv, { t })) return;
    say(t('Reading the code…'), 'reading');
    const r = await post('/api/channels/webhook/join', { code: pasted(), check: true, ...(sv ? { slug: sv } : {}) });
    if (mine !== seq) return;
    if (!r || !r.ok) { say(V.joinWhyText(r, { t }), 'refused'); sayDoor(r); if (!slugTouched) show(slugField, false); return; }
    ck = r;
    say(V.joinPreviewText(r, { t }), 'read');
    if (!slugTouched) slug.value = r.slug;
    slugNote.textContent = V.joinPathText(r, r.slug, { t });
    show(slugField, true);
    go.disabled = false;
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(read, 250); };
  box.addEventListener('input', soon);
  slug.addEventListener('input', () => {
    slugTouched = true; ck = null; go.disabled = true;
    const p = V.slugText(slug.value.trim(), { t });
    slugNote.textContent = p || '';
    if (!p) soon();
  });
  const go = btn(t('Pair'), async () => {
    if (!ck) return;
    const from = ck.from;
    go.disabled = true;
    const r = await post('/api/channels/webhook/join', { code: pasted(), slug: slug.value.trim() || ck.slug });
    if (!r || !r.ok) { say(V.joinWhyText(r, { from, t }), 'refused'); sayDoor(r); show(slugField, false); return; }
    seq++; box.value = '';
    show(intro, false); show(codeField, false); show(slugField, false); say('', '');
    done.append(whNote(V.joinDoneText(r, { from, t })));
    const tech = el('details', 'chan-api-tech');
    tech.appendChild(el('summary', '', t('Technical details')));
    tech.appendChild(el('code', 'chan-wh-at', `${(r.caller && r.caller.id) || ''} · ${(r.caller && r.caller.delivery && r.caller.delivery.replyUrl) || ''}`));
    done.appendChild(tech);
    show(done, true);
    show(go, false); cancel.textContent = t('Done');
    showToast(V.joinDoneText(r, { from, t }));
  }, 'mounts-btn-primary');
  go.disabled = true; go.dataset.whJoinGo = '1';
  const cancel = btn(t('Cancel'), () => m.close());
  footer(m, cancel, go);
  setTimeout(() => box.focus(), 0);
}

/** "SEND A MESSAGE…" — the caller picker (All + one box per live caller; delivery none DISABLED WITH ITS REASON beside
 *  it), the text, and one proposal per picked caller; each outcome toasted. */
export async function showSendToCallersDialog(app, slug, { title = '' } = {}) {
  const r = await fetchJson(BASE);
  if (!r || !r.ok) { showToast(t('Could not read the callers: {why}', { why: why(r) }), { type: 'error' }); return; }
  const p = (r.paths || []).find((x) => x.hookUrl === `/hook/${slug}`);
  const callers = p ? p.callers || [] : [];
  const m = createModalShell({ id: 'chan-wh-send', key: slug, title: t('Send a message on {path}', { path: title || slug }), dialogClass: 'chan-wh-dialog', escapeToClose: true, kind: 'form' });
  if (m.raised) return;   // raised: the same subject's form, as it was
  m.dialog.dataset.whSend = slug;
  const picks = V.pickerRows(callers);
  const boxes = [];
  const allLab = el('label', 'dialog-check-row chan-wh-pick');
  const all = document.createElement('input'); all.type = 'checkbox'; all.dataset.whPickAll = '1';
  allLab.append(all, el('span', '', t('All callers that take replies')));
  m.body.appendChild(el('div', 'chan-q', t('To')));
  m.body.appendChild(allLab);
  for (const pk of picks) {
    // lane ui-needs-a-button (channels-groups-outbox-2): a caller that takes no replies is NOT a greyed box — its name, why, and
    // the door that changes it (Callers…, where its delivery is set)
    if (pk.disabled) { m.body.appendChild(needLine({ words: `${pk.name} — ${pk.why}`, tone: 'off', cls: 'chan-wh-pick chan-wh-pick-off', doors: [{ label: t('Change delivery…'), kind: 'secondary', door: 'callers', run: () => { m.close(); showCallersDialog(app, slug, { adapterId: 'webhook', title }); } }] })); continue; }
    const lab = el('label', 'dialog-check-row chan-wh-pick');
    const b = document.createElement('input'); b.type = 'checkbox'; b.dataset.whPick = pk.id;
    lab.append(b, el('span', '', pk.name));
    m.body.appendChild(lab);
    boxes.push(b);
  }
  if (!picks.length) m.body.appendChild(whNote(t('This path has no caller yet.'), true));
  all.disabled = !boxes.length;
  all.onchange = () => { for (const b of boxes) b.checked = all.checked; };
  for (const b of boxes) b.onchange = () => { all.checked = boxes.every((x) => x.checked); };
  const ta = el('textarea', 'chan-opt-input chan-wh-text'); ta.rows = 3; ta.placeholder = t('Write a message — sent as you, signed from the path\'s reply name');
  m.body.appendChild(voiceField(ta, attachDictation(ta)));
  const send = btn(t('Send'), null, 'mounts-btn-primary');
  send.dataset.whSendGo = '1';
  send.prepend(icon('send', 11));
  send.onclick = async () => {
    const ids = boxes.filter((b) => b.checked).map((b) => b.dataset.whPick);
    if (!ids.length) { showToast(t('Pick at least one caller'), { type: 'warn' }); return; }
    if (!ta.value.trim()) { ta.focus(); return; }
    send.disabled = true;
    const a = await post(`${BASE}/${enc(slug)}/send`, { text: ta.value.trim(), callers: all.checked ? 'all' : ids });
    send.disabled = false;
    const out = V.sendOutcomes(a, callers);
    for (const o of out) showToast(o.text, { type: o.type });
    if (out.some((o) => o.type !== 'error')) m.close();
  };
  footer(m, btn(t('Cancel'), () => m.close()), send);
}
