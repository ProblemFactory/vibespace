// THE AGENT REACH + SENDING POLICY DIALOG (docs/design-communication-panel.zh.md
// §8, §9.1, §10.1; P3; the a4 UI design — a1 R1–R4). One dialog per
// conversation, from the row menu:
//
//   REACH — every grant on this conversation WITH its origin (user /
//   assignment / request — who wrote it, so the panel can say WHY a principal
//   sees this) as ONE bordered list whose rows put the fact that matters
//   first (who, 12px) beside a neutral level pill (`visible` / `may request`
//   — never the panel's green, which means "live"), the origin dim, and the
//   user's own rows removable with an × (an assignment's row belongs to the
//   assignment; a request's to the approval); a user-written grant added for
//   a live agent session or a Task Group at `visible` or `requestable`; the
//   OPEN ACCESS REQUESTS with the agent's stated reason — approve = exactly
//   ONE visible grant, deny = nothing changes.
//
//   POLICY — direct / review / the adapter's default, the guards that stack
//   on top named beside it (they can only tighten it).
//
// Every string from the server is textContent. Decisions PUT/POST and let the
// broadcast repaint — nothing waits for its echo.
//
// 2026-09-26 (§8, three homes): the rows come from the FULL view (the list's
// slim rows carry no reach) — the conversation's own rows, the ACCOUNT-scope
// row an account assignment wrote ("the whole account") and the rows a
// matching RULE implies ("by a rule", derived, never stored).
import { fetchJson, showToast, createModalShell } from './utils.js';
import { t } from './i18n.js';
import { icon, el, btn } from './channel-chrome.js';
// a3 i18n: route failures by CODE; the policy mode and a Task Group's title in words.
import { routeErrorText, policyModeText, groupTitle } from './channel-words.js';
// the ONE principal picker (search + list, keyed, recent picks) — never a <select> of the whole roster
import { principalPicker, rosterFromApp } from './principal-picker.js';
// lane account-policy-door: the ONE policy row model, and the account door's section 2 = the Grant access body itself
import * as P from '../channel-policy.js';
import { wordsOf as teamWordsOf, saidWith, SAYS as PLACE_SAYS } from '../team-answer.js';   // PURE (CJS, row B-5418): one of a team asks — whom «Allow» lets see it, «Only the lead» / «Only this one» beside it
import { grainState, grantAccessBody, showNotifyDialog } from './channel-filter-editor.js';
import { teamPlaces } from './team-places.js';   // row B-5418: who has it through a team, under the list

const JSON_HDR = { 'Content-Type': 'application/json' };
async function api(pathname, body, method = 'PUT') {
  const r = await fetchJson(pathname, { method, headers: JSON_HDR, body: JSON.stringify(body || {}) });
  if (!r || r.error) { showToast(r && PLACE_SAYS[r.code] ? t(PLACE_SAYS[r.code]) : routeErrorText(r), { type: 'error' }); return null; }
  return r;
}
function originLabel(o) {
  switch (o) {
    case 'user': return t('you granted it');
    case 'access': case 'assignment': return t('by an access grant');
    case 'request': return t('you approved a request');
    default: return String(o || '');
  }
}
function levelLabel(l) {
  switch (l) {
    case 'visible': return t('visible');
    case 'requestable': return t('may request');
    case 'hidden': return t('hidden');
    default: return String(l || '');
  }
}

/** The live sessions + task groups a grant can name — the SAME roster the
 *  Assign editor draws from (the sidebar's live list + its task store), so
 *  the two dialogs cannot name different principals. */
function principals(app) {
  // ALL AGENTS (lane everyone-principal): every conversation, now and later — the picker's first row
  const out = [{ kind: 'everyone', id: '*', name: t('All agents') }];
  const live = (app.sidebar && app.sidebar._webuiSessions) || [];
  const groups = (app.sidebar && app.sidebar._tasks) || [];
  for (const s of live) {
    const cid = s.backendSessionId || s.claudeSessionId;
    if (!cid || s.early?.fork) continue;   // row B-0b2c: …nor a fork under its source's id
    out.push({ kind: 'agent', id: cid, name: s.name || cid });
  }
  for (const g of groups) if (g && g.id) out.push({ kind: 'group', id: g.id, name: groupTitle(g) });   // the store's `title`, never a `name` it lacks
  return out;
}

