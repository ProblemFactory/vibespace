// "WHO CAN USE IT" — THE DIALOG (2026-09-27; the owner: a profile for SEVERAL conversations and/or Task Groups, and
// the old native dropdown offered no Task Group and one choice). Opened by the Agent browser panel's "Change…" (one
// entry point); drawn from a FRESH `GET /api/browser/profiles/:id/use` — never the panel's broadcast copy (mirror-193:
// a list drawn a frame behind a write would overwrite the newer one) — and saved as ONE whole-list PATCH carrying the
// `base` stamp it read (409 list-changed ⇒ the sentence, and the dialog re-opens on the list as it is now).
//
//   · ONE control (lane everyone-principal, 2026-10-02 — the two radios "All my conversations" / "Only these" are gone):
//     THE principal picker (src/lib/principal-picker.js — chips above a search box, ALL AGENTS first, Recent, Task
//     Groups, sessions under their Task Group, Other; keyboard; rows patched in place on the roster broadcasts). ALL
//     AGENTS picked = `use.mode:'all'` (the default; the rows picked beside it are KEPT for when All is taken away);
//     otherwise every Task Group, every live local agent session (by its webui id — the server resolves it to the
//     conversation's browser key), and every row of the current list the roster does not cover (a stopped
//     conversation, a deleted Task Group), checked;
//   · the "will lose it" sentence, live from who uses it now vs the draft (no second confirm — the sentence IS the
//     warning); the empty list refused in place; Esc = the picker's own contract (a query first, then the dialog).
//
// The arithmetic is src/lib/browser-who-model.js (PURE); the words are the device's t(), by the server's CODE.
import { t } from './i18n.js';
import { stampAt } from './page-time.js';
import { fetchJson, showToast, createModalShell, copyText, halfStands } from './utils.js';
import { btn, el, noteLine, noteText } from './channel-chrome.js';
import { principalPicker } from './principal-picker.js';
import { folderTail, exceptRemoved, seenAgain } from './principal-picker-model.js';
import { nowLine, whoNow, rowsAtRest, madeAnew, oneSave, onePress } from './save-over.js';   // B-574d: a Save of which a half stands
import { teamPlaces } from './team-places.js';   // row B-5418: who has it through a team, under the list
import { pickerRows, draftWho, draftUse, loseCount, saveWords, refusalWords, EVERYONE_KEY, draftExcept, keysDrawn, pickNow, sameWho, allAgentsSentence, peerChoicesOf, peerAgain, peerRowsOf, withPeerChoices, peerExceptRemoved, peerHandOverSentence, mintRefusalWords } from './browser-who-model.js';

const DIALOG_ID = 'browser-who-dialog';

/** The client's own names (the session cards' rule: the user's rename, else the harness's name, else the folder). */
export function nameHelpers(app) {
  const sb = (app && app.sidebar) || {};
  const display = (row) => {
    if (!row) return '';
    let custom = '';
    try { custom = typeof sb.getCustomName === 'function' ? sb.getCustomName(row) || '' : ''; } catch { custom = ''; }
    const folder = row.cwd ? String(row.cwd).replace(/\/+$/, '').split('/').pop() : '';
    return String(custom || row.name || row.webuiName || folder || '');
  };
  const all = () => (Array.isArray(sb._allSessions) ? sb._allSessions : []);
  return {
    /** A conversation (stopped or live) by its conversation id — '' when this client does not list it. */
    nameOfConversation: (cid) => { const c = String(cid || ''); if (!c) return ''; return display(all().find((x) => x && !x.early?.fork && (x.sessionId === c || x.backendSessionId === c || x.claudeSessionId === c))); },
    /** A live session row (`_webuiSessions`) as the sidebar names it. */
    nameOfLive: (s) => display(all().find((x) => x && x.webuiId === s.id) || s),
    taskOf: (id) => { const g = (Array.isArray(sb._tasks) ? sb._tasks : []).find((x) => x && x.id === id); return g ? { title: String(g.title || g.name || ''), archived: !!g.archived } : null; },
  };
}

