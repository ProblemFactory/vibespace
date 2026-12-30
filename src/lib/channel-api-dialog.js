// THE RAW API — the user's side (B-2198, docs/design-channel-raw-api.md §3). ONE dialog per credential, opened from the
// account card's "API access…" (and from a chat's API call row): the credential (one picker, labelled by source — a
// Channels account or a Google storage mount, D3), who may call it at which tier (a new pick starts at Read, D1), the
// vendor's sensitive list (always asks), the call shapes the user always allowed (revocable, D2), the calls waiting for
// the user (the proposal card: what you approve is what runs) and the API log (never blank: «Loading…», the lines, «No
// calls yet» or ONE line saying why it could not be read — lane channel-api-log-blank). Every row keyed; words zh/ja.
import { fetchJson, api, createModalShell, showToast } from './utils.js';
import { t } from './i18n.js';
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { techFold } from './plain-words.js';
import { principalPicker, rosterFromApp } from './principal-picker.js';
import { goneGroupWords } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import { rowToPick, principalOfRow, exceptRemoved, picksOver, seenAgain } from './principal-picker-model.js';   // lane grants-unify: «除了» — a stored row drawn, a pick written
import { nowLine, whoNow, rowsAgain, oneSave, onePress, changedLine, savesOver } from './save-over.js';   // row B-708a: a form whose list was changed elsewhere
import { laidOver, sameField, LIST_CHANGED } from '../list-stamp.js';   // PURE
import { placeApiGroups, onApiCards, sayLogOwed, decidedNotSaved } from './channel-api-card-view.js';
import * as G from '../channel-api-group.js';   // r5931 (d): a press refused whole, in the person's words by its code   // B-2198 part 2: the ONE card (chat · Outbox · For you · here)
import { teamPlaces } from './team-places.js';   // row B-5418: who has it through a team, under the list

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const button = (label, onClick, cls = 'mounts-btn') => { const b = el('button', cls, label); b.type = 'button'; b.addEventListener('click', onClick); return b; };
const TIER_WORDS = () => [['read', t('Read')], ['write-ask', t('Read + write, ask each')], ['write-auto', t('Read + write, auto (sensitive still asks)')], ['write-all', t('Full trust — writes and deletes never ask you')]];
const clock = (at) => when(Number(at) || 0);
// the vendor's sensitive list as a person reads it (lane channel-api-chrome: the dialog printed the regex sources) —
// `^\/api\/admin\.` ⇒ "/api/admin.…", `\.(delete|remove)$` ⇒ "….(delete|remove)"
// B-1e09 (主开发 r14130 M6 (c)): the server sends WORDS for a storage's «always asks» commands — «rclone <command>» as it is typed, and
// the one rule that is a phrase by its word `move-not-plainly-in`, which the page says in the person's language
export const rcloneSensitiveWords = (w) => (w === 'move-not-plainly-in' ? t('rclone move · moveto (to a place not plainly on the storage)') : String(w || ''));
export const sensitiveWords = (src) => { const s = String(src || ''); return `${s.startsWith('^') ? '' : '…'}${s.replace(/^\^/, '').replace(/\$$/, '').replace(/\\(.)/g, '$1')}${s.endsWith('$') ? '' : '…'}`; };
// the API log's verdict as a word (the audit line keeps its id)
const VERDICT_WORD = { ok: 'ran', proposed: 'asked you', approved: 'approved by you', rejected: 'rejected', refused: 'refused', withheld: 'withheld' };
// one API log line as a person reads it: a call, or the grant of 完全信任 (who holds it, by whom)
export const logWords = (l, clock) => l.verdict === 'granted'
  ? `${clock(l.at)} · ${(l.principal && (l.principal.name || l.principal.id)) || ''} · ${t('Full trust granted by you')}`
  : l.verdict === 'lowered'
  ? `${clock(l.at)} · ${t('You changed the tier of {who} to {tier}', { who: (l.principal && (l.principal.name || l.principal.id)) || '', tier: (TIER_WORDS().find(([v]) => v === l.tier) || [null, t('No API access')])[1] })}`
  : `${clock(l.at)} · ${(l.principal && l.principal.name) || ''} · ${l.method} ${l.path} · ${l.status || '—'} · ${VERDICT_WORD[l.verdict] ? t(VERDICT_WORD[l.verdict]) : l.verdict}${l.code ? ` ${l.code}` : ''}${l.trust === 'write-all' ? ` · ${t('Full trust · sensitive')}` : ''}`;