/** The guards as the client holds them (Settings → Channels) — the row model's guard rows; never fetched here. */
export function policyGuards(app) {
  const g = (k) => { try { return app && app.settings ? app.settings.get(k) : undefined; } catch { return undefined; } };
  return { linksReview: g('channels.guardLinksReview') !== false, attachmentsReview: g('channels.guardAttachmentsReview') !== false, offHoursTz: g('channels.offHoursTz') || '',
    offHoursOn: g('channels.guardOffHours') !== false, offHoursStart: g('channels.offHoursStart') || '09:00', offHoursEnd: g('channels.offHoursEnd') || '18:00' };
}
const localZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };
/** The row model at the OWNER's view (this client is the owner's; an agent's view never gets switches). */
export function ownerPolicyModel(app, { grain, policy, tr = t }) {
  return P.policyRowModel({ grain, policy, guards: policyGuards(app), t: tr, modeText: policyModeText, owner: true, localTz: localZone() });
}
/** THE GUARD ROWS as drawn (lane guards-door): each guard a labelled house switch; a click writes the ONE instance
 *  setting through the settings store (saved + broadcast — every open page's rows follow from the store); the
 *  delegation line under them. `repaint()` redraws from the store; the box unsubscribes once it leaves the page. */
export function guardRowsEl(app, m, { repaint } = {}) {
  const box = el('div', 'chan-policy-guard-rows');
  for (const r of m.guardRows) {
    const row = el('div', 'chan-policy-guard');
    row.dataset.guard = r.id;
    row.dataset.state = r.state;
    const text = el('div', 'chan-policy-guard-text');
    text.appendChild(el('span', 'chan-policy-guard-label', r.label));
    text.appendChild(el('span', 'chan-flow-note chan-policy-guard-words', r.words));
    row.appendChild(text);
    if (r.toggleTo !== null) {
      const sw = el('label', 'settings-toggle chan-policy-guard-switch');
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = r.state === 'ask'; cb.setAttribute('role', 'switch');
      cb.setAttribute('aria-label', `${r.label}: ${t('ask me first')}`);
      cb.onchange = () => { app.settings.set(r.key, r.toggleTo); };
      sw.appendChild(cb); sw.appendChild(el('span', 'settings-toggle-slider'));
      row.appendChild(sw);
    } else if (r.setZone) {
      row.appendChild(btn(r.setZone.label, () => { app.settings.set(r.setZone.key, r.setZone.value); }, 'chan-policy-guard-zone'));
    }
    box.appendChild(row);
  }
  box.appendChild(el('div', `chan-flow-note chan-policy-delegation${m.fullDelegation ? ' chan-policy-full' : ''}`, m.delegationText));
  box.appendChild(el('div', 'chan-flow-note chan-policy-guards', m.guardsText));
  if (repaint && app && app.settings && typeof app.settings.on === 'function') {
    const keys = [...Object.values(P.GUARD_KEYS), 'channels.offHoursStart', 'channels.offHoursEnd'];
    // the repaint re-subscribes, so it runs AFTER the store's listener loop (a live Set: a listener added inside it is
    // visited too ⇒ a repaint inside the loop never ends); one repaint per burst (a remote snapshot moves several keys)
    let due = false;
    const off = () => { for (const k of keys) app.settings.off(k, on); };
    const on = () => { if (!box.isConnected) { off(); return; } if (due) return; due = true; queueMicrotask(() => { due = false; if (box.isConnected) repaint(); }); };
    for (const k of keys) app.settings.on(k, on);
    box._guardOff = off;
  }
  return box;
}
/** THE POLICY ROW as drawn (lane account-policy-door): ONE renderer over the PURE `policyRowModel` — the account's
 *  Reach & policy… and a conversation's draw the same select, the same words, the same source + guards lines.
 *  `onPick(mode | null, model, select)`. */
