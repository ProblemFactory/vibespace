// THE NEW PROFILE… DIALOG (lane browser-admin, 2026-10-01 — the owner: "不能手动创建profile"). ONE dialog, two doors:
// the Agent browser panel's "New profile…" and a conversation's picker rows "New persistent profile…" (which open it
// with the conversation's name prefilled and POST to the adopt route, so the conversation's own browser — and on the
// per-conversation-directory rung its logins — become the profile, exactly as before).
//
//   · name · the browser (every provider a row: its verdict for the chosen machine, in words) · the machine (this one / a paired machine, greyed WITH
//     the reason when the browser cannot run there) · the Chrome build (lane browser-admin 2a) · who can use it (THE
//     principal picker; default every conversation — owner ruling A);
//   · ONE POST with the fields (the existing route), a refusal said by its CODE beside the footer, the panel's list
//     gains the row in place (its keyed rows) and the new row is focused.
//
// The arithmetic is PURE (src/lib/browser-new-profile-model.js); the words are the device's t().
import { t } from './i18n.js';
import { needLine, needDoorButton, integrationDoor, settingsDoor, pluginsDoor } from './need-line.js'; // lane ui-needs-a-button (browser-profiles-4): the list's needs, once, with doors
import { fetchJson, showToast, createModalShell, copyText } from './utils.js';
import { btn, el, noteLine, noteText } from './channel-chrome.js';
import { principalPicker } from './principal-picker.js';
import { folderTail } from './principal-picker-model.js';
import { pickerRows, draftWho, draftUse, EVERYONE_KEY, allAgentsSentence, refusalWords as whoRefusalWords } from './browser-who-model.js';   // + the who list's own refusals (主开发 05:42Z (4): the Task Groups hold in the page's words)
import { nameHelpers } from './browser-who-dialog.js';
import { providerNeedsOf, providerChoices, machineChoices, createBody, createRefusalWords, adoptFormOf, cloneSourceChoices, cloneMachineVerdict } from './browser-new-profile-model.js';
import { providerRowsShown, roadOfChoice, copyLeftOutWords } from './browser-new-profile-model.js'; // lane ui-controls-and-bugs: a row nobody can pick here is not drawn; B-19a9: the chosen provider's road
import { buildRows, choiceOfRow, installHint, buildRefusalWords, buildRefusalDoorOf } from './browser-build-model.js'; // lane browser-admin 2a: the build section
import { downloadRow, mountDownloadPicker } from './browser-build-dialog.js'; // lane chrome-builds-download: "Download another build…"
import { enterSubmits } from './chat-enter-keys.js';
import { layRows } from './person-input.js';   // a row that stays is never taken out: a box in use keeps its caret
import { mountWayField } from './browser-way-field.js'; // row B-1c15: which way it goes out — this server, a proxy with its login (kept in the vault), or a paired computer
import { proxyWords, proxyDoor, PROXY_REFUSALS } from './browser-proxy-model.js';
import { showUnlock, showSetup } from './vault-unlock.js';

const DIALOG_ID = 'browser-new-profile-dialog';
const jsonPost = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

/**
 * Open the dialog. `{label, fromSession, onCreated}` — `fromSession` = a live session row (the picker's door): the
 * POST goes to the adopt route with its id, and on the per-conversation-directory rung (`browserVariant === 'C'`) the
 * browser and machine are the conversation's own (said, not offered). Returns the handle (the heavy suite drives it).
 */