/** row B-708a: the rows of `keys`, each value (the tier, the number of calls, the tick for every agent) taken as fine as it is set: what the person did not touch is as it stands (`now`), what they
 *  changed since `read` is theirs (`mine`; PURE src/list-stamp.js laidOver). The tick goes with the tier it was set for */
export function rowsOver(keys, read, mine, now) {
  const at = (l, k) => l.find((r) => r.key === k) || {};
  return keys.map((k) => { const [r, m, n] = [read, mine, now].map((l) => at(l, k)), o = (f) => (n.key === undefined ? m[f] : m.key === undefined ? n[f] : laidOver(r[f], m[f], n[f]).value), tier = o('tier');
    return { ...m, ...n, key: k, tier, perDay: o('perDay') || null, allWrite: n.key !== undefined && sameField(tier, n.tier) ? o('allWrite') : !!m.allWrite, onlyWas: !!n.onlyWas }; });
}

/** …and the rows as a form knows them that has Saves of its own behind it whose answer did not come (`sent`: the rows of each; principal-picker-model.js seenAgain), to lay `mine` over: a value it holds
 *  otherwise than its reading or than one of those Saves was set in it, and so was every value of a row it was not read with */
export function rowsKnown(read, sent, mine) {
  const of = (l, k) => l.find((r) => r.key === k), none = { tier: undefined, perDay: undefined, allWrite: undefined };
  return mine.map((m) => { const was = [read, ...sent].map((l) => of(l, m.key)).filter(Boolean), o = (f) => (was.find((r) => !sameField(r[f] || null, m[f] || null)) || (of(read, m.key) ? m : none))[f];
    return { ...m, tier: o('tier'), perDay: o('perDay'), allWrite: o('allWrite') }; });
}
/** does a row of the one list stand at another tier or number in the other? (whom only one of them holds is the picks' to say) */
const otherwise = (l, m) => l.some((x) => { const y = m.find((z) => z.key === x.key); return !!y && (x.tier !== y.tier || (x.perDay || null) !== (y.perDay || null)); });