export function policyRowEl(app, { grain, policy, onPick }) {
  const m = ownerPolicyModel(app, { grain, policy });
  const box = el('div', 'chan-policy-row');
  box.dataset.policySource = m.source;
  box.dataset.policyMode = m.mode;
  box.appendChild(el('div', 'chan-opt-label', t('Sending policy')));
  const sel = el('select', 'chan-opt-input chan-policy-pick');
  const modeRows = m.choices;   // policy modes, not principals (the principal-picker census reads a `choices` loop as a roster)
  for (const c of modeRows) { const op = el('option', '', c.label); op.value = c.value || ''; sel.appendChild(op); }
  sel.value = m.value || '';
  sel.onchange = () => onPick(sel.value === '' ? null : sel.value, m, sel);
  box.appendChild(sel);
  box.appendChild(el('div', 'chan-flow-note chan-policy-source', m.sourceText));
  // Slack «send directly» (主开发 r11355 D4): an account that always asks first on a channel whose CONVERSATIONS may send directly
  // says where it is chosen; a channel with no direct at all keeps its own sentence
  if (!m.offersDirect) box.appendChild(el('div', 'chan-flow-note', m.perConversation ? t('On this channel, “send directly” is chosen for one conversation at a time (its Reach & policy…); the account always asks first.') : t('This channel offers no “send directly”: every message an agent drafts here waits for your approval on the Outbox card.')));
  // the guards drawn where the policy is read (lane guards-door) — a store change redraws the select's words + the rows
  const paint = () => {
    const cur = box.querySelector('.chan-policy-guard-rows');
    const m2 = ownerPolicyModel(app, { grain, policy });
    for (const op of sel.options) { const c = m2.choices.find((x) => (x.value || '') === op.value); if (c) op.textContent = c.label; }
    const next = guardRowsEl(app, m2, { repaint: paint });
    if (cur) { if (cur._guardOff) cur._guardOff(); cur.replaceWith(next); } else box.appendChild(next);
  };
  paint();
  return box;
}

/** THE WHOLE ACCOUNT's REACH & POLICY… (lane account-policy-door, userW 2026-10-07 "想给整个 Lark 配置可见性与策略，但
 *  配不了": the account's policy had a route and no door) — ONE dialog at the account grain: ① the sending policy (the
 *  SAME row as a conversation's; a pick PUTs `{policy, base}` — moved since ⇒ 409 `policy-changed`, re-read), ② who
 *  may read and act = the Grant access body itself (imported, never a copy — a `send` pick is offered the moment ①
 *  reads direct, in place, no reopen), ③ who is woken = a line + the Notify… door (not a second copy). */