export function openNewProfileDialog(app, { label = '', fromSession = null, who: whoBefore = null, onCreated = null, onDismissed = null, opener = 'person' } = {}) {
  const adopt = adoptFormOf(fromSession); // verify r1 (F7): the server's plan (the picker asked it), never the rung's guess
  const st = { cloneKey: 'none', cloneSources: null, cloneFor: undefined, providers: [], machines: [{ hostId: 'local' }], hostRows: null, provider: 'chromium', host: null, busy: false, closed: false, created: false, handoff: false, builds: { pending: true }, buildsFor: undefined, buildKey: 'default', buildHint: null };
  const names = nameHelpers(app);
  const sb = (app && app.sidebar) || {};
  // not the subject: whoBefore — whom the form before this one had picked, { selected, rows } (it is closed by then): the list a person narrowed is never opened anew as everyone
  // not the subject: label — the name a new profile starts with (ONE «New profile» form — asked again it is raised, what was typed kept)
  const shell = createModalShell({ id: DIALOG_ID, key: fromSession ? `adopt:${fromSession.webuiId}` : 'new', opener, title: adopt ? t('New persistent profile') : t('New profile'), dialogClass: 'bwho-dialog bnew-dialog', bodyClass: 'bwho-body bnew-body', escapeToClose: true,
    onClose: () => { st.closed = true; try { picker.close(); } catch { /* none */ } try { proxyField.stop(); } catch { /* none */ } try { app.ws?.offGlobal?.(onGlobal); } catch { /* none */ } if (!st.created && !st.handoff) { try { onDismissed?.(); } catch { /* none */ } } }, kind: 'form' }); // (verify r3: a handoff to the reopened dialog is no dismissal)
  if (shell.raised) return shell.overlay._newProfile || { shell, close: () => shell.close() };   // raised: the same conversation's (or the plain) New profile, as it was
  const body = shell.body;

  // ── the name ──
  const nameRow = el('label', 'bnew-field');
  nameRow.appendChild(el('span', 'bnew-field-head', t('Name')));
  const nameInput = document.createElement('input');
  nameInput.type = 'text'; nameInput.className = 'bnew-label'; nameInput.maxLength = 80; nameInput.value = String(label || '');
  nameInput.placeholder = t('e.g. Work account');
  nameInput.setAttribute('aria-label', t('Name'));
  nameRow.appendChild(nameInput);
  body.appendChild(nameRow);

  // ── the browser + the machine (an adopted directory keeps both: said, not offered) ──
  const provWrap = el('div', 'bnew-section');
  const machWrap = el('div', 'bnew-section');
  const portRow = el('label', 'bnew-field bnew-port-row');
  const portInput = document.createElement('input');
  portInput.type = 'text'; portInput.inputMode = 'numeric'; portInput.className = 'bnew-port'; portInput.placeholder = '9222';
  portRow.append(el('span', 'bnew-field-head', t('Debugging port')), portInput);
  if (adopt === 'keep') {
    body.appendChild(el('div', 'bnew-keep chat-status-dim', t("Keeps this conversation's browser and its logins — Chromium on this computer.")));
  } else {
    // verify r2 (H3): the empty form says so too — the picker's row no longer claims either
    if (adopt === 'empty') body.appendChild(el('div', 'bnew-keep chat-status-dim', t("A new, empty profile — this conversation's own browser is not moved; you sign in once in the new one.")));
    provWrap.appendChild(el('div', 'bnew-section-head', t('Browser')));
    const provList = el('div', 'bwho-answers bnew-providers'); provList.setAttribute('role', 'radiogroup'); provList.setAttribute('aria-label', t('Browser'));
    provWrap.appendChild(provList);
    provWrap.appendChild(el('div', 'bnew-provider-needs'));   // lane ui-needs-a-button: the list's needs under it, each with its door
    provWrap.appendChild(portRow);
    machWrap.appendChild(el('div', 'bnew-section-head', t('Runs on')));
    const machList = el('div', 'bwho-answers bnew-machines'); machList.setAttribute('role', 'radiogroup'); machList.setAttribute('aria-label', t('Runs on'));
    machWrap.appendChild(machList);
    body.append(provWrap, machWrap);
  }
  // ── lane browser-admin 2a: the Chrome build (a Chromium profile only; the chosen machine's builds) ──
  const buildWrap = el('div', 'bnew-section bnew-builds-wrap');
  const buildList = el('div', 'bwho-answers bnew-builds'); buildList.setAttribute('role', 'radiogroup'); buildList.setAttribute('aria-label', t('Chrome build'));
  const buildHint = el('div', 'bbuild-hint chat-status-dim');
  buildWrap.append(el('div', 'bnew-section-head', t('Chrome build')), buildList, buildHint);
  // lane chrome-builds-download: the picker opens in the build section (the rows step aside); a landed build comes back picked
  const buildPicker = el('div', 'bbuild-picker'); buildPicker.style.display = 'none'; buildWrap.appendChild(buildPicker);
  let buildPick = null;
  const openBuildPicker = () => { buildList.style.display = 'none'; buildHint.style.display = 'none'; buildPicker.style.display = ''; buildPick = mountDownloadPicker(buildPicker, { onBack: () => closeBuildPicker(), onDownloaded: (v) => { closeBuildPicker(); st.buildKey = 'v:' + v; st.buildsFor = undefined; loadBuilds(); picked(3); } }); };
  const closeBuildPicker = () => { buildPick?.stop(); buildPick = null; buildPicker.replaceChildren(); buildPicker.style.display = 'none'; buildList.style.display = ''; drawBuilds(); };
  let buildPath = null;
  // ── lane browser-profile-clone (B-9669): "Copy logins from" — every named profile on the chosen machine, its state in words;
  // a picked one makes the new profile a one-time copy of its folder (its browser and build come with it) ──
  const cloneWrap = el('div', 'bnew-section bnew-clone-wrap');
  const cloneList = el('div', 'bwho-answers bnew-clones'); cloneList.setAttribute('role', 'radiogroup'); cloneList.setAttribute('aria-label', t('Copy logins from'));
  const cloneHint = el('div', 'bnew-clone-hint chat-status-dim');
  cloneWrap.append(el('div', 'bnew-section-head', t('Copy logins from')), cloneList, cloneHint);
  if (!fromSession) body.appendChild(cloneWrap);
  if (adopt !== 'keep') body.appendChild(buildWrap);

  // ── who can use it (THE principal picker, as in the who dialog) ──
  const whoHead = el('div', 'bnew-section-head', t('Who can use it'));
  // ONE control, as in "Who can use it" (lane everyone-principal, folded in at the 2.369.202 integration — the two radios
  // "All my conversations" / "Only these" are gone): THE principal picker, ALL AGENTS first and picked by default
  // (= the profile's `use.mode:'all'`); the sentence above it says what the pick means
  const meaning = el('div', 'bwho-meaning agents-note');
  const copyNote = el('div', 'bwho-meaning agents-note bnew-copy-note');
  body.append(whoHead, meaning);
  let model = null;
  const rowsNow = () => {
    model = pickerRows({ use: { mode: 'all' }, usedBy: [] }, {
      sessions: (sb._webuiSessions || []).map((s) => ({ ...s, name: names.nameOfLive(s) || s.name })),
      groups: sb._tasks || [], groupsOfSession: (s) => (typeof sb._getSessionTaskGroups === 'function' ? sb._getSessionTaskGroups(s) || [] : []),
      folderTail, nameOfConversation: names.nameOfConversation, t,
    });
    const from = fromSession && fromSession.webuiId, said = from ? copyLeftOutWords((sb._webuiSessions || []).find((s) => s && s.id === from), model.wire.has(`session:${from}`), t) : '';
    if (copyNote.textContent !== said) copyNote.textContent = said;
    copyNote.style.display = said ? '' : 'none';
    return model.rows;
  };
  rowsNow();
  // the picker's door: the conversation that asked is the first pick when the list is narrowed
  const initial = fromSession && fromSession.webuiId ? [`session:${fromSession.webuiId}`].filter((k) => model.wire.has(k)) : [];
  const pickWrap = el('div', 'bwho-pick');
  const canPick = (k) => k === EVERYONE_KEY || model.wire.has(k), before = whoBefore ? whoBefore.selected : null;
  const ended = before ? before.filter((k) => !canPick(k)).map((k) => (whoBefore.rows.find((r) => String(r.key) === k) || {}).name || k) : [];   // picked in the form before this one, ended since: said below
  const picker = principalPicker({ items: () => rowsNow(), app, multi: true, selected: before ? before.filter(canPick) : [...model.selected, ...initial],
    placeholder: t('Add a conversation or Task Group…'), label: t('Who can use it'),
    emptyText: t('No conversation is running and there is no Task Group to pick'),
    everyone: { key: EVERYONE_KEY },
    onChange: () => { syncWho(); proxyField.whoChanged(); } });
  pickWrap.appendChild(picker.el);
  body.append(pickWrap, copyNote);
  const whoMode = () => (picker.selected().includes(EVERYONE_KEY) ? 'all' : 'only');
  const syncWho = () => {
    const sentence = whoMode() === 'all'
      ? allAgentsSentence(st.host ? roadOfChoice({ roads: st.hostRoads, road: st.hostRoad }, st.provider) : roadOfChoice({ roads: st.roads, road: st.road }, st.provider), t)   // (lane chrome-157: the road a new profile here would take — B-19a9 r2669 (3): FOR THE PROVIDER CHOSEN)
      : t('Pick conversations and Task Groups. A Task Group means every conversation in it — bound to it or started in its folders — now or later.');
    if (meaning.textContent !== sentence) meaning.textContent = sentence;
  };
  syncWho();

  // ── B-8b87: THE PROXY — the address alone and its login from the vault; offered for a browser THIS machine starts (a paired
  //    machine's, or one VibeSpace only connects to, takes none — the server refuses it by name too) ──
  const proxyWrap = el('div', 'bnew-proxy');
  const proxyField = mountWayField(proxyWrap, { app, who: () => { const use = draftUse(picker.selected(), model && model.wire); return use ? { use } : null; }, fetchJson });
  body.appendChild(proxyWrap);
  const proxyOffered = () => adopt !== 'keep' && !st.host && st.provider !== 'cdp' && !/^cloud:/.test(String(st.provider || ''));   // B-8b87 cure: a cloud browser runs at its vendor
  const syncProxy = () => { proxyWrap.style.display = proxyOffered() ? '' : 'none'; };

  // ── the refusal line + the footer ──
  const refusal = noteLine('bwho-refusal bnew-refusal', '', { warn: true });
  refusal.style.display = 'none';
  // B-8b87 round 3: a locked (or never set up) vault's refusal carries ITS press here too — Unlock… / Set up the vault…
  const door = btn('', () => { try { (door.dataset.door === 'setup' ? showSetup : showUnlock)(); } catch { /* the vault's own window */ } }, 'bproxy-door');
  door.style.display = 'none';
  const notes = el('div', 'bwho-notes'); notes.append(refusal, door);
  const footer = el('div', 'dialog-footer bwho-footer');
  const cancel = btn(t('Cancel'), () => shell.close(), 'bnew-cancel');
  const create = btn(adopt ? t('Create and use it here') : t('Create'), () => doCreate(), 'mounts-btn-primary bnew-create');
  footer.append(cancel, create);
  shell.dialog.append(notes, footer);
  const say = (text, which = null) => { noteText(refusal, text || ''); refusal.style.display = text ? '' : 'none'; notes.style.display = text ? '' : 'none'; door.dataset.door = which || ''; door.textContent = which === 'setup' ? t('Set up the vault…') : t('Unlock…'); door.style.display = text && which && which !== 'move' ? '' : 'none'; };   // B-7aef: «move» needs a saved profile — none here yet
  say(ended.map((name) => t('{name} cannot be picked any more', { name })).join(' · '));

  // ── drawing the two lists (keyed by id: a re-draw after a broadcast patches the rows, the choice stays) ──
  function providerRowsNow() {
    const rows = st.host ? (st.hostRows || st.providers) : st.providers;
    return providerRowsShown(providerChoices({ providers: rows, host: st.host, t }), rows, { host: st.host });
  }
  function drawProviders() {
    if (adopt === 'keep') return;
    const list = provWrap.querySelector('.bnew-providers');
    const { rows: choices, windowLeftOut } = providerRowsNow();
    // the one line after the list (the walk: «你桌面上的一个窗口» greyed among the browsers): where a desktop window is handed over
    let leftLine = provWrap.querySelector('.bnew-provider-left');
    if (windowLeftOut && !leftLine) { leftLine = el('div', 'bnew-provider-left bwho-answer-sub', t('To hand a window on your desktop to an agent, choose «Share with agent…» in that window’s menu.')); list.after(leftLine); }
    else if (!windowLeftOut && leftLine) leftLine.remove();
    if (!choices.some((c) => c.id === st.provider && c.pickable)) st.provider = (choices.find((c) => c.pickable) || { id: 'chromium' }).id;
    const keep = new Map([...list.children].map((n) => [n.dataset.provider, n]));
    const order = [];
    for (const c of choices) {
      let row = keep.get(c.id);
      if (!row) {
        row = el('label', 'bwho-answer bnew-provider'); row.dataset.provider = c.id;
        const input = document.createElement('input'); input.type = 'radio'; input.name = 'bnew-provider'; input.value = c.id; input.className = 'bwho-radio';
        input.onchange = () => { st.provider = c.id; drawProviders(); drawMachines(); drawBuilds(); picked(0); };
        const text = el('span', 'bwho-answer-text');
        text.append(el('span', 'bwho-answer-head'), el('span', 'bwho-answer-sub bnew-blurb'), el('span', 'bwho-answer-sub bnew-note'));
        row.append(input, text);
      }
      const input = row.querySelector('input');
      input.disabled = !c.pickable; input.checked = c.pickable && c.id === st.provider;
      row.classList.toggle('is-off', !c.pickable);
      row.dataset.state = c.state;
      const [head, blurb, note] = row.querySelectorAll('.bwho-answer-text > span');
      if (head.textContent !== c.name) head.textContent = c.name;
      const bl = c.blurb || ''; if (blurb.textContent !== bl) blurb.textContent = bl; blurb.style.display = bl ? '' : 'none';
      const nt = c.note || ''; if (note.textContent !== nt) note.textContent = nt; note.style.display = nt ? '' : 'none';
      order.push(row);
    }
    layRows(list, order);
    const needsBox = provWrap.querySelector('.bnew-provider-needs');
    if (needsBox) needsBox.replaceChildren(...providerNeedsOf(choices, { chosen: st.provider, t }).map((n) => needLine({ words: n.words, tone: 'need', doors: [n.integration ? integrationDoor(app, n.integration, { label: t('Open Integrations…'), kind: 'secondary' }) : settingsDoor(app, n.setting, { label: t('Turn on…'), kind: 'secondary' })] })));
    portRow.style.display = st.provider === 'cdp' ? '' : 'none';
  }
  function drawMachines() {
    try { syncProxy(); } catch { /* drawn before the proxy section */ }
    if (adopt === 'keep') return;
    const list = machWrap.querySelector('.bnew-machines');
    const chosen = (st.hostRows || []).find((r) => r && r.id === st.provider);
    const choices = machineChoices({ machines: st.machines, providerOnHost: chosen ? (chosen.onHost || null) : null, ready: st.ready || null, t });
    if (!choices.some((m) => m.hostId === st.host && m.pickable)) { if (st.host) st.buildKey = 'default'; st.host = null; }
    const keep = new Map([...list.children].map((n) => [n.dataset.host, n]));
    const order = [];
    for (const m of choices) {
      const key = m.hostId || 'local';
      let row = keep.get(key);
      if (!row) {
        row = el('label', 'bwho-answer bnew-machine'); row.dataset.host = key;
        const input = document.createElement('input'); input.type = 'radio'; input.name = 'bnew-machine'; input.value = key; input.className = 'bwho-radio';
        input.onchange = () => { st.host = m.hostId; st.buildKey = 'default'; drawProviders(); drawMachines(); loadBuilds(); loadClones(); picked(1); };
        const text = el('span', 'bwho-answer-text'); text.append(el('span', 'bwho-answer-head'), el('span', 'bwho-answer-sub bnew-note'));
        row.append(input, text);
      }
      const input = row.querySelector('input');
      input.disabled = !m.pickable; input.checked = m.pickable && (m.hostId || null) === (st.host || null);
      row.classList.toggle('is-off', !m.pickable);
      row.dataset.state = m.state;
      const [head, note] = row.querySelectorAll('.bwho-answer-text > span');
      if (head.textContent !== m.name) head.textContent = m.name;
      const nt = m.note || ''; if (note.textContent !== nt) note.textContent = nt; note.style.display = nt ? '' : 'none';
      // lane remote-profile-start: no browser there — the ONE command for that machine, shown and copyable
      let sp = row.querySelector('.bnew-step');
      if (m.step && !sp) { sp = el('span', 'bwho-answer-sub bnew-step'); const code = el('code', 'bnew-step-cmd'); const cp = btn(t('Copy'), () => { copyText(code.textContent || ''); showToast(t('Copied'), { duration: 2000 }); }, 'bnew-step-copy'); sp.append(code, ' ', cp); row.querySelector('.bwho-answer-text').appendChild(sp); }
      if (sp) { sp.style.display = m.step ? '' : 'none'; const code = sp.querySelector('.bnew-step-cmd'); const cmd = m.step ? m.step.command : ''; if (code.textContent !== cmd) code.textContent = cmd; }
      order.push(row);
    }
    layRows(list, order);
    // one machine (this one) says nothing worth a choice — the section is shown only when there is something to pick
    machWrap.style.display = choices.length > 1 ? '' : 'none';
    try { syncWho(); } catch { /* drawn before the picker */ }   // B-19a9 r2669 (3): the provider or the machine changed — the sentence follows ITS road
  }

  // lane dc-browser-providers: a Chrome build is offered by the picked row's `buildChoice` cell (the /providers rows) — no
  // rows yet (or none readable) = the default provider's, which offers one
  const buildChoiceOf = (id) => { const r = st.providers.find((x) => x && x.id === id); return r ? !!r.buildChoice : !st.providers.length; };
  function drawBuilds() {
    try { syncProxy(); } catch { /* drawn before the proxy section */ }
    if (adopt === 'keep') return;
    if (!fromSession && st.cloneKey !== 'none') { buildWrap.style.display = 'none'; return; } // lane browser-profile-clone: a copy runs its source's build
    const show = buildChoiceOf(st.provider);
    buildWrap.style.display = show ? '' : 'none';
    buildWrap.setAttribute('aria-busy', st.builds && st.builds.pending ? 'true' : 'false'); // the list is asked, not answered yet
    if (!show) return;
    const rows = buildRows(st.builds, { choice: null, local: !st.host, machine: st.host || '', t, download: st.buildDownload || null });
    if (!(st.builds && st.builds.pending) && !rows.some((r) => r.key === st.buildKey && r.pickable)) st.buildKey = 'default';   // (while the list is asked the pick stands: a build just downloaded among them)
    const keep = new Map([...buildList.children].map((n) => [n.dataset.key, n]));
    const order = [];
    for (const r of rows) {
      let row = keep.get(r.key);
      if (r.kind === 'note') { if (!row) { row = el('div', 'bbuild-note chat-status-dim'); row.dataset.key = r.key; } if (row.textContent !== r.label) row.textContent = r.label; order.push(row); continue; }
      if (r.kind === 'download') { order.push(row || downloadRow(r, openBuildPicker)); continue; }
      if (!row) {
        row = el('label', 'bwho-answer bnew-build'); row.dataset.key = r.key;
        const input = document.createElement('input'); input.type = 'radio'; input.name = 'bnew-build'; input.value = r.key; input.className = 'bwho-radio';
        input.onchange = () => { st.buildKey = r.key; if (r.kind === 'path' && buildPath) buildPath.focus(); picked(3); };
        const text = el('span', 'bwho-answer-text'); text.append(el('span', 'bwho-answer-head'), el('span', 'bwho-answer-sub bnew-note'));
        if (r.kind === 'path') { buildPath = document.createElement('input'); buildPath.type = 'text'; buildPath.className = 'bbuild-path'; buildPath.placeholder = '/opt/chrome/chrome'; buildPath.addEventListener('focus', () => { st.buildKey = 'path'; const i = row.querySelector('input[type=radio]'); if (i) i.checked = true; picked(3); }); text.appendChild(buildPath); }
        row.append(input, text);
      }
      const input = row.querySelector('input[type=radio]');
      input.disabled = !r.pickable; input.checked = r.pickable && r.key === st.buildKey;
      row.classList.toggle('is-off', !r.pickable);
      const [head, note] = row.querySelectorAll('.bwho-answer-text > span');
      if (head.textContent !== r.label) head.textContent = r.label;
      const nt = r.note || ''; if (note.textContent !== nt) note.textContent = nt; note.style.display = nt ? '' : 'none';
      order.push(row);
    }
    layRows(buildList, order);
    const h = installHint({ command: st.buildHint, local: !st.host, download: st.buildDownload || null }, t) || '';
    if (buildHint.textContent !== h) buildHint.textContent = h;
    buildHint.style.display = h ? '' : 'none';
  }
  /** lane browser-profile-clone: the section's rows for the chosen machine (a paired machine that cannot copy says why) */
  function drawClones() {
    if (fromSession) return;
    const machine = st.host ? (st.machines || []).find((m) => m && m.hostId === st.host) || { hostId: st.host } : null;
    const mv = cloneMachineVerdict(machine, { t });
    const rows = mv.ok ? cloneSourceChoices({ sources: st.cloneSources || [], t }) : cloneSourceChoices({ sources: [], t });
    if (!rows.some((r) => r.key === st.cloneKey && r.pickable)) st.cloneKey = 'none';
    const keep = new Map([...cloneList.children].map((n) => [n.dataset.key, n]));
    const order = [];
    for (const r of rows) {
      let row = keep.get(r.key);
      if (!row) {
        row = el('label', 'bwho-answer bnew-clone'); row.dataset.key = r.key;
        const input = document.createElement('input'); input.type = 'radio'; input.name = 'bnew-clone'; input.value = r.key; input.className = 'bwho-radio';
        input.onchange = () => { st.cloneKey = r.key; drawClones(); picked(2); };
        const text = el('span', 'bwho-answer-text'); text.append(el('span', 'bwho-answer-head'), el('span', 'bwho-answer-sub bnew-note'));
        row.append(input, text);
      }
      const input = row.querySelector('input');
      input.disabled = !r.pickable; input.checked = r.pickable && r.key === st.cloneKey;
      row.classList.toggle('is-off', !r.pickable);
      row.dataset.state = r.state;
      const [head, note] = row.querySelectorAll('.bwho-answer-text > span');
      if (head.textContent !== r.name) head.textContent = r.name;
      const nt = r.note || ''; if (note.textContent !== nt) note.textContent = nt; note.style.display = nt ? '' : 'none';
      order.push(row);
    }
    layRows(cloneList, order);
    const src = rows.find((r) => r.key === st.cloneKey && r.id);
    const hint = !mv.ok ? mv.note
      : st.cloneSources === null ? t('Reading the profiles on this machine…')
      : src ? t('A one-time copy of {source}: the same browser and build; signing in or out later in either one does not change the other.', { source: src.name })
      : rows.length > 1 ? '' : t('No profile on this machine to copy from yet.');
    if (cloneHint.textContent !== hint) cloneHint.textContent = hint;
    cloneHint.style.display = hint ? '' : 'none';
    // a copy runs its source's browser and build — the two sections step aside while one is picked
    provWrap.style.display = src ? 'none' : '';
    if (src) buildWrap.style.display = 'none'; else drawBuilds();
  }
  async function loadClones() {
    if (fromSession) return;
    const h = st.host || null, again = st.cloneFor === h && st.cloneSources;   // the same machine's list read again: the rows stay while it is asked
    st.cloneFor = h; if (!again) st.cloneSources = null; drawClones();
    const r = await fetchJson('/api/browser/clone-sources' + (h ? `?host=${encodeURIComponent(h)}` : ''));
    if (st.closed || st.cloneFor !== h) return;
    st.cloneSources = r && Array.isArray(r.sources) ? r.sources : again || [];
    drawClones(); settle();
  }
  /** the chosen machine's builds (asked again when the machine changes; a paired machine's through its agent) */
  async function loadBuilds({ byItself = false } = {}) {
    if (adopt === 'keep') return;
    const h = st.host || null;
    if (st.buildsFor === h) { drawBuilds(); return; }
    st.buildsFor = h;
    st.builds = { pending: true }; st.buildHint = null; st.buildDownload = null; drawBuilds(); // never the last machine's list while this one's is asked
    const r = await fetchJson('/api/browser/builds' + (h ? `?host=${encodeURIComponent(h)}` : ''), { byItself });   // a pick is a press; the facts read again are the page's own
    if (h && r && !r.error && r.ready) st.ready = { ...st.ready, [h]: r.ready };   // …and what the pick itself read there
    if (st.closed || st.buildsFor !== h) return;
    st.builds = r && !r.error ? r.listing : (r && r.code ? { ok: false, code: r.code, error: r.error } : null);
    st.buildHint = r && !r.error ? r.installCommand : null;
    st.buildDownload = r && !r.error ? r.download || null : null;
    drawBuilds(); settle();
    // row B-0577: the pick opened a machine whose own list had held it back: its row is read again
    if (h && (st.machines || []).some((m) => m && m.hostId === h && m.agentHeld)) { const mv = await fetchJson(`/api/desktop/machines?fresh=1&host=${encodeURIComponent(h)}`); if (st.closed || st.host !== h) return; if (mv && Array.isArray(mv.machines)) { st.machines = mv.machines; drawMachines(); if (st.host !== h) { drawProviders(); loadBuilds({ byItself: true }); loadClones(); } settle(); } }   // (it cannot run one after all: said by name, as any pick that is gone)
  }
  async function loadFacts() {
    const [pv, mv] = await Promise.all([fetchJson('/api/browser/providers'), fetchJson('/api/desktop/machines')]);
    st.road = pv && pv.road ? pv.road : null;   // (lane chrome-157: the road a new profile on this machine would take)
    st.roads = pv && pv.roads && typeof pv.roads === 'object' ? pv.roads : null;   // B-19a9 r2669 (3): …for each provider
    try { syncWho(); } catch { /* drawn before the picker */ }
    if (st.closed) return;
    st.providers = pv && Array.isArray(pv.providers) ? pv.providers : st.providers;   // a list not read keeps the one before it
    st.machines = mv && Array.isArray(mv.machines) ? mv.machines : st.machines;
    // a paired machine's verdicts (the structural rules — a key that cannot leave this computer, a browser with no remote
    // transport — are the same on every paired machine): asked once, of the first machine that could run one
    const remote = st.machines.find((m) => m && m.hostId && m.hostId !== 'local');
    if (remote) { const hv = await fetchJson(`/api/browser/providers?host=${encodeURIComponent(remote.hostId)}`); if (st.closed) return; st.hostRoad = hv && hv.road ? hv.road : 'remote'; st.hostRoads = hv && hv.roads && typeof hv.roads === 'object' ? hv.roads : null; st.hostRows = hv && Array.isArray(hv.providers) ? hv.providers : null; }
    // lane remote-profile-start: can a browser run on each paired machine at all (its CLI, a Chrome) — its own answer, asked once per open
    const serving = st.machines.filter((m) => m && m.hostId && m.hostId !== 'local' && m.connected && !m.agentHeld && Array.isArray(m.capabilities) && m.capabilities.includes('browser-serve'));
    if (serving.length) { const rs = await Promise.all(serving.map((m) => fetchJson(`/api/browser/builds?host=${encodeURIComponent(m.hostId)}`, { byItself: true }))); if (st.closed) return; st.ready = {};   /* row B-0577: nobody picked these machines yet: a look of the page's own opens none that its list holds */ serving.forEach((m, i) => { const r = rs[i]; if (r && !r.error && r.ready) st.ready[m.hostId] = r.ready; }); }
    if (!st.providers.length && !(pv && pv.error)) st.providers = [{ id: 'chromium', buildChoice: true, control: { ok: true } }];
    if (pv && pv.error) say(t('Could not read which browsers this VibeSpace offers — {reason}', { reason: String(pv.error) }));
    drawProviders(); drawMachines(); loadBuilds({ byItself: true }); loadClones(); settle();
  }
  // WHAT THE PERSON PICKED STANDS OVER A PUSH (r18451): every change of a profile reads these lists again. A pick that one of them no longer has
  // falls to another row — by name, and the next Create sends nothing. `picks`: the rows as the person's last press left them.
  const PICKS = [['provider', provWrap, () => st.provider], ['host', machWrap, () => st.host || 'local'], ['key', cloneWrap, () => st.cloneKey], ['key', buildWrap, () => st.buildKey]];
  const picksNow = () => PICKS.map(([attr, wrap, keyOf]) => { const key = keyOf(), row = [...wrap.querySelectorAll('.bwho-answer')].find((n) => n.dataset[attr] === key); return { key, name: row ? row.querySelector('.bwho-answer-head').textContent : key }; });
  let picks = null, lost = null, told = false;   // told: a refused Create names it already (it read the list again)
  function picked(at) { picks = picksNow(); if (lost && lost.at === at) { lost = null; say(''); } }   // `at`: the list pressed in; only a press in the list that lost its pick answers it
  function settle() {
    if (!picks || st.closed) return;
    const now = picksNow(), i = now.findIndex((p, k) => p.key !== picks[k].key);   // the first one alone: another machine has other builds and profiles
    if (i >= 0) { lost = { at: i, name: picks[i].name, now: now[i].name }; if (!told) say(t('“{name}” is no longer on offer: “{now}” is chosen now.', lost)); }
    picks = now; told = false;
  }
  const onGlobal = (m) => { if (!st.closed && m && m.type === 'browser-profiles-updated') loadFacts(); };
  app.ws?.onGlobal?.(onGlobal);

  async function doCreate() {
    if (st.busy) return;
    if (lost) { say(t('“{name}” is no longer on offer: “{now}” is chosen now. Nothing was created; press Create again to go on with it.', lost)); lost = null; return; }
    rowsNow();   // who runs at this moment
    const sel = picker.selected();
    // somebody picked who has ended since: said by name, and nothing is made with fewer than the person chose until they press again
    const gone = whoMode() === 'only' ? sel.filter((k) => !canPick(k)) : [];
    if (gone.length) { say(t('{names} cannot be picked any more. Nothing was created; press Create again to go on without.', { names: gone.map((k) => picker.nameOf(k)).join(', ') })); picker.setSelected(sel.filter(canPick)); syncWho(); return; }
    const who = whoMode() === 'only' ? draftWho(sel, model.wire) : [];
    // lane browser-admin 2a: the build chosen for a Chromium profile (a path row with no absolute path is said, nothing sent)
    let browser = null;
    if (adopt !== 'keep' && buildChoiceOf(st.provider) && st.buildKey !== 'default') {
      const row = buildRows(st.builds, { choice: null, local: !st.host, t }).find((r) => r.key === st.buildKey);
      browser = choiceOfRow(row, buildPath ? buildPath.value : '');
      if (!browser) { say(buildRefusalWords({ code: 'browser_choice_invalid' }, t)); if (buildPath) buildPath.focus(); return; }
    }
    const cloneFrom = !fromSession && st.cloneKey && st.cloneKey !== 'none' ? st.cloneKey : null;
    // B-8b87: the proxy read first — a new login is saved INTO the vault now (its password never rides the profile's request)
    // B-8b87 cure: BUSY before the login is saved — a second press while it is saved sends no second create
    st.busy = true; create.disabled = true;
    const unbusy = () => { st.busy = false; create.disabled = false; };
    const pv = proxyOffered() ? await proxyField.read() : { ok: true, proxy: null, proxyCredential: null, exitVia: null };
    if (st.closed) return;
    if (!pv.ok) { unbusy(); say(proxyWords(pv.code, t, pv.error, { act: 'save', word: pv.word }), proxyDoor(pv.code, pv.word)); if (pv.focus) pv.focus.focus(); return; }
    const c = createBody({ label: nameInput.value, provider: st.provider, host: st.host, cdpPort: portInput.value, mode: whoMode(), who, adopt, browser, cloneFrom, proxy: pv.proxy, proxyCredential: pv.proxyCredential, exitVia: pv.exitVia });
    if (!c.ok) { unbusy(); say(createRefusalWords({ code: c.code }, t)); (c.field === 'label' ? nameInput : c.field === 'cdpPort' ? portInput : picker).focus(); return; }
    st.busy = true; create.disabled = true; cancel.disabled = true; picker.setBusy(true);
    const cloneName = cloneFrom ? String(((st.cloneSources || []).find((x) => x && x.id === cloneFrom) || {}).label || cloneFrom) : '';
    if (cloneFrom) { cloneHint.textContent = t('Copying {source}… the new profile appears when it is done.', { source: cloneName }); cloneHint.style.display = ''; cloneWrap.setAttribute('aria-busy', 'true'); create.textContent = t('Copying…'); }
    const r = fromSession
      ? await fetchJson('/api/browser/adopt', jsonPost({ sessionId: fromSession.webuiId, ...c.body }))
      : await fetchJson('/api/browser/profiles', jsonPost(c.body));
    if (st.closed) return;
    st.busy = false; create.disabled = false; cancel.disabled = false; picker.setBusy(false);
    if (cloneFrom) { cloneWrap.setAttribute('aria-busy', 'false'); create.textContent = t('Create'); drawClones(); }
    if (!r || r.error) {
      if (cloneFrom && r && (r.code === 'source_leased' || r.code === 'source_not_found' || r.code === 'source_still_running')) { told = true; loadClones(); } // the rows say the state that refused
      // verify r3 (Y4): the conversation's browser changed since this dialog drew its form (409 adopt_form_changed) — the
      // dialog is REOPENED on the form the server names now (`now`), the typed name kept, the same doors; never left on a
      // form every Create would refuse again (the user had to Cancel and find the row himself)
      if (r && r.code === 'adopt_form_changed' && fromSession && (r.now === 'keep' || r.now === 'empty')) {
        showToast(createRefusalWords(r, t), { type: 'warn', duration: 8000 });
        st.handoff = true; shell.close();
        openNewProfileDialog(app, { label: nameInput.value, fromSession: { ...fromSession, adoptKeeps: r.now === 'keep' }, who: { selected: picker.selected(), rows: picker.knownRows() }, onCreated, onDismissed, opener: 'person' });   // (the person's Create press re-opens it: in front, as it was — r3's 'system' put it behind their window; a field they moved on to and type in keeps its keys through typedLast; lane dialog-yield r4)
        return;
      }
      if (r && r.code === 'no_browser_key' && !r.name && fromSession) r.name = String(fromSession.webuiName || fromSession.name || '');   // the conversation this dialog was opened from: its door names none
      const pw = r && PROXY_REFUSALS.includes(r.code) ? proxyWords(r.code, t, '', { act: 'save', word: r.word }) : '';
      say(pw || createRefusalWords(r, t) || buildRefusalWords(r, t) || whoRefusalWords(r, t) || (t('Could not create the profile') + ' — ' + ((r && r.error) || t('server unreachable'))), pw ? proxyDoor(r.code, r.word) : null);
      if (buildRefusalDoorOf(r) === 'plugins') { const d = pluginsDoor(app, { kind: 'secondary' }); if (d) refusal.append(' ', needDoorButton(d)); }
      if (r && (r.code === 'label_required' || r.code === 'label_taken')) nameInput.focus();
      return;
    }
    const lbl = String((r.profile && r.profile.label) || c.body.label);
    showToast(fromSession
      ? (r.adopted ? t('{label} keeps this conversation\'s logins — every conversation you allowed can use it', { label: lbl }) : t('{label} was created empty — the agent\'s next browser command opens it and you sign in there once', { label: lbl }))
      : cloneFrom ? t('Created {label} with the logins of {source}', { label: lbl, source: cloneName }) : t('Created {label}', { label: lbl }), { duration: 7000 });
    st.created = true;
    shell.close();
    try { onCreated?.(r.profile || null, r); } catch (e) { console.warn('[browser] new profile onCreated', e); }
  }
  nameInput.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); doCreate(); } });
  drawProviders(); drawMachines(); drawBuilds(); drawClones();
  loadFacts();
  shell.ready.then((s) => { if (s) setTimeout(() => { try { nameInput.focus(); nameInput.select(); } catch { /* none */ } }, 0); });   // once it opens (r4: a queued form waits behind the open one's ask)
  const handle = { shell, picker, create: doCreate, close: () => shell.close(), state: () => ({ provider: st.provider, host: st.host, adopt, build: st.buildKey }) };
  shell.overlay._newProfile = handle;
  return handle;
}