/** Open the dialog on one credential (`cred` = an account id or `mount:<id>`). */
export async function showApiAccessDialog(app, cred) {
  let view;
  try { view = await fetchJson('/api/channels/api'); } catch (e) { showToast(String((e && e.message) || e)); return; }
  const creds = view.creds || [];
  // B-1e09 (主开发 r14129 (5)): a NAMED credential that is not here refuses — never another one's dialog (a storage's line opens ITS own)
  let cur = cred ? creds.find((c) => c.id === cred) : creds[0];
  if (!cur) { showToast(cred ? t('This credential is not available here any more — there is nothing to grant') : t('Agents cannot call this API until you grant it')); return; }
  // lane dialog-unsaved-guard: a grant's tier / cap / tick changed and not saved ⇒ ✕ or the backdrop asks
  let grantsNow = () => ''; let grantsBase = ''; let saveGrants = async () => true; let teams = null;
  const { body, dialog, close, raised, live } = createModalShell({ id: 'chan-api-dialog', key: cur.id, title: t('API access'), dialogClass: 'chan-api-dialog', minWidth: 'min(560px, 96vw)',
    unsaved: { isDirty: () => grantsNow() !== grantsBase, save: () => saveGrants() }, onClose: () => teams?.end(), escapeToClose: true, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  // THE API LOG (lane channel-api-log-blank, the owner: 「这个 API 日志为啥一直是空的」) — ONE box for the dialog's life,
  // kept across re-draws, its rows keyed and patched in place. It says «Loading…» at once, then the lines (newest first),
  // «No calls yet», or ONE line saying why the log could not be read (a failed read, a line that cannot be worded) —
  // never nothing. The box keeps its height in the dialog's column (style.css `flex: none`): as the one shrinkable child
  // it took the whole overflow of a long roster and showed 0 px — the heading with nothing under it.
  const logEl = el('div', 'chan-api-log');
  let logOf = null, logSeq = 0;
  // r11877 S6: the lines-dropped note (paintLost) keeps a class OF ITS OWN and stays the box's first line — this note never takes it
  // for itself (it shared `chan-api-lognote`: each paint removed it and drew it again); this one sits right under it
  const lostNote = () => logEl.querySelector('.chan-api-loglost');
  const logNote = (cls, text) => {
    let n = logEl.querySelector('.chan-api-lognote');
    if (!text) { if (n) n.remove(); return null; }
    if (!n) n = el('div');
    n.className = `chan-api-lognote ${cls}`; n.textContent = text;
    const top = lostNote(), at = top ? top.nextSibling : logEl.firstChild;
    if (at !== n) logEl.insertBefore(n, at);
    return n;
  };
  const paintLog = (lines) => {
    const want = [], dup = new Map();
    let bad = null;
    for (const l of lines.slice().reverse()) {
      let words;
      try { words = logWords(l, clock); } catch (e) { bad = bad || String((e && e.message) || e); continue; }
      const k = `${l.at}|${l.verdict}|${l.proposal || ''}|${l.path}`, n = (dup.get(k) || 0) + 1;
      dup.set(k, n);
      want.push({ key: n > 1 ? `${k}#${n}` : k, words, trust: l.verdict === 'granted' || l.trust === 'write-all' });
    }
    const have = new Map([...logEl.querySelectorAll('.chan-api-logrow')].map((r) => [r.dataset.key, r]));
    const keep = new Set(want.map((w) => w.key));
    for (const [k, r] of have) if (!keep.has(k)) r.remove();
    let prev = (bad ? logNote('chan-api-logerr', t('The log could not be read: {reason}', { reason: bad })) : logNote('chan-api-logwait', want.length ? '' : t('No calls yet'))) || lostNote();
    for (const w of want) {
      let r = have.get(w.key);
      if (!r) { r = el('div', 'chan-api-logrow'); r.dataset.key = w.key; }
      if (r.textContent !== w.words) r.textContent = w.words;
      r.classList.toggle('chan-api-trust', w.trust);
      const at = prev ? prev.nextSibling : logEl.firstChild;
      if (at !== r) logEl.insertBefore(r, at);
      prev = r;
    }
  };
  // G5 (主开发 r11562): the lines this account's log DROPPED since the hub started (the journal's bound, a storage that did not answer)
  // — one line above the log, as a machine's Commands and Activity lists say theirs; none ⇒ no line
  const lostWords = (lost) => {
    const n = lost && Number(lost.total) > 0 ? Math.floor(Number(lost.total)) : 0;
    if (!n) return '';
    const at = when(Number(lost.lastAt) || 0, { seconds: true, words: true });
    return n === 1 ? t('Since the hub started, this account’s API log dropped 1 line, at {when}: the storage did not write it in time — this log may miss it', { when: at })
      : t('Since the hub started, this account’s API log dropped {n} lines, the last at {when}: the storage did not write them in time — this log may miss some', { n, when: at });
  };
  const paintLost = (lost) => {
    const words = lostWords(lost);
    let n = logEl.querySelector('.chan-api-loglost');
    if (!words) { if (n) n.remove(); return; }
    if (!n) { n = el('div', 'chan-api-loglost'); }
    if (n.textContent !== words) n.textContent = words;
    if (logEl.firstChild !== n) logEl.insertBefore(n, logEl.firstChild);
  };
  const loadLog = () => {
    const cred = cur.id, seq = ++logSeq;
    if (logOf !== cred) { for (const r of [...logEl.querySelectorAll('.chan-api-logrow, .chan-api-loglost')]) r.remove(); logOf = cred; }   // another account: its count is not this one's
    if (!logEl.querySelector('.chan-api-logrow')) logNote('chan-api-logwait', t('Loading…'));
    api(`/api/channels/api/${encodeURIComponent(cred)}/log?n=20`).then((j) => {
      if (seq !== logSeq) return;   // a newer read (another credential, a re-draw) owns the box
      if (!j || !Array.isArray(j.lines)) throw new Error(t('the answer holds no lines'));
      paintLog(j.lines);
      paintLost(j.lost);
    }).catch((e) => {
      if (seq !== logSeq) return;
      for (const r of [...logEl.querySelectorAll('.chan-api-logrow')]) r.remove();
      logNote('chan-api-logerr', t('The log could not be read: {reason}', { reason: String((e && e.message) || e) }));
    });
  };
  // row B-708a: a Save says which list this form read (`cur.stamp`); where it was changed elsewhere nothing is written: the credential is read again and drawn with the person's picks over what
  // stands (save-over.js savesOver). `over` = { read, mine, before, since }: the picks' ground and the form as it stood, and its picker; since: somebody else changed the list. `form`: what a Save
  // reads, one node for the dialog's life: it takes no press while one is on its way
  let held = null, send = null, changed = null; const form = el('div', 'chan-api-form');
  /** a credential's row as the form reads it: whom, at which tier, whom not */
  const readOf = (c) => {
    const stands = (c.grants || []).map((g) => ({ key: `${g.principal.kind}:${g.principal.id}`, principal: g.principal, tier: g.tier, perDay: g.perDay, allWrite: g.principal.kind === 'everyone' && g.tier !== 'read', onlyWas: g.principal.kind === 'group' && g.principal.only === true }));
    const exPick = rowToPick({ to: [], except: c.except || [] }, rosterFromApp(app), { everyoneKey: 'everyone:*', notRunning: t('not running now'), ...goneGroupWords(app) });
    return { rows: stands, selected: stands.map((r) => r.key), except: exPick.except, only: stands.filter((r) => r.onlyWas).map((r) => r.key), exPick };
  };
  teams = teamPlaces(() => [{ door: 'channel-api', resource: cur.id }], { live });
  const draw = (over = null) => {
    body.textContent = form.textContent = '';
    changed = changedLine(body, live); body.append(changed.node, form);
    // THE CREDENTIAL — one picker, labelled by source
    const pick = el('select', 'chan-api-cred');
    pick.setAttribute('aria-label', t('Credential'));
    for (const c of creds) { const o = el('option', '', `${c.source === 'mount' ? t('Storage mount') : t('Channels')} · ${c.label}`); o.value = c.id; if (c.id === cur.id) o.selected = true; pick.appendChild(o); }
    pick.addEventListener('change', () => { cur = creds.find((c) => c.id === pick.value) || cur; saves.forget(); teams.again(); draw(); });
    form.append(el('div', 'dialog-label', t('Credential')), pick);
    // B-1e09 (主开发 r14128 §2): ON A STORAGE ONLY, one sentence — what a grant here lets an agent do (the said limits live in the agent manual)
    if (Array.isArray(cur.roads) && cur.roads.includes('rclone')) form.appendChild(el('div', 'chan-api-direct chat-status-dim', t('An agent you add here can run rclone on this storage directly, without the mounted folder; VibeSpace supplies the saved sign-in. It can reach whatever that sign-in can reach. A file it downloads is saved on the VibeSpace machine.')));
    // WHO, AT WHICH TIER
    const read = readOf(cur), stands = read.rows, exPick = read.exPick;
    // the chain's cure (C): a Task Group row's «仅本组» rides its principal — true, or false for one stored on and switched off
    const onlyWire = (r) => { if (!r.principal || r.principal.kind !== 'group') return r.principal; const { only: _o, ...b } = r.principal; const on = picker && picker.onlyKeys ? (picker.onlyKeys() || []).includes(r.key) : r.onlyWas; return on ? { ...b, only: true } : r.onlyWas ? { ...b, only: false } : b; };
    const wire = () => rows.map((r) => ({ principal: onlyWire(r), tier: r.tier, perDay: r.perDay, allWrite: !!r.allWrite }));
    // «除了» (lane grants-unify): with a Task Group or All agents granted, the members left OUT of this credential's tier
    const p = over ? picksOver(over.read, over.mine, read) : { ...read, beside: false }, rows = over ? rowsOver(p.selected, over.read.rows, over.mine.rows, stands) : stands.map((r) => ({ ...r }));
    let picker = null;
    // lane held-except-doors: the stored 除了 (`held`) rides while its row is not offered; every one a Save takes away is SAID
    // (the line under the picker) and NAMED (`removeExcept`) — the ONE writer refuses an unnamed drop
    const exRowOf = (k) => [...(picker ? picker.knownRows() : []), ...rosterFromApp(app), ...exPick.extra].find((x) => String(x.key) === String(k));
    const exceptPicks = () => (picker ? picker.except({ held: exPick.except }) : exPick.except);
    const exceptWire = () => exceptPicks().map((k) => principalOfRow(exRowOf(k))).filter(Boolean);
    const removedPicks = () => exceptRemoved(exPick.except, exceptPicks());
    const pkOf = (p) => (p.kind === 'group' ? `group:${p.id}` : p.kind === 'conversation' ? `conversation:${p.key}` : 'everyone');
    const unexcept = el('div', 'chan-api-unexcept chat-status-dim');
    const syncUnexcept = () => { const r = removedPicks(); unexcept.textContent = r.map((k) => t('{name} will no longer be excluded', { name: (exRowOf(k) || {}).name || (picker ? picker.nameOf(k) : k) })).join(' · '); unexcept.style.display = r.length ? '' : 'none'; };
    grantsNow = () => JSON.stringify([wire(), exceptWire()]); if (!over) grantsBase = grantsNow();   // drawn over what stands: `grantsBase` is what stands (drawn first)
    held = () => ({ read, mine: { rows: rows.map((r) => ({ ...r })), selected: rows.map((r) => r.key), except: exceptPicks(), only: (picker && picker.onlyKeys && picker.onlyKeys()) || read.only }, before: picker });
    const nameOf = (k) => (k === 'everyone:*' ? t('All agents') : (exRowOf(k) || {}).name || (stands.find((r) => r.key === k) || { principal: {} }).principal.name || String(k).slice(String(k).indexOf(':') + 1));
    if (!rows.length) form.appendChild(el('div', 'chan-api-none chat-status-dim', t('Agents cannot call this API until you grant it')));
    const list = el('div', 'chan-api-rows');
    const drawRows = () => {
      list.textContent = '';
      for (const r of rows) {
        const row = el('div', 'chan-api-row'); row.dataset.key = r.key;
        const roster = rosterFromApp(app).find((x) => x.key === r.key);
        const name = el('span', 'chan-api-who', r.key === 'everyone:*' ? t('All agents') : (roster && roster.name) || r.principal.name || r.principal.id);
        const sel = el('select', 'chan-api-tier'); sel.setAttribute('aria-label', t('API access'));
        for (const [v, w] of TIER_WORDS()) {
          // 完全信任 names ONE agent (src/channel-acl.js API_NAMED_ONLY) — on a group / All row the option stays, refused, saying why
          const never = v === 'write-all' && !String(r.key).startsWith('agent:');
          const o = el('option', '', never ? t('Full trust goes to one agent or conversation only; groups, rules and All agents go up to "Read + write, auto"') : w); o.value = v; o.disabled = never; if (v === r.tier && !never) o.selected = true; sel.appendChild(o);
        }
        if (r.tier === 'write-all') sel.classList.add('chan-api-trust');
        sel.addEventListener('change', () => { const was = r.tier; r.tier = sel.value; if (r.key === 'everyone:*') { r.allWrite = false; drawRows(); } else if ((was === 'write-all') !== (r.tier === 'write-all')) drawRows(); });
        const cap = el('input', 'chan-api-cap'); cap.type = 'number'; cap.min = '1'; cap.placeholder = '1000'; cap.value = r.perDay ? String(r.perDay) : ''; cap.title = t('Calls a day'); cap.setAttribute('aria-label', t('Calls a day'));
        cap.addEventListener('change', () => { const n = Math.min(100000, Math.floor(Number(cap.value))); r.perDay = n > 0 ? n : null; cap.value = r.perDay ? String(r.perDay) : ''; });   // as the hub keeps it (src/channel-api.js apiGrant): the number that is seen is the one that stands
        row.append(name, sel, cap);
        list.appendChild(row);
        const s = over && stands.find((x) => x.key === r.key);   // row B-708a: the person's own tier or number over another that stands
        if (s && (s.tier !== r.tier || (s.perDay || null) !== (r.perDay || null))) list.appendChild(nowLine([(TIER_WORDS().find(([v]) => v === s.tier) || [null, s.tier])[1], `${t('Calls a day')}: ${s.perDay || 1000}`].join(' · ')));
        if (r.tier === 'write-all') list.appendChild(el('div', 'chan-api-trust-note chan-api-trust', t('Only for an agent you fully trust; still logged, daily cap unchanged')));
        // ALL AGENTS: Read at most by default (src/channel-api.js EVERYONE_TIER) — a write tier for everyone is its own tick
        if (r.key === 'everyone:*' && r.tier !== 'read') {
          const lab = el('label', 'chan-api-allwrite'); const tick = el('input'); tick.type = 'checkbox'; tick.checked = !!r.allWrite;
          tick.addEventListener('change', () => { r.allWrite = tick.checked; });
          lab.append(tick, el('span', '', t('Let every agent write through this account — every conversation, not only the ones you picked')));
          list.appendChild(lab);
        }
      }
    };
    picker = principalPicker({
      items: () => (over ? rowsAgain(rosterFromApp(app), exPick.extra, over.before, p) : rosterFromApp(app)), app, multi: true, selected: rows.map((r) => r.key), placeholder: t('Add an agent or group…'), label: t('Add an agent or group'), everyone: { key: 'everyone:*' },
      except: { selected: p.except, held: exPick.except, extra: exPick.extra }, only: { keys: p.only },   // the chain's cure (C): the «仅本组» switch
      onChange: (keys) => {
        for (let i = rows.length - 1; i >= 0; i--) if (!keys.includes(rows[i].key)) rows.splice(i, 1);
        for (const k of keys) if (!rows.some((r) => r.key === k)) { const i = k.indexOf(':'); rows.push({ key: k, principal: { kind: k.slice(0, i), id: k.slice(i + 1) }, tier: 'read', perDay: null }); }   // D1: a new principal starts at Read
        drawRows(); syncUnexcept();
      },
    });
    form.append(...(over && p.beside ? [nowLine(whoNow(read, nameOf))] : []), picker.el, unexcept, list);
    drawRows(); syncUnexcept();
    body.appendChild(teams.node);
    // THE SENSITIVE LIST (read-only)
    // lane ui-plain-words (channels-accounts-18): the face says what happens in plain words; the vendor's raw patterns fold under «技术细节»
    const sens = el('div', 'chan-api-sensitive chat-status-dim', t('Deletes and a few sensitive calls always ask you first.'));
    const sensFold = techFold(['DELETE', ...(cur.sensitive || []).map(sensitiveWords)], { mono: true });
    if (sensFold) sens.appendChild(sensFold);
    // B-1e09: a storage's direct road — its sentence, and its rclone commands that always ask (a Google storage with its own client: both lists)
    if (Array.isArray(cur.rcloneSensitive)) { const rf = techFold(cur.rcloneSensitive.map(rcloneSensitiveWords), { mono: true }); if (rf) sens.appendChild(rf); }
    body.appendChild(sens);
    // ALWAYS ALLOWED (per conversation, revocable)
    body.appendChild(el('div', 'dialog-label', t('Always allowed')));
    const apiHeld = !!view && view.code === 'api_unread';   // r3193: the proposals (and the shapes) are UNREAD — never «none» on a held list
    if (!(cur.shapes || []).length) body.appendChild(el('div', 'chat-status-dim', apiHeld ? t('VibeSpace cannot read its API proposals right now, so none is shown here. Nothing is lost: they come back when they read (it tries again every few minutes); decisions wait until then.') : t('No call shapes are always allowed')));
    // row B-0b74: under the conversation as it is called now (`principal`); where nobody can say which that is, the line says that it lets nothing run
    const people = rosterFromApp(app), ofNow = (s) => { const x = people.find((r0) => r0.kind === 'agent' && `agent:${r0.id}` === s.principal); return s.unsaid || !x ? s.principalName || s.principal : x.name; };
    for (const s of cur.shapes || []) {
      const r = el('div', 'chan-api-shape'); r.dataset.key = s.id;
      const unsaid = s.unsaid === 'unread' ? t('Paused: VibeSpace cannot tell right now which conversation this belongs to. It looks again in a few minutes.') : s.unsaid ? t('Not in use any more: VibeSpace cannot tell which conversation this belongs to now, so such a call asks you again.') : '';
      r.append(el('code', '', s.shape), el('span', 'chat-status-dim', ` · ${ofNow(s)}${unsaid ? ` · ${unsaid}` : ''}`), button(t('Revoke'), async () => {   // its own row alone: the form above it holds what the person has not saved yet (row B-708a)
        const c = cur, a = await fetchJson(`/api/channels/api/shapes/${encodeURIComponent(s.id)}`, { method: 'DELETE' });
        if (!decidedNotSaved(a) && (!a || (a.error && a.code !== 'not-found'))) { showToast((a && a.error) || t('server unreachable'), { type: 'error' }); return; }   // (taken back, and not on the disk yet: that is no refusal)
        c.shapes = (c.shapes || []).filter((x) => x.id !== s.id);
        if (!c.shapes.length && r.parentNode) r.parentNode.insertBefore(el('div', 'chat-status-dim', t('No call shapes are always allowed')), r);
        r.remove();
      }));
      body.appendChild(r);
    }
    // r5809 (lane bl-proposals): ALLOWED FOR AN HOUR — each open hour window of this credential, with its Revoke (the window's own door)
    const wins = (view.windows || []).filter((w) => w.cred === cur.id);
    if (wins.length) {
      body.appendChild(el('div', 'dialog-label', t('Allowed for an hour')));
      const HOURW = { upload: t('uploads'), 'large-body': t('large requests') };
      // r5931 (e): a person never reads an id — the conversation by its name (one not open on this page is said so)
      const roster = rosterFromApp(app), convName = (id) => { const x = roster.find((r0) => r0.kind === 'agent' && String(r0.id) === String(id)); return x ? x.name : t('a conversation not open here'); };
      for (const w of wins) {
        const r = el('div', 'chan-api-shape chan-api-window'); r.dataset.key = `${w.conv}|${w.cls}`;
        // r5931 (h): what ran under it, with the door to the account's log (after its end, the log is where they are)
        const ranWords = !w.ran ? t('No call has run under it yet') : w.ran === 1 ? t('1 call ran under it') : t('{n} calls ran under it', { n: w.ran });
        const toLog = el('button', 'mounts-btn chan-api-window-log', t('See the API log')); toLog.type = 'button';
        toLog.addEventListener('click', (ev) => { ev.stopPropagation(); loadLog(); if (typeof logEl.scrollIntoView === 'function') logEl.scrollIntoView({ block: 'nearest' }); });
        r.append(el('span', '', t('{class} from {conversation} — until {time}', { class: HOURW[w.cls] || w.cls, conversation: convName(w.conv), time: when(w.until, { words: true }) })), button(t('Revoke'), async () => { const a = await fetchJson(`/api/channels/api/${encodeURIComponent(cur.id)}/windows`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conv: w.conv, cls: w.cls }) }); if (a && a.ok) r.remove(); else showToast((a && (G.pressRefusedWords(a.code, { t }) || a.error)) || t('The revoke got no answer — the window may still stand: press Revoke again'), { type: 'error' }); }));   // r5931 (d) / (i)
        r.insertBefore(el('span', 'chat-status-dim chan-api-window-ran', ranWords), r.lastChild); r.insertBefore(toLog, r.lastChild);   // before its Revoke
        body.appendChild(r);
      }
    }
    // WAITING FOR YOU — the proposal cards of this credential
    body.appendChild(el('div', 'dialog-label', t('Waiting for you')));
    const mine = (view.cards || []).filter((p) => p.cred === cur.id && p.status === 'pending');
    if (!mine.length) body.appendChild(el('div', 'chat-status-dim', apiHeld ? t('VibeSpace cannot read its API proposals right now, so none is shown here. Nothing is lost: they come back when they read (it tries again every few minutes); decisions wait until then.') : t('Nothing waits for you')));
    if (mine.length) {   // r5730 / r5731: ONE card a conversation (its calls its lines) — following the records, so a press's answer shows here too
      const groups = el('div', 'chat-api-cards chan-api-groups'); placeApiGroups(groups, mine); body.appendChild(groups);
      const off = onApiCards(null, (all) => { if (!groups.isConnected && groups._seen) { off(); return; } groups._seen = true; placeApiGroups(groups, all.filter((p) => p.cred === cur.id && p.status === 'pending')); });
    }
    // THE API LOG — the dialog's one box (above), re-read on every draw
    body.append(el('div', 'dialog-label', t('API log')), logEl);
    loadLog();
    const foot = el('div', 'dialog-footer');
    send = (id) => {
      const removeExcept = removedPicks().map((k) => principalOfRow(exRowOf(k))).filter(Boolean).map(pkOf);   // lane held-except-doors: each 除了 taken away, named
      return fetchJson(`/api/channels/api/${encodeURIComponent(id)}/grants`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ grants: wire(), except: exceptWire(), ...(removeExcept.length ? { removeExcept } : {}), base: cur.stamp }) });
    };
    foot.append(button(t('Cancel'), () => close()), button(t('Save'), onePress(saveGrants), 'mounts-btn mounts-btn-primary'));
    body.appendChild(foot);
    if (over && over.since) changed.say(over.since);
  };
  let of = null;   // the credential a Save is of: were another one looked at by its end, nothing is drawn over that
  const saves = savesOver({ read: () => held().read, picks: () => held().mine, ok: (r) => !!r && !r.error, left: () => changed.left(), hush: () => { changed.node.hidden = true; }, keep: (ex) => held().before?.keep(ex), send: () => send(of = cur.id),
    stands: async () => { let v = null; try { v = await fetchJson('/api/channels/api'); } catch { v = null; } const now = v && cur.id === of && (v.creds || []).find((x) => x.id === of); return now ? { ...readOf(now), now, v } : null; },
    see: (read, air, mine, s) => { const seen = seenAgain(read, air, mine, s); return { ...seen, same: seen.same && !otherwise(s.rows, mine.rows), as: (p) => seen.as(p) && !otherwise(p.rows, s.rows), read: { ...seen.read, rows: rowsKnown(read.rows, air.map((x) => x.rows), mine.rows) } }; },
    move: (s) => { view = s.v; cur = s.now; creds.splice(0, creds.length, ...s.v.creds); }, draw: (s, seen, mine, since) => { const before = held().before; view = s.v; cur = s.now; creds.splice(0, creds.length, ...s.v.creds); draw(); draw({ read: seen.read, mine, before, since }); } });
  // a refused write is SAID and the dialog stays (fetchJson never throws — its answer's error was read as a success)
  const endedName = (id) => { const x = rosterFromApp(app).find((r0) => r0.kind === 'agent' && String(r0.id) === String(id)); return x ? x.name : t('a conversation not open here'); };
  saveGrants = oneSave(async (since) => {
    const { r, got } = await saves.press(since);
    if (got === 'theirs' || got === 'left') return false;
    if (!decidedNotSaved(r) && (!r || r.error)) { const why = r && (r.code === 'except_unnamed' || r.code === LIST_CHANGED) ? t('This grant changed while the dialog was open — close it and open it again') : (r && r.error) || t('server unreachable'); showToast(why, { type: 'error' }); return why; }
    // r5982 (b): a save that ENDED a standing hour says so (taking access away ends the hour)
    for (const w of (r && Array.isArray(r.endedWindows) ? r.endedWindows : [])) showToast(t('This save ended the hour for {class} from {conversation} — taking access away ends it', { class: w.cls === 'large-body' ? t('large requests') : t('uploads'), conversation: endedName(w.conv) }), { type: 'warn' });
    sayLogOwed(r);   // the follow, G1 (主开发 r11562): the access changed, its «granted» / «lowered» line not on disk yet — said, never a clean save
    close();
    return true;
  }, () => [form]);
  draw();
  return dialog;
}