export async function showAccountReachDialog(app, adapter, { over = null, stands = null } = {}) {   // stands: the account as it was just read (row B-3bb4)
  const target = { kind: 'account', adapter };
  const st = stands || await grainState(target);
  if (!st) return;
  const aid = encodeURIComponent(adapter.id);
  let part = null;
  // lane dialog-unsaved-guard: section ② (the access rows) changed and not saved ⇒ ✕ / Esc / the backdrop asks; the policy
  // (section ①) saves at its pick
  // not the subject: stands — the same account as the form before this one read it: with it nothing is awaited between that form's close and this one
  const { body, close, leave, raised, live } = createModalShell({ id: 'chan-account-reach-dialog', key: adapter.id, title: t('Reach & policy — {title}', { title: st.name }), dialogClass: 'chan-dialog chan-assign chan-access chan-reach', escapeToClose: true, onClose: () => { if (part) { part.picker.close(); part.teams.end(); } },
    unsaved: { isDirty: () => !!part && part.isDirty(), save: () => part && part.save() }, kind: 'form' });
  if (raised) return;   // raised: the same subject's form, as it was
  let pol = st.adapter.policy || null;
  const polHost = el('div', 'chan-account-policy');
  const drawPolicy = () => {
    polHost.textContent = '';
    polHost.appendChild(policyRowEl(app, { grain: 'account', policy: pol, onPick: async (mode, m, sel) => {
      sel.disabled = true;
      const r = await fetchJson(`/api/channels/adapters/${aid}`, { method: 'PUT', headers: JSON_HDR, body: JSON.stringify({ policy: mode, base: m.own }) });
      if (!r || r.error) showToast(routeErrorText(r), { type: 'error' }); else showToast(t('Policy saved'));
      // the value as it is NOW (saved, or moved since by the other door) — ② re-draws its authority choices in place
      const fresh = await fetchJson(`/api/channels/adapters/${aid}/view`);
      if (fresh && fresh.adapter && fresh.adapter.policy) pol = fresh.adapter.policy;
      drawPolicy();
      if (part) part.setCaps({ ...st.caps, policyRequiresReview: !(pol && pol.mode === 'direct') });
    } }));
  };
  drawPolicy();
  body.appendChild(polHost);
  const sec2 = el('div', 'chan-account-access');
  body.appendChild(sec2);
  part = grantAccessBody(app, st, sec2, { close, leave, live, target, notify: false, reopen: (o, now) => showAccountReachDialog(app, adapter, { over: o, stands: now }), policyAbove: true, over });
  const n = (st.watchers || []).length;
  body.appendChild(el('div', 'chan-opt-label', t('Who is woken')));
  const wk = el('div', 'chan-flow-actions chan-account-woken');
  wk.append(el('span', 'chan-flow-note', n ? t('{n} notification(s) on the whole account — access alone never wakes anyone', { n }) : t('Nobody is woken by this account yet — access alone never wakes anyone')), btn(t('Notify…'), () => leave(() => showNotifyDialog(app, target))));
  body.appendChild(wk);
}