/**
 * Open the dialog for one profile. `{onSaved(answer)}` runs after a write the server accepted. Returns a promise of the
 * dialog handle (null when the fresh read failed — said to the user). `over` (B-574d): the form before this one, a Save of which a half stands: { read, sent, mine } = whom it had read, whom that Save sent and whom it held, `known` and `rows` = the keys and the rows it had drawn, { peersRead, peersSent, peers }
 * its linked choices the same as the first three; what was changed there is kept, over what stands now. `stands`: what stands, read already (row B-3bb4).
 */
export async function openWhoDialog(app, profileId, { onSaved = null, label = '', over = null, stands = null } = {}) {
  const id = String(profileId || ''), read = () => fetchJson(`/api/browser/profiles/${encodeURIComponent(id)}/use`);
  const view = stands || await read();
  if (!view || view.error) {
    showToast(t('Could not change who can use it') + ' — ' + ((view && view.error) || t('server unreachable')), { type: 'error', duration: 9000 });
    return null;
  }
  const names = nameHelpers(app);
  const title = String((view.profile && view.profile.label) || label || id);
  const sb = (app && app.sidebar) || {};
  let closed = false, teams = null;
  // lane dialog-unsaved-guard: a pick changed and not saved ⇒ ✕ / Esc / the backdrop asks (the picker is drawn right below)
  // not the subject: over — the form before this one, of the same profile, a Save of which a half stands: it is closed by then, and what was changed in it is laid over what stands
  // not the subject: stands — the same profile as the form before this one read it: with it nothing is awaited between that form's close and this one
  const shell = createModalShell({ id: DIALOG_ID, key: profileId, title: t('Who can use {label}?', { label: title }), dialogClass: 'bwho-dialog', bodyClass: 'bwho-body', escapeToClose: true,
    onClose: () => { closed = true; teams?.end(); try { picker.close(); } catch { /* none */ } },
    // lane lg-group-parents (the U5b read, 4): a «仅本组» press is a change too (unsaved: isDirty below)
    unsaved: { isDirty: () => peerDigest(peerChoicesNow()) !== peerDigest(peersRead()) || picker.selected().slice().sort().join('\n') !== initial.slice().sort().join('\n') || picker.except({ held: initialExcept }).slice().sort().join('\n') !== initialExcept.slice().sort().join('\n') || ((typeof picker.onlyKeys === 'function' ? picker.onlyKeys() : null) || []).slice().sort().join('\n') !== onlyAtOpen.filter((k) => picker.selected().includes(k)).slice().sort().join('\n') || !!anew.owed()?.half, save: () => doSave() }, kind: 'form' });
  if (shell.raised) return null;   // raised: the same subject's form, as it was
  shell.dialog.dataset.profileId = id;
  const body = shell.body;

  // what the pick MEANS, one sentence above the picker (rebuilt as the pick changes)
  const meaning = el('div', 'bwho-meaning agents-note');
  // the rows picked beside All agents are KEPT — said on their own line (a sentence of its own in every language)
  const keptLine = el('div', 'bwho-meaning bwho-kept agents-note');
  body.append(meaning, keptLine);

  // THE principal picker — ALL AGENTS first; its rows re-read on the roster's broadcasts (the picker's own subscription)
  let model = null;
  const known = new Map(over ? over.known : []), nowKey = (k, left) => pickNow(model, known, k, left);   // (a conversation that ends, or starts, while the dialog is open is drawn by another key)
  const rowsNow = () => {
    model = pickerRows(view, {
      sessions: (sb._webuiSessions || []).map((s) => ({ ...s, name: names.nameOfLive(s) || s.name })),
      groups: sb._tasks || [],
      groupsOfSession: (s) => (typeof sb._getSessionTaskGroups === 'function' ? sb._getSessionTaskGroups(s) || [] : []),
      folderTail, nameOfConversation: names.nameOfConversation, t,
    });
    keysDrawn(model, known);
    return model.rows;
  };
  rowsNow();
  const initial = model.selected.slice();
  const initialExcept = model.exceptSelected.slice();   // lane grants-unify: the members left out, as they were read
  // lane held-except-doors r4 (主开发's acceptance of r3, MINOR 2): each kept exception's STORED key and principal key, captured
  // at open — the dialog's own state. A conversation that stops meanwhile re-draws the model (its live row goes, the stored
  // one comes back under another picker key) — a broadcast may re-draw a chip's name, never the key a Save sends or names
  const keptWire = new Map(initialExcept.filter((k) => model.exceptWire.has(k)).map((k) => [k, model.exceptWire.get(k)]));
  const keptPk = new Map(initialExcept.filter((k) => model.exceptPk.has(k)).map((k) => [k, model.exceptPk.get(k)]));
  const exceptModel = () => ({ ...model, exceptWire: new Map([...model.exceptWire, ...keptWire]), exceptPk: new Map([...model.exceptPk, ...keptPk]) });
  // lane lg-group-parents U5b: the picker keys of the groups the stored list holds «仅本组» (the panel's `who` entries carry it)
  const onlyAtOpen = [...(model.wire || new Map())].filter(([, w]) => w && w.kind === 'task' && w.only === true).map(([k]) => k);
  const pickWrap = el('div', 'bwho-pick'), readNow = { selected: initial, except: initialExcept, only: onlyAtOpen }, inKeys = (p) => ({ selected: p.selected.map((k) => nowKey(k)), except: p.except.map((k) => nowKey(k, true)), only: p.only }), seen = over ? seenAgain(inKeys(over.read), [inKeys(over.sent)], inKeys(over.mine), readNow) : null;
  const atRest = seen ? rowsAtRest(over.rows, { selected: [], except: seen.except }, [...model.rows, ...model.exceptExtra], t('not running now')) : [];
  const canPick = (k) => k === EVERYONE_KEY || model.wire.has(k), unpicked = seen ? seen.selected.filter((k) => !canPick(k)).map((k) => (over.rows.find((r) => String(r.key) === k) || {}).name).filter(Boolean) : [];   // (picked in the form before this one, ended since and in no list: said in the notes)
  const picker = principalPicker({
    items: () => rowsNow(), app, multi: true, selected: seen ? seen.selected.filter(canPick) : initial,
    placeholder: t('Add a conversation or Task Group…'), label: t('Who can use it'),
    emptyText: t('No conversation is running and there is no Task Group to pick'),
    // ALL AGENTS = "every conversation of yours, now and later" — the profile's `all` (lane everyone-principal)
    everyone: { key: EVERYONE_KEY },
    onChange: () => refresh(),
    except: { selected: seen ? seen.except : initialExcept, held: initialExcept, extra: () => [...model.exceptExtra, ...atRest] },   // «除了» — members left out of a picked Task Group / All agents
    only: { keys: seen ? seen.only : onlyAtOpen },   // lane lg-group-parents U5b: «仅本组» on a picked Task Group (the stored ones drawn on)
  });
  pickWrap.appendChild(picker.el);
  const remoteLine = el('div', 'bwho-remote chat-status-dim', t('Conversations on other machines are not listed — the Agent browser runs on this machine only.'));
  pickWrap.appendChild(remoteLine);
  body.appendChild(pickWrap);
  body.appendChild((teams = teamPlaces([{ door: 'browser-profile', resource: id }], { live: () => !closed })).node);
  // row B-98ea unit 1, lane A (主开发 r6995; lane hub-loop-stalls): A LINKED VIBESPACE — its own section under the picker: each link
  // ONE row «All conversations of ‹B›» (its name is its own words, drawn as text only), the hand-over sentence while one is ticked
  // (the download said, never capped), and «Link another VibeSpace…» (the mint: a code to give once, 10 minutes)
  const peerWrap = el('div', 'bwho-peers');
  // row B-98ea unit 3 (主开发 r11081): THE LINKED CHOICES as stored — «All conversations of ‹B›», the conversations of ‹B› allowed BY NAME
  // (without All), the ones LEFT OUT (under All); each conversation by the key and the name THAT instance gave (its own words, drawn as text)
  const peerAtOpen = peerChoicesOf(view);
  const peersRead = () => new Map([...peerAtOpen].map(([id, c]) => [id, peerArrays(c)])), mapOf = (l) => new Map(l.map((x) => [x.key, x.name]));
  /** a link's choices as its box is drawn: the ones that stand, and over them what the form before this one had changed there */
  const peerDrawn = (id) => {
    const at = (m) => m.get(id) || { all: false, allow: [], leave: [] }, c = over ? peerAgain(at(over.peersRead), at(over.peersSent), at(over.peers), at(peersRead())) : at(peersRead());
    return { all: c.all, allow: mapOf(c.allow), leave: mapOf(c.leave) };
  };
  const peerBoxes = new Map();   // link id → { box, name, allow: Map(key → name), leave: Map(key → name) }
  // 主开发 r7319 M2: the Save carries ONLY the choices of links that STAND (the list read: an ended link has no box, so its old choices are
  // left out — End link drops them from the row anyway); only while the list could not be read are the unseen ones kept as they were
  let linksRead = false;
  const peerArrays = (c) => ({ all: !!c.all, allow: [...c.allow].map(([key, name]) => ({ key, name })), leave: [...c.leave].map(([key, name]) => ({ key, name })) });
  const peerChoicesNow = () => {
    const out = new Map();
    for (const [id, x] of peerBoxes) out.set(id, peerArrays({ all: x.box.checked, allow: x.allow, leave: x.leave }));
    if (!linksRead) for (const id of new Set([...peerAtOpen.keys(), ...(over ? over.peers.keys() : [])])) if (!peerBoxes.has(id)) out.set(id, peerArrays(peerDrawn(id)));   // (…and what was changed before this drawing)
    return out;
  };
  /** the choices as one comparable text (a link with none counts as none) — the dialog's «unsaved» test */
  const peerDigest = (m) => [...m].filter(([, c]) => c.all || c.allow.length || c.leave.length).map(([id, c]) => JSON.stringify([id, !!c.all, c.allow.map((x) => x.key).sort(), c.leave.map((x) => x.key).sort()])).sort().join('\n');
  /** the stored left-out conversations this Save takes away, by their names — said before Save («除了» leaves by name only) */
  const peerRemovedNames = () => {
    const now = peerChoicesNow(), out = [];
    for (const [id, c] of peerAtOpen) { const n = now.get(id); const kept = new Set(n && n.all ? n.leave.map((x) => x.key) : []); for (const [key, name] of c.leave) if (!kept.has(key)) out.push(name || t('a conversation with no name')); }
    return out;
  };
  const handOver = el('div', 'bwho-meaning bwho-peer-sentence agents-note');
  handOver.style.display = 'none';
  const codeLine = el('div', 'bwho-peer-code');
  const refreshPeers = () => {
    const names = [...peerBoxes.values()].filter((x) => x.box.checked || x.allow.size > 0).map((x) => x.name);   // unit 3: one conversation allowed hands the same over
    handOver.textContent = names.map((n) => peerHandOverSentence(n, t)).join('\n');
    handOver.style.display = names.length ? '' : 'none';
    try { refresh(); } catch { /* the dialog's own notes redraw at its next change */ }
  };
  // 主开发 r7319 M5: THE NAME the other person's VibeSpace sees for this one is TYPED AND SEEN by the owner here — never the page's
  // own address, never the machine's name
  const nameBox = document.createElement('input'); nameBox.type = 'text'; nameBox.maxLength = 64; nameBox.className = 'bwho-peer-name';
  nameBox.placeholder = t('This VibeSpace\'s name, as the other one will see it');
  async function doMint() {
    const name = nameBox.value.trim();
    if (!name) { codeLine.replaceChildren(noteLine('bwho-peer-refused', mintRefusalWords({ code: 'bad_name' }, t), { warn: true })); nameBox.focus(); return; }
    mintBtn.disabled = true;
    const r = await fetchJson('/api/peer-link/codes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
    mintBtn.disabled = false;
    codeLine.textContent = '';
    if (!r || r.error || !r.ok || !r.code) { codeLine.append(noteLine('bwho-peer-refused', mintRefusalWords(r, t), { warn: true })); return; }
    const input = document.createElement('input'); input.readOnly = true; input.value = String(r.code); input.className = 'bwho-peer-code-text';
    codeLine.append(el('div', 'agents-note', t('Give this code to the person of the other VibeSpace. It works once, for 10 minutes. A link by itself lets nobody use anything.')), input, btn(t('Copy'), () => { copyText(String(r.code)); }));
  }
  const mintBtn = btn(t('Link another VibeSpace…'), () => doMint());
  // 主开发 r7621 (F-b, the phone room 360 × 740): the section sits OUTSIDE the scrolling body, above the notes and the footer — always on
  // screen; its links in ONE list bounded by the room that scrolls (as the picker's list is); the mint ONE row (the box, the button)
  const peerList = el('div', 'bwho-peer-list');
  const mintRow = el('div', 'bwho-peer-mint');
  peerWrap.append(peerList, handOver);
  peerWrap.style.display = 'none';   // drawn once the links answer: where a link can be made (sign-in on), or one stands
  (async () => {
    const lr = await fetchJson('/api/peer-link/links');
    if (!closed && lr && !lr.error && Array.isArray(lr.links)) linksRead = true;
    if (linksRead) for (const l of lr.links) {
      const head = el('div', 'bwho-peer-head chat-status-dim', t('{name}, a linked VibeSpace · added from {from} at {time} · the name is its own', { name: String(l.name || ''), from: String(l.from || '?'), time: stampAt(Number(l.at) || 0, { words: true }) }));
      const label = document.createElement('label'); label.className = 'bwho-peer-row';
      const at = peerDrawn(String(l.id));
      const box = document.createElement('input'); box.type = 'checkbox'; box.checked = !!at.all;
      const x = { box, name: String(l.name || ''), allow: new Map(at.allow), leave: new Map(at.leave) };
      // row B-98ea unit 3: each conversation of ‹B› that ASKED (the link's asked list) and each one the list names — under All a
      // «Leave out» choice, without it an «Allow» one; one with no lasting id there yet has no box; names drawn as TEXT only
      const convs = el('div', 'bwho-peer-convs');
      const drawConvs = () => {
        convs.replaceChildren();
        const rows = peerRowsOf(l, { all: box.checked, allow: x.allow, leave: x.leave }, { t, when: (ms) => stampAt(ms, { words: true }) });
        // r11280 H3: ONE sentence where the leave-outs are chosen (the group's own line — no notice, no button): what a leave-out holds for
        if (box.checked && rows.length) convs.append(el('div', 'bwho-peer-holds chat-status-dim', t('Leave out holds for the conversation as it is now: resumed as a copy on {b} it gets a new id and comes in again. To keep one out for good, allow the others by name.', { b: String(l.name || '') })));
        for (const r of rows) {
          const row = document.createElement('label'); row.className = `bwho-peer-conv is-${r.state}`;
          row.dataset.key = r.key; row.dataset.state = r.state;
          // unit 3 M2 (主开发 r11206): a row with no choice gets NO input at all — its name and its one sentence
          if (r.box) {
            const cb = document.createElement('input'); cb.type = 'checkbox';
            cb.checked = (box.checked ? x.leave : x.allow).has(r.key);
            cb.addEventListener('change', () => {
              const set = box.checked ? x.leave : x.allow; if (cb.checked) set.set(r.key, r.name); else set.delete(r.key);
              // r11305: the rows' words follow the draft (a dead row's sentence reads the left-out ones) — r11314: and a tick never takes the
              // keyboard's place away: the rows are drawn again and the focus goes back to the box of the SAME conversation
              const kept = document.activeElement === cb;
              drawConvs();
              if (kept) { const again = [...convs.querySelectorAll('.bwho-peer-conv')].find((el2) => el2.dataset.key === r.key); const ib = again && again.querySelector('input'); if (ib) ib.focus({ preventScroll: true }); }
              refreshPeers();
            });
            row.append(cb, el('span', 'bwho-peer-conv-what', box.checked ? t('Leave out') : t('Allow')));
          } else row.classList.add('is-nochoice');
          row.append(el('span', 'bwho-peer-conv-name', r.name), el('span', 'bwho-peer-conv-words chat-status-dim', r.words));
          if (r.more) row.append(el('span', 'bwho-peer-conv-more chat-status-dim', r.more));   // r11280 H3: the copy's one line more (‹B›'s word)
          convs.append(row);
        }
      };
      box.addEventListener('change', () => { drawConvs(); refreshPeers(); });
      label.append(box, document.createTextNode(' ' + t('All conversations of {name}', { name: String(l.name || '') })));
      peerBoxes.set(String(l.id), x);
      peerList.append(head, label, convs);
      drawConvs();
    }
    // 主开发 r7621: WHERE A LINK CANNOT BE MADE AND NONE STANDS (no sign-in: the code door refuses OPEN) the section draws NOTHING — no row,
    // no box, no button: the release's dialog; links that stand are listed (each with its tick), the mint only where one can be made
    const linkable = linksRead && lr.linkable === true, stands = linksRead && lr.links.length > 0;
    if (closed) return;
    peerList.style.display = stands ? '' : 'none';
    if (linkable) { mintRow.append(nameBox, mintBtn); peerWrap.append(mintRow, codeLine); }
    peerWrap.style.display = linkable || stands ? '' : 'none';
    peerWrap.dataset.linksRead = linksRead ? 'read' : 'unread';   // the fact a reader waits on (the suite's legs): the links answered
    refreshPeers();
  })();
  // the two notes sit OUTSIDE the scrolling body, right above the footer (the naive-user verifier, 2026-09-28: on a phone
  // the list fills the body, and a note at its end was below the fold — the warning the Save button acts on, and the
  // refusal it just caused, must be on screen beside it)
  const lose = noteLine('bwho-lose', '', { warn: true });
  const refusal = noteLine('bwho-refusal', '', { warn: true });
  // lane held-except-doors: each exception this Save takes away, said before Save (a 除了 leaves by name only)
  const unexcept = noteLine('bwho-unexcept', '', { warn: true });
  const notes = el('div', 'bwho-notes');
  notes.append(lose, unexcept, refusal);
  const syncNotes = () => { notes.style.display = lose.style.display === 'none' && refusal.style.display === 'none' && unexcept.style.display === 'none' ? 'none' : ''; };

  // the footer: Cancel · Save (house text buttons; Save the ONE primary)
  const footer = el('div', 'dialog-footer bwho-footer');
  const cancel = btn(t('Cancel'), () => shell.close());
  const save = btn(t('Save'), onePress(() => { doSave(); }), 'mounts-btn-primary');
  footer.append(cancel, save);
  shell.dialog.append(peerWrap, notes, footer);   // r7621: the linked section above the notes, outside the scrolling body

  const mode = () => (picker.selected().includes(EVERYONE_KEY) ? 'all' : 'only');
  function draft() {
    rowsNow();   // (who runs at this moment: it says by which key each of them is known)
    const sel = [...new Set(picker.selected().map((k) => nowKey(k)))];
    const who = draftWho(sel, model.wire);
    const keys = sel.map((k) => model.keyOfPick.get(k)).filter(Boolean);
    const taskIds = who.filter((w) => w.kind === 'task').map((w) => w.id);
    const exceptPicks = picker.except({ held: initialExcept });   // lane held-except-doors: the stored 除了 rides while its row is not offered
    const xm = exceptModel();
    const exceptNow = [...new Set(exceptPicks.map((k) => (initialExcept.includes(k) ? k : nowKey(k, true))))].filter((k) => !sel.some((s) => sameWho(known, s, k)));   // …by the key each is known by now, like the picks; one that stood goes as it was read, and one picked itself is left out no more, whatever key it was left out by
    const exceptKeys = exceptNow.map((k) => model.keyOfPick.get(k) || (xm.exceptWire.get(k) || {}).key).filter(Boolean);   // lane grants-unify
    const removed = exceptRemoved(initialExcept, exceptNow);
    return { sel, who, keys, taskIds, exceptPicks, exceptNow, exceptKeys, removed };
  }
  /** A member's name as this dialog drew it (a 除了 one not running now is a row of the exception list only). */
  const nameOfPick = (k) => { const r = [...model.rows, ...model.exceptExtra].find((x) => x.key === k); return (r && r.name) || picker.nameOf(k); };
  const nameOfSession = (id) => ([...model.rows, ...model.exceptExtra, ...picker.knownRows()].find((r) => r.key === `session:${id}`) || {}).name || null;   // (one that has ended is in no list any more: the row it was picked, or left out, from names it)
  if (seen && seen.beside) pickWrap.prepend(nowLine(whoNow(readNow, (k) => (k === EVERYONE_KEY ? t('All agents') : nameOfPick(k)))));
  function refresh() {
    const d = draft();
    const n = loseCount(view.usedBy, { mode: mode(), keys: d.keys, taskIds: d.taskIds, exceptKeys: d.exceptKeys, peerChoices: peerChoicesNow() });   // unit 3 R4: the linked holders the draft detaches, counted whole
    noteText(lose, n ? t('{n} conversation(s) using it now will lose it when you save (their pages in it close).', { n }) : '');
    lose.style.display = n ? '' : 'none';
    const peerGone = peerRemovedNames();   // row B-98ea unit 3: a linked conversation no longer left out is said too
    noteText(unexcept, [...unpicked.map((name) => t('{name} cannot be picked any more', { name })), ...d.removed.map((k) => t('{name} will no longer be excluded', { name: nameOfPick(k) })), ...peerGone.map((name) => t('{name} will no longer be excluded', { name }))].join(' · '));
    unexcept.style.display = unpicked.length || d.removed.length || peerGone.length ? '' : 'none';
    remoteLine.style.display = mode() === 'only' && model.remote ? '' : 'none';
    const sentence = mode() === 'all'
      ? allAgentsSentence(view.road, t)   // (lane chrome-157: what is true on this profile's road)
      : t('Pick conversations and Task Groups. A Task Group means every conversation in it — bound to it or started in its folders — now or later.');
    if (meaning.textContent !== sentence) meaning.textContent = sentence;
    const kept = mode() === 'all' && d.who.length ? t('The others you picked are kept for when you take All agents away.') : '';
    if (keptLine.textContent !== kept) keptLine.textContent = kept;
    keptLine.style.display = kept ? '' : 'none';
    if (d.sel.length) { refusal.style.display = 'none'; noteText(refusal, ''); }
    syncNotes();
  }
  refresh();
  refusal.style.display = 'none';
  syncNotes();

  const lock = () => { save.disabled = true; cancel.disabled = true; picker.setBusy(true); }, unlock = () => { save.disabled = false; cancel.disabled = false; picker.setBusy(false); };
  const back = () => { if (closed) return; unlock(); try { save.focus(); } catch { /* none */ } };   // a Save that left the dialog open
  const refuse = (words) => { noteText(refusal, words); refusal.style.display = ''; syncNotes(); };
  const held = () => { const d = draft(); return { selected: d.sel, except: d.exceptPicks, only: (typeof picker.onlyKeys === 'function' ? picker.onlyKeys() : null) || [] }; };
  // row B-3bb4: the list moved (B-574d: by this very Save, of which a half stands): the dialog opens on it once it is read, and stays as it is till then
  const anew = madeAnew({
    read: async (again) => { const now = await read(); if (now && !now.error) return now; if (again) showToast(t('Could not change who can use it') + ' — ' + ((now && now.error) || t('server unreachable')), { type: 'error', duration: 9000 }); return null; },
    live: () => !closed,
    say: (words, half) => { refuse(words); showToast(words, { type: half ? 'error' : 'warn', duration: half ? 12000 : 9000 }); },
    make: (now, half, sent) => { const over = half ? { read: readNow, sent, mine: held(), known, rows: picker.knownRows(), peersRead: peersRead(), peersSent: sent.peers, peers: peerChoicesNow() } : null; shell.close(); openWhoDialog(app, id, { onSaved, label: title, over, stands: now }); },
    keep: (sent) => picker.keep(sent.except),
  });
  const doSave = oneSave(async () => {
    if (!anew.owed()) return send();
    lock(); await anew.look(); return back();
  }, () => [peerWrap]);   // (the picker is held by `lock`; an empty list puts the focus back into it)
  async function send() {
    const d = draft();
    // lane lg-group-parents U5b: each picked group carries its switch — on ⇒ only:true; stored on and switched off ⇒ only:false
    // (the ONE writer widens only on an explicit false); a group the switch never touched is written as the wire holds it
    const onNow = new Set((typeof picker.onlyKeys === 'function' ? picker.onlyKeys() : null) || []), wasOn = new Set(onlyAtOpen);
    const wire = new Map([...(model.wire || new Map())].map(([k, w]) => [k, w && w.kind === 'task' ? (onNow.has(k) ? { ...w, only: true } : wasOn.has(k) ? { ...w, only: false } : (({ only, ...rest }) => rest)(w)) : w]));
    const use0 = draftUse(d.sel, wire);   // ALL AGENTS ⇒ {mode:'all'} (+ the rows kept beside it); nothing ⇒ refused
    const xm = exceptModel();   // r4: the kept ones by the keys captured at open
    const except = draftExcept(d.exceptNow, xm);   // lane grants-unify: «除了» (lane held-except-doors: the stored ones kept unless shown as removed)
    const peerNow = peerChoicesNow();
    const removeExcept = [...d.removed.map((k) => xm.exceptPk.get(k)).filter(Boolean), ...peerExceptRemoved(peerAtOpen, peerNow)];   // …and each one taken away NAMED (the writer refuses an unnamed drop; unit 3: a linked one too)
    const use = withPeerChoices(use0 && except.length ? { ...use0, except } : use0, peerNow);   // row B-98ea lane A: the linked VibeSpaces ticked ride beside (unit 3: all, or by name, with the left-out ones)
    if (!use) {
      refuse(refusalWords({ code: 'empty_list' }, t));
      picker.focus();
      return refusalWords({ code: 'empty_list' }, t);
    }
    const namesPicked = mode() === 'only' ? d.sel.filter((k) => model.wire.has(k)).map(nameOfPick) : [];   // (whom this Save names: one that ended since it was picked and stands in no list is not among them)
    lock();
    const sent = { ...held(), peers: peerNow }, r = await fetchJson(`/api/browser/profiles/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ use, base: view.base, ...(removeExcept.length ? { removeExcept } : {}) }) });
    const half = halfStands(r);   // B-574d: a half of this Save stands while the disk did not take it (its words: `error`, utils.js grantHalfWords): the list moved by this very Save
    if (half || (r && r.code === 'list-changed')) { await anew.look({ half: half ? r.error : null, moved: refusalWords(r, t), sent }); return back(); }
    unlock();
    if (!r || r.error) {
      const words = refusalWords(r && r.code === 'session-gone' ? { ...r, name: nameOfSession(r.session) } : r, t);
      if (r && r.code === 'empty_list') { refuse(words); return words; }
      showToast(words || (t('Could not change who can use it') + ' — ' + ((r && r.error) || t('server unreachable'))), { type: 'error', duration: 9000 });
      return back();
    }
    showToast(saveWords({ label: String((r.profile && r.profile.label) || title), mode: use.mode, names: namesPicked }, t) + (r.detached && r.detached.length ? ' · ' + t('{n} other conversation(s) no longer use {label}', { n: r.detached.length, label: String((r.profile && r.profile.label) || title) }) : ''), { duration: 7000 });
    shell.close();
    try { onSaved?.(r); } catch (e) { console.warn('[browser] who-can-use onSaved', e); }
  }
  shell.ready.then((s) => { if (s) setTimeout(() => { try { picker.focus(); } catch { /* none */ } }, 0); });   // once it opens (r4: a queued form waits behind the open one's ask)
  return { shell, picker, view, save: doSave, close: () => shell.close() };
}