export async function showReachDialog(app, conv0) {
  const base = `/api/channels/${encodeURIComponent(conv0.adapterId)}/${encodeURIComponent(conv0.id)}`;
  const full = await fetchJson(base);
  if (!full || full.error) { showToast(routeErrorText(full), { type: 'error' }); return; }
  const conv = full.conversation;
  // the picker's roster listener (and its open popover) end WITH the dialog (verify round 2)
  let who = null, teams = null;
  let off = () => {};   // this open's broadcast handler — released WITH its form (lane dialog-yield r3: keyed on the shell, never on a document id)
  const { body, close, raised, live } = createModalShell({ id: 'chan-reach-dialog', key: `${conv0.adapterId}/${conv0.id}`, title: t('Reach & policy — {title}', { title: conv.title || conv.id }), dialogClass: 'chan-dialog chan-reach', bodyClass: 'chan-flow-body', escapeToClose: true, onClose: () => { if (who) who.close(); teams?.end(); off(); }, kind: 'form' });
  if (raised) return;   // raised: the same subject's form, as it was
  let current = conv;
  // "Grant reach to…": ONE picker for the dialog's life (never re-created, never moved: a popover the person
  // has open survives a broadcast); its rows are the live roster, re-read on its broadcasts
  who = principalPicker({ items: () => rosterFromApp(app), app, compact: true, placeholder: t('Grant reach to…'), label: t('Grant reach to…'), everyone: { key: 'everyone:*' } });
  who.el.classList.add('chan-reach-who-pick');
  teams = teamPlaces([{ door: 'channel-reach', resource: `conversation:${conv0.adapterId}/${conv0.id}` }, { door: 'channel-reach', resource: `account:${conv0.adapterId}`, part: t('the whole account') }], { live, hint: 'each', on: () => sayNone() });
  // (the line of an empty list says «nobody» only where nobody has it through a team either)
  let none = null; const sayNone = () => { if (none) none.textContent = teams.any() ? t('Nobody is on this list.') : t('Nobody yet — every agent is hidden from it by default.'); };

  // WHAT THE PERSON SET STANDS OVER A PUSH: whom to grant, and the level, are made ONCE for the dialog's life and stay where they are. The
  // broadcast draws anew only the parts beside them, and of those only one that says something else now: a button under a press, an open
  // list of choices, is never taken away by news that changes nothing on it.
  const add = addRow();
  const actions = el('div', 'chan-flow-actions');
  actions.appendChild(btn(t('Close'), close));
  body.append(add, teams.node, actions);
  const parts = {};   // each part: what it was drawn from, and its nodes
  function part(name, before, says, make) {
    const now = JSON.stringify(says), was = parts[name];
    if (was && was.says === now) return;
    const into = document.createDocumentFragment();
    make(into);
    const nodes = [...into.childNodes];
    body.insertBefore(into, was && was.nodes.length ? was.nodes[0] : before);
    if (was) for (const n of was.nodes) n.remove();
    parts[name] = { says: now, nodes };
  }

  // add a grant: a press sends what stands on the screen then, the pick and the level as the person set them
  function addRow() {
    const row = el('div', 'chan-reach-add');
    const lvSel = el('select', 'chan-opt-input');
    for (const o of [{ value: 'visible', label: t('visible') }, { value: 'requestable', label: t('may request') }]) { const op = el('option', '', o.label); op.value = o.value; lvSel.appendChild(op); }
    const go = btn(t('Grant'), null, 'mounts-btn-primary');
    go.onclick = async () => {
      // the picker's key IS the old option value (`agent:<cid>` / `group:<id>`) — the wire is unchanged
      const k = who.selected()[0];
      if (!k) { showToast(t('Pick an agent or a group.'), { type: 'error' }); return; }
      const p = principals(app).find((x) => `${x.kind}:${x.id}` === k);
      // whoever was picked and has left the list since: said by name, and nothing is sent
      if (!p || (p.kind !== 'everyone' && !rosterFromApp(app).some((x) => x.key === k))) { showToast(t('{name} is not in the list any more: nothing was granted. Pick again.', { name: who.nameOf(k) }), { type: 'error' }); who.setSelected([]); return; }
      go.disabled = true;
      const r = await api(`${base}/reach`, { principal: { kind: p.kind, id: p.id, name: p.kind === 'everyone' ? null : p.name }, level: lvSel.value });
      go.disabled = false;
      if (r) { showToast(t('Reach granted')); if (who.selected()[0] === k) who.setSelected([]); }   // (someone picked meanwhile stands)
    };
    row.append(who.el, lvSel, go);
    return row;
  }

  function draw() {
    // ── POLICY ── (lane account-policy-door: the SAME row as the account's door; its source said — "inherits the
    // account (direct)" — and "Use the account's" = PUT null)
    part('policy', add, current.policy, (into) => into.appendChild(policyRowEl(app, { grain: 'conversation', policy: current.policy, onPick: async (mode) => {
      const drawn = parts.policy.says, r = await api(`${base}/policy`, { mode });
      if (parts.policy.says === drawn) parts.policy.says = null;   // the select was moved by hand: the next answer draws it, whatever it says (drawn since: it stands)
      if (r) showToast(t('Policy saved')); else draw();   // refused: back to the policy that holds
    } })));

    // ── REACH ──
    const entries = (current.reach && current.reach.entries) || [];
    const roster = principals(app);
    // a grant an ASSIGNMENT wrote carries only {kind, id}: the name is the
    // roster's (a Task Group's `title`), never the id on screen (a1 A5)
    const nameOf = (pr) => (pr.kind === 'everyone' ? t('All agents') : pr.name || (roster.find((x) => x.kind === pr.kind && x.id === pr.id) || {}).name || pr.id);
    part('reach', teams.node, [entries, entries.map((g) => nameOf(g.principal))], (into) => {
      into.appendChild(el('div', 'chan-opt-label', t('Who can see this conversation')));
      none = entries.length ? null : el('div', 'chan-flow-note'); sayNone();
      if (none) into.appendChild(none);
      else {
        const listEl = el('div', 'chan-reach-list');
        // ALL AGENTS first (the cards put the All chip first)
        for (const g of [...entries.filter((x) => x.principal && x.principal.kind === 'everyone'), ...entries.filter((x) => !(x.principal && x.principal.kind === 'everyone'))]) {
          const row = el('div', 'chan-reach-row');
          row.dataset.grant = g.id;
          const who = el('span', 'chan-reach-who');
          if (g.principal.kind !== 'everyone') who.appendChild(el('span', 'chan-reach-kind', g.principal.kind === 'group' ? t('group') : t('agent')));   // "All agents" names itself
          who.appendChild(el('span', '', nameOf(g.principal)));
          // the chain's cure (B1 + C): a Task Group row says what it admits; the owner's own row switches «仅本组» (one PUT, level kept)
          if (g.principal.kind === 'group') {
            const on = g.principal.only === true;
            if (g.origin === 'user' && !(g.scope && g.scope.kind === 'adapter')) {   // its read: the switch narrows the conversation's own row only (an account row is the account's)
              const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'pp-chip-only chan-reach-only' + (on ? ' on' : '');
              sw.textContent = on ? t('this group only') : t('and its child groups'); sw.setAttribute('aria-label', t('this group only')); sw.setAttribute('aria-pressed', on ? 'true' : 'false');
              sw.title = on ? t('Only conversations in this group itself — its child groups are not included (press to include them)') : t('This group and every child group under it (press for this group only)');
              // the press says whom it reaches, never the level: that is read at the press, as it stands then (r18502)
              sw.onclick = async () => {
                sw.disabled = true;
                const now = await fetchJson(base), own = (((now && now.conversation && now.conversation.reach) || {}).entries || []).find((x) => x.origin === 'user' && !(x.scope && x.scope.kind === 'adapter') && x.principal.kind === 'group' && x.principal.id === g.principal.id);
                if (!now || now.error) showToast(routeErrorText(now), { type: 'error' });
                else if (!own) showToast(t('{name} is not in this list any more: nothing was changed.', { name: nameOf(g.principal) }), { type: 'error' });
                else if (await api(`${base}/reach`, { principal: { ...g.principal, only: !on }, level: own.level })) return;
                sw.disabled = false;
              };
              who.appendChild(sw);
            } else who.appendChild(el('span', 'pp-chip-reach', on ? t('this group only') : t('and its child groups')));
          }
          const lv = el('span', `chan-reach-level chan-reach-level-${g.level}`, levelLabel(g.level));
          // WHERE the row lives (§8, 2026-09-26): the whole account, a rule, or this conversation
          const org = el('span', 'chan-reach-origin', g.scope && g.scope.kind === 'adapter' ? `${originLabel(g.origin)} · ${t('the whole account')}` : g.pattern ? `${originLabel(g.origin)} · ${t('by a rule')}` : originLabel(g.origin));
          row.append(who, lv, org);
          if (g.origin === 'user') {
            const rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'icon-btn chan-reach-rm';
            rm.title = t('Remove');
            rm.appendChild(icon('close', 12));
            rm.onclick = async () => { rm.disabled = true; await api(`${base}/reach`, { principal: g.principal, level: null }); rm.disabled = false; };   // (its row goes with the next answer; one that stays can be pressed again)
            row.appendChild(rm);
          } else {
            const n = el('span', 'chan-reach-note', g.origin === 'access' || g.origin === 'assignment' ? (g.pattern ? t('removed with the rule\'s access') : g.scope && g.scope.kind === 'adapter' ? t('removed with the account\'s access (Grant access…)') : t('removed with its access (Grant access…)')) : t('a request you approved'));
            row.appendChild(n);
          }
          listEl.appendChild(row);
        }
        into.appendChild(listEl);
        // verify r1 T2 ⑥: reach is the MAX over the rows naming the agent — a requestable row beside a VISIBLE All row
        // changes nothing, and the owner who added it wanting less is told so
        const allVisible = entries.some((g) => g.principal && g.principal.kind === 'everyone' && g.level === 'visible');
        const moot = allVisible ? entries.filter((g) => g.principal && g.principal.kind !== 'everyone' && g.level !== 'visible').map((g) => nameOf(g.principal)) : [];
        if (moot.length) into.appendChild(el('div', 'chan-flow-note chan-reach-moot', t('All agents is visible here, so a requestable row beside it changes nothing: {names} can already see it (remove the All agents row to narrow).', { names: moot.join(', ') })));
      }
    });

    // ── REQUESTS ──
    const reqs = ((current.reach && current.reach.requests) || []).filter((r) => r.status === 'open');
    part('requests', actions, [reqs, reqs.map((rq) => nameOf(rq.principal))], (into) => {
      if (reqs.length) {
        into.appendChild(el('div', 'chan-opt-label', t('Access requests')));
        for (const rq of reqs) {
          const row = el('div', 'chan-reach-req');
          row.dataset.request = rq.id;
          row.appendChild(el('div', 'chan-reach-who', t('{who} asks: {why}', { who: nameOf(rq.principal), why: rq.why || '' })));
          const acts = el('div', 'chan-flow-actions');
          const no = btn(t('Deny'), null);
          no.onclick = async () => { no.disabled = true; const r = await api(`/api/channels/reach-requests/${encodeURIComponent(rq.id)}/deny`, {}, 'POST'); if (!r) no.disabled = false; };
          // row B-5418: one of a team asks — the first answer is «Allow», «Only the lead» / «Only this one» stands before it, and a line says what the first of the two opens. One whose team moved since is refused, and drawn anew
          const ask = { status: 'open', action: { type: 'channel-access-request', id: rq.id }, team: rq.team || null }, w = teamWordsOf(ask);
          const allow = (label, alone) => { const b = btn(label, null, alone ? undefined : 'mounts-btn-primary'); b.onclick = async () => { b.disabled = true; const r = await api(`/api/channels/reach-requests/${encodeURIComponent(rq.id)}/approve`, saidWith(ask, 'approve', alone), 'POST'); if (r) showToast(t('Approved')); else { b.disabled = false; reread(); } }; return b; };
          const ok = allow(w ? t(w.allow.key, w.allow.params) : t('Approve (this session, this conversation)'), false), only = w ? allow(t(w.alone.key), true) : null;
          if (only) { only.title = t(w.hint.key); row.appendChild(el('div', 'chan-flow-note', t(w.line.key))); }
          acts.append(no, ...(only ? [only] : []), ok);
          row.appendChild(acts);
          into.appendChild(row);
        }
      }
    });
  }
  draw();
  // repaint when the broadcast names THIS conversation (or is a whole
  // digest): re-read its FULL view — the list's rows carry no reach
  const key = `${conv.adapterId}/${conv.id}`;
  let asked = 0, landed = 0;   // an answer that comes after a newer one is not drawn over it
  const reread = () => { const n = ++asked; fetchJson(base).then((r) => { if (r && !r.error && r.conversation && live() && n > landed) { landed = n; current = r.conversation; draw(); } }).catch(() => {}); };
  const onBroadcast = (msg) => {
    if (msg.type !== 'channels-updated') return;
    if (!live()) { off(); return; }   // r4: THE liveness predicate — a queued form's body is detached, not closed (it unsubscribed itself and opened deaf)
    if (msg.partial && !(Array.isArray(msg.changedKeys) && msg.changedKeys.includes(key))) return;
    reread();
  };
  app.ws.onGlobal(onBroadcast);
  off = () => { off = () => {}; try { app.ws.offGlobal(onBroadcast); } catch { /* the socket is gone */ } };
}
