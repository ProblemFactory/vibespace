// «Connections» (row B-2565 «Connections», unit U4 «the grant a person sets, and the record» — lane bl-windows, 主开发 r10857). ONE mount
// function, opened from Settings (the Connections switch row's door): THE DECLARATION's OWN SURFACE, drawn in the modal shell.
//   · THE LIST — one bounded row a declared connection, from the server-owned mirror `connections` (and POST /api/connections/read): its label,
//     its command, a state CHIP (signed in / signed out / unknown; the expiry as the tool stated it; as of when — a chip, never a door),
//     «last used» (the record's newest `used` line, the conversation or job by the hub's own name), and THE NAMES A HAND-OUT HELD BACK
//     (which name, why, since when — never the value) with what the person does about it.
//   · THE ROW's THREE PRESSES — «Edit…» (the declaration form), «Sign-in…» (U2's sign-in dialog: the one place of Sign in, Renew, Check
//     now and Stop), «Remove» (a confirm: who may use it goes first, then the declaration).
//   · WHO MAY USE IT (the grant door `connection`, read live from the grants mirror): SAID in words on the row — «No conversation may
//     use it yet.», or who and who not — and «Choose…» opens THE principal picker (its All-agents row, its «除了»), one save through the
//     grants store's one writer. Nothing of waking here (U5). Under it: a plain command also works; this choice does not decide it.
//   · THE RECORD — «Runs through VibeSpace's command»: the row's newest lines (when, who, the verdict by its code in words) — no word of
//     the command; a direct run of the tool leaves no line. ONE request a redraw answers every row from ONE whole pass of the ring
//     (主开发 r10989 MUST 2); «none» said once (P1); a record not read is said so, never drawn as empty (MUST 3).
//   · THE FORM («Declare a connection…» / «Edit…») — the model's own fields; a refused field is said beside it in the model's words; the
//     names sentence under the plain names; a held-back name's note beside it, and its ✕ takes it out of the declaration.
//   · THE SWITCH OFF — the list as it is, read-only, and one sentence; no control that would only refuse. A store not read — its hold's
//     own words in place of the rows, no press. A press that fails — said on its row (kept across redraws) and as a toast: never silent.
// Every string a person or a tool wrote (a label, a command, a name, a field) is drawn as TEXT (textContent), never markup.
import { t } from './i18n.js';
import { fetchJson, showToast, createModalShell, getStateSync, showConfirmDialog, readAnswer } from './utils.js';
import { btn, el, icon } from './channel-chrome.js';
import { stampAt } from './page-time.js';   // the ONE formatter of a time a person reads
import { principalPicker, rosterFromApp } from './principal-picker.js';
import { goneGroupWords } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import { rowToPick, pickToRow, exceptRemoved, picksOver, seenAgain } from './principal-picker-model.js';
import { nowLine, whoNow, rowsAgain, oneSave, onePress, changedLine, savesOver } from './save-over.js';   // row B-708a: a form whose list was changed elsewhere
import { rowStamp } from '../grant-save.js';   // PURE
import { LIST_CHANGED } from '../list-stamp.js';   // PURE
import { enterSubmits } from './chat-enter-keys.js';
import { recordState, rowRecord, whoState, grantRefusalKind, lastWakeWords } from './connections-dialog-model.js';   // r10989: the reads' three states, the grant's own refusal words   // Enter that an input method does not own (test-enter-census)
import { teamPlaces } from './team-places.js';   // row B-5418: who has it through a team, under the list
import { andThroughTeam } from './team-words.js';   // …and in the row's one line

const call = (method, url, body) => fetchJson(url, { method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const at = (ms) => (Number.isFinite(ms) ? stampAt(ms, { words: true }) : '');
const EVERYONE_KEY = 'everyone:*';
const grantKey = (id) => `connection\u0000${id}`;   // the grants mirror's key (src/grant-model.js rowKey)
const words = (s) => String(s == null ? '' : s).trim().split(/[\s,]+/).filter(Boolean);
const pickWords = (app) => ({ everyoneKey: EVERYONE_KEY, notRunning: t('not running now'), ...goneGroupWords(app) });
/** a picker key → the principal key a stored entry carries (what `removeExcept` names) */
const principalKeyOf = (k, drawn) => (drawn && drawn.storedKey && drawn.storedKey[k]) || (/^agent:/.test(k) ? 'conversation:' + k.slice(6) : k === EVERYONE_KEY ? 'everyone' : k);

/** a refusal the hub names by its code, in this page's words (the hub's own sentence is the fallback) */
const REFUSED = {
  connections_off: () => t('The Connections switch was turned off meanwhile: nothing here can change.'),
  no_such_connection: () => t('This connection is no longer declared.'),
  store_unreadable: () => t('The declared connections could not be read: VibeSpace reads them again by itself.'),
  not_written: () => t('Done here, not yet saved: VibeSpace writes it again by itself.'),
  grants_not_removed: () => t('Who may use it could not be taken away, so the declaration stays.'),
  too_many: () => t('There are as many connections as VibeSpace keeps: remove one first.'),
  except_unnamed: () => t('The list changed meanwhile: open «Choose…» again.'),
};
const refusalWords = (a) => (a && REFUSED[a.code] && REFUSED[a.code]()) || (a && (a.why || a.error)) || t('That did not go through.');

/** the state chip's words: the reading's word, the expiry as the tool stated it, and as of when — a chip, never a door */
function chipWords(r) {
  const lr = r.lastReading;
  if (!lr) return t('Not read yet');
  const state = lr.signedIn === true ? t('Signed in') : lr.signedIn === false ? t('Signed out') : t('The last reading could not tell');
  const exp = Number.isFinite(lr.expiresAt) ? ' · ' + t('expires {when}', { when: at(lr.expiresAt) }) : '';
  const asOf = Number.isFinite(lr.asOf) ? ' · ' + t('as of {when}', { when: at(lr.asOf) }) : '';
  return state + exp + asOf;
}
/** a record line's verdict in words (its code kept for any other) */
function verdictWords(v) {
  if (v === 'used') return t('ran');
  if (v === 'requested') return t('asked you to look');
  if (v === 'not_granted') return t('refused: not chosen');
  if (v === 'approval_needed') return t('refused: signed out');
  if (v === 'value_held_back') return t('refused: a value held back');
  return t('refused ({code})', { code: String(v) });
}
/** a grant save's refusal in the GRANTS store's own words (主开发 r10989 MUST 1) — never the connections store's table above;
 *  a code no kind knows is said as the server said it */
function grantRefusalWords(a) {
  switch (grantRefusalKind(a)) {
    case 'not_saved': return t('Not saved: nothing changed. Press Save again.');
    case 'grants_unread': return t('Who may use what could not be read: nothing was saved.');
    case 'connections_unread': return t('The declared connections could not be read: nothing was saved.');
    case 'off': return t('The Connections switch was turned off meanwhile: nothing was saved.');
    case 'gone': return t('This connection is no longer declared: nothing was saved.');
    case 'list_changed': return t('The list changed meanwhile: open «Choose…» again.');
    case 'only_group': return t('This Save would let in the child groups of a Task Group marked «only this group»: nothing was saved. Open «Choose…» again and say it with that group’s switch.');   // r11092 W6
    case 'unavailable': return t('Who may use what cannot be written right now: nothing was saved.');
    default: return (a && (a.error || a.why)) || t('That did not go through.');
  }
}
const whoWords = (l) => l.who || (l.job ? t('a background job VibeSpace cannot name now') : t('a conversation not running now'));
/** a held-back name's note: which name, why, since when — never the value */
const heldWords = (h) => t('{name} — held back since {when}: its value reads as a secret, so no run is handed it.', { name: h.name, when: at(h.at) || t('a while') });

/** «Who may use it» in words, from the grants mirror's row: nobody said, never an empty picker read as a state */
function whoSentence(stored, app) {
  if (!stored || !Array.isArray(stored.to) || !stored.to.length) return t('No conversation may use it yet.');
  const drawn = rowToPick(stored, rosterFromApp(app), pickWords(app));
  const rows = [...rosterFromApp(app), ...(drawn.extra || [])];
  const nameOf = (k) => (k === EVERYONE_KEY ? t('All agents') : ((rows.find((x) => String(x.key) === String(k)) || {}).name || k));
  const named = drawn.selected.map(nameOf).join(', '), who = !drawn.selected.includes(EVERYONE_KEY) && stored.to.some((e) => e && (e.kind === 'post' || e.kind === 'member')) ? andThroughTeam(named) : named;
  return drawn.except.length ? t('{who} — except {except}', { who, except: drawn.except.map(nameOf).join(', ') }) : who;
}

/** WHO MAY USE IT — THE principal picker for ONE connection (its All row, its 除了); one save through the grants store's one writer.
 *  Row B-708a: the form is of the row AS IT WAS READ (`at`); a Save says which one (its stamp), and where that was changed elsewhere
 *  nothing is written: the form draws what stands, with the person's own picks over it, and stays open. */
function whoDialog(app, row, stored, done) {
  let at = stored, drawn = null, picker = null, start = null, teams = null, open = true;   // open: r11052 T3 — a refusal is said in this dialog's own line while it stands
  const picks = () => ({ selected: picker.selected(), except: picker.except({ held: drawn.except }), only: drawn.only.filter((k) => picker.selected().includes(k)) });
  const stateOf = () => { if (!picker) return ''; const p = picks(); return JSON.stringify([p.selected.slice().sort(), p.except.slice().sort()]); };
  // not the subject: stored — the grant row the mirror holds at the open (ONE «who may use it» form a connection: asked again it is raised, what was chosen kept)
  const shell = createModalShell({ id: 'connection-who-dialog', kind: 'form', key: row.id, opener: 'person', title: t('Who may use «{label}»', { label: row.label }),
    dialogClass: 'bwho-dialog connection-who-dialog', escapeToClose: true, unsaved: { isDirty: () => start !== null && stateOf() !== start, save: () => doSave() },
    onClose: () => { open = false; teams?.end(); } });
  if (shell.raised) return shell;
  const changed = changedLine(shell.body, shell.live), who = el('div', 'connection-who-pick');
  /** the row `at`, and over it `mine` (what the person changed in the form that read `read`, its picker `before`) */
  const draw = (read = null, mine = null, before = null) => {
    const roster = rosterFromApp(app); drawn = rowToPick(at, roster, pickWords(app));
    const p = mine ? picksOver(read, mine, drawn) : drawn;
    picker = principalPicker({ items: rowsAgain(roster, drawn.extra, before, p), app, multi: true, selected: p.selected, placeholder: t('Search conversations and Task Groups…'),
      label: t('Who may use it'), everyone: { key: EVERYONE_KEY }, except: { selected: p.except, held: drawn.except, extra: drawn.extra } });
    who.replaceChildren(...(mine && p.beside ? [nowLine(whoNow(drawn, (k) => (k === EVERYONE_KEY ? t('All agents') : picker.nameOf(k))))] : []), picker.el);
  };
  // row B-708a, round 807: its Saves (save-over.js savesOver). The refusal brings the row as it stands; after a Save that did not reach the disk it is read from the store the page's own copy is of
  const asRow = (now) => ({ ...rowToPick(now, rosterFromApp(app), pickWords(app)), now });
  const saves = savesOver({ read: () => drawn, picks, see: seenAgain, left: () => changed.left(), hush: () => { changed.node.hidden = true; }, keep: (ex) => picker.keep(ex), ok: (a) => !!a && !!a.ok, send: () => send(),
    stands: async (a) => { if (a && a.code === LIST_CHANGED) return 'row' in a ? asRow(a.row) : null; const s = await fetchJson('/api/sync/grants'); return s && s.data ? asRow(s.data[grantKey(row.id)] || null) : null; },
    move: (s) => { at = s.now; }, draw: (s, seen, mine, since) => { const before = picker; at = s.now; draw(); start = stateOf(); draw(seen.read, mine, before); refusal.hidden = true; if (since) changed.say(since); } });
  draw();
  const note = el('div', 'bnew-hint connection-who-note', t('A plain command also works here; this choice does not decide it.'));
  const refusal = el('div', 'bwho-refusal connection-who-refusal', ''); refusal.hidden = true;
  shell.body.append(changed.node, who, (teams = teamPlaces([{ door: 'connection', resource: row.id }], { live: shell.live })).node, note, refusal);
  const foot = el('div', 'dialog-footer');
  const cancel = el('button', 'btn-cancel', t('Cancel')), save = el('button', 'btn-create connection-who-save', t('Save'));
  cancel.type = save.type = 'button';
  cancel.onclick = () => shell.close();
  const send = () => {
    const held = drawn.except, exNow = picker.except({ held });
    const picked = pickToRow(picker.knownRows(), picker.selected(), exNow, { held: exNow });
    const removeExcept = exceptRemoved(held, exNow).map((k) => principalKeyOf(k, drawn)).filter(Boolean);
    return call('PUT', `/api/connections/${encodeURIComponent(row.id)}/grant`, { to: picked.to, except: picked.except, ...(removeExcept.length ? { removeExcept } : {}), base: rowStamp(at) });
  };
  const doSave = oneSave(async (since) => {
    save.disabled = true;
    try {
      const { r: a, got } = await saves.press(since);
      if (got === 'theirs' || got === 'left') return false;
      if (!a || !a.ok) { refusal.textContent = grantRefusalWords(a); refusal.hidden = false; if (!open) showToast(refusal.textContent, { type: 'error' }); return false; }   // T3: ONE place
      start = stateOf();
      shell.close();
      done(a.readBack === false ? t('Saved; who may use it now could not be read back.') : t('Saved: who may use it.'));   // r11052 T2
      return true;
    } finally { save.disabled = false; }
  }, () => [who]);
  save.onclick = onePress(doSave);
  foot.append(cancel, save);
  shell.body.parentNode.append(foot);
  start = stateOf();
  return shell;
}

/** THE FORM — the model's own fields (a new declaration, or an edit of `row`); a refused field said beside it in the model's words */
function formDialog(row, done) {
  const editing = !!row;
  const d = row || {}, vb = d.verbs || {}, sr = d.statusReading || {}, al = d.approvalLine || null;
  const heldOf = (n) => (editing && Array.isArray(d.heldBack) ? d.heldBack.find((h) => h.name === n) : null);
  let names = Array.isArray(d.env) ? [...d.env] : [];
  let start = null, open = true;   // open: r11052 T3
  const shell = createModalShell({ id: 'connection-form-dialog', kind: 'form', key: editing ? row.id : 'new', opener: 'person',
    title: editing ? t('Edit «{label}»', { label: row.label }) : t('Declare a connection'), dialogClass: 'bwho-dialog connection-form-dialog', escapeToClose: true,
    unsaved: { isDirty: () => start !== null && snap() !== start, save: () => doSave() }, onClose: () => { open = false; } });
  if (shell.raised) return shell;
  const fields = [];
  const input = (v, ph) => { const i = document.createElement('input'); i.type = 'text'; i.value = v == null ? '' : String(v); i.spellcheck = false; if (ph) i.placeholder = ph; return i; };
  const field = (key, label, nodes, hint) => {
    const wrap = el('div', 'connection-field'); wrap.dataset.field = key;
    const said = el('div', 'bwho-refusal connection-field-said', ''); said.hidden = true;
    wrap.append(el('div', 'connection-field-label', label), ...nodes, ...(hint ? [el('div', 'bnew-hint', hint)] : []), said);
    fields.push({ key, wrap, said });
    return wrap;
  };
  const iLabel = input(d.label), iCommand = input(d.command);
  const iStatus = input((vb.status || []).join(' ')), iSignIn = input((vb.signIn || []).join(' ')), iRenew = input((vb.renew || []).join(' '));
  const iAfter = document.createElement('textarea'); iAfter.rows = 2; iAfter.spellcheck = false; iAfter.value = (vb.afterSignIn || []).map((a) => a.join(' ')).join('\n');
  const iFields = input(((sr.signedIn && sr.signedIn.fields) || []).join(' ')), iExits = input(((sr.signedOut && sr.signedOut.exits) || []).join(' '));
  const iExpField = input(sr.expiresAt ? sr.expiresAt.field : '');
  const iExpUnit = document.createElement('select');
  for (const [u, w] of [['iso', t('an ISO time')], ['s', t('seconds since 1970')], ['ms', t('milliseconds since 1970')]]) { const o = document.createElement('option'); o.value = u; o.textContent = w; iExpUnit.append(o); }
  iExpUnit.value = sr.expiresAt ? sr.expiresAt.unit : 'iso';
  const iAccount = input(sr.account || ''), iPending = input(sr.pendingLink || '');
  const iBefore = input(al ? al.before : ''), iCodeWord = input(al ? al.codeWord : ''), iHost = input(d.approvalHost || '');
  // the plain names: chips, each with its ✕ (a held-back name's note beside it), and a box to add one
  const chips = el('div', 'connection-names');
  const addIn = input('', t('Add a name, then Enter'));
  const drawNames = () => {
    chips.replaceChildren();
    for (const n of names) {
      const chip = el('span', 'connection-name-chip');
      const x = document.createElement('button'); x.type = 'button'; x.className = 'connection-name-x';
      x.setAttribute('aria-label', t('Take {name} out of the declaration', { name: n })); x.append(icon('close', 10));
      x.onclick = () => { names = names.filter((m) => m !== n); drawNames(); };
      chip.append(el('span', 'connection-name', n), x);
      chips.append(chip);
      const h = heldOf(n);
      if (h) chips.append(el('div', 'bnew-hint connection-held', heldWords(h)));
    }
  };
  const addName = () => { const v = addIn.value.trim(); if (v && !names.includes(v)) { names.push(v); drawNames(); } addIn.value = ''; };
  addIn.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); e.stopPropagation(); addName(); } });
  drawNames();
  const body = shell.body;
  body.append(
    field('label', t('Label'), [iLabel]),
    field('command', t('Command'), [iCommand], t('One program name; your login shell finds it.')),
    field('verbs.status', t('The words that read its state'), [iStatus], t('Words separated by spaces.')),
    field('verbs.signIn', t('The words that sign in'), [iSignIn]),
    field('verbs.renew', t('The words that renew (if they differ)'), [iRenew]),
    field('verbs.afterSignIn', t('Commands after a sign-in, one a line'), [iAfter]),
    field('statusReading.signedIn', t('Signed in when its answer carries'), [iFields], t('The fields of its JSON answer, separated by spaces.')),
    field('statusReading.signedOut', t('Signed out on the exit codes'), [iExits]),
    field('statusReading.expiresAt', t('Its expiry: the field, and how it states the time'), [iExpField, iExpUnit]),
    field('statusReading.account', t('The field that names the account'), [iAccount]),
    field('statusReading.pendingLink', t('The field that carries a pending link'), [iPending]),
    field('approvalLine', t('Its approval line: the words before the address, and the word before the code'), [iBefore, iCodeWord]),
    field('approvalHost', t('The host an approval page may be on'), [iHost]),
    field('env', t('Plain names handed to a run'), [chips, addIn],
      t('A run through VibeSpace’s command is handed only these names, with the values VibeSpace’s own environment holds for them on this machine — not the conversation’s.')),
  );
  const foot = el('div', 'dialog-footer');
  const said = el('div', 'bwho-refusal connection-form-said', ''); said.hidden = true;
  const cancel = el('button', 'btn-cancel', t('Cancel')), save = el('button', 'btn-create connection-form-save', editing ? t('Save') : t('Declare'));
  cancel.type = save.type = 'button';
  cancel.onclick = () => shell.close();
  const decl = () => {
    if (addIn.value.trim()) addName();
    const exits = words(iExits.value).map(Number), expField = iExpField.value.trim(), before = iBefore.value.trim(), codeWord = iCodeWord.value.trim();
    const renew = words(iRenew.value);
    return {
      label: iLabel.value.trim(), command: iCommand.value.trim(),
      verbs: { status: words(iStatus.value), signIn: words(iSignIn.value), ...(renew.length ? { renew } : {}), afterSignIn: iAfter.value.split('\n').map(words).filter((a) => a.length) },
      statusReading: { signedIn: { fields: words(iFields.value) }, ...(exits.length ? { signedOut: { exits } } : {}), ...(expField ? { expiresAt: { field: expField, unit: iExpUnit.value } } : {}),
        ...(iAccount.value.trim() ? { account: iAccount.value.trim() } : {}), ...(iPending.value.trim() ? { pendingLink: iPending.value.trim() } : {}) },
      approvalLine: before || codeWord ? { before, codeWord } : null,
      approvalHost: iHost.value.trim(), env: [...names],
    };
  };
  const snap = () => JSON.stringify([iLabel.value, iCommand.value, iStatus.value, iSignIn.value, iRenew.value, iAfter.value, iFields.value, iExits.value, iExpField.value, iExpUnit.value, iAccount.value, iPending.value, iBefore.value, iCodeWord.value, iHost.value, names, addIn.value]);
  /** the form field a refusal names (its longest key that the model's `field` starts with); none ⇒ the foot */
  const fieldOf = (path) => fields.filter((f) => path === f.key || String(path).startsWith(f.key + '.')).sort((a, b) => b.key.length - a.key.length)[0] || null;
  let busy = false;
  async function doSave() {
    if (busy) return false;
    busy = true; save.disabled = true;
    try {
      const body0 = decl();
      if (!editing && body0.approvalLine === null) delete body0.approvalLine;
      const a = editing ? await call('PUT', `/api/connections/${encodeURIComponent(row.id)}`, body0) : await call('POST', '/api/connections', body0);
      for (const f of fields) { f.said.hidden = true; f.said.textContent = ''; }
      said.hidden = true;
      const stands = a && a.code === 'not_written' && !!a.row;   // done here, and on the disk later: the form has nothing more to send, and a second press would declare it twice
      if (stands || (a && a.ok)) { start = snap(); shell.close(); done(stands ? refusalWords(a) : editing ? t('Saved.') : t('Declared.')); return true; }
      const f = a && a.code === 'bad_declaration' && a.field != null ? fieldOf(a.field) : null;
      if (f) { f.said.textContent = a.why || a.error || refusalWords(a); f.said.hidden = false; try { f.wrap.scrollIntoView({ block: 'nearest' }); } catch { } return false; }
      said.textContent = refusalWords(a); said.hidden = false;
      if (!open) showToast(said.textContent, { type: a && a.code === 'not_written' ? 'warning' : 'error' });   // T3: the form's own line while it stands
      return false;
    } finally { busy = false; save.disabled = false; }
  }
  save.onclick = () => { doSave(); };
  foot.append(said, cancel, save);
  shell.body.parentNode.append(foot);
  start = snap();
  return shell;
}

/** one connection's row: its words, its three presses (the switch on), who may use it, its record — each read in its three states
 *  (r10989 MUST 3: read and none, read and some, NOT READ said in place of the sentence, with no press that would act on it) */
function drawRow(app, r, ctx) {
  const row = el('div', 'connection-row'); row.dataset.id = r.id;
  const head = el('div', 'connection-row-head');
  head.append(el('span', 'connection-label', r.label), el('span', 'connection-command', r.command));
  const chip = el('span', 'connection-chip' + (r.lastReading && r.lastReading.signedIn === false ? ' signed-out' : r.lastReading && r.lastReading.signedIn === true ? ' signed-in' : ''), chipWords(r));
  head.append(chip);
  row.append(head);
  const rec = rowRecord(ctx.record, r.id);   // r10989 MUST 2: the route's ONE whole pass — «none» only of a connection read whole
  if (rec.kind === 'some') row.append(el('div', 'bnew-hint connection-last-used', rec.lastUsed ? t('Last used {when} by {who}', { when: at(rec.lastUsed.at), who: whoWords(rec.lastUsed) }) : t('Not used yet.')));
  if (r.lastWake) row.append(el('div', 'bnew-hint connection-last-wake', lastWakeWords(r.lastWake, t)));   // U5 (r11266 (d)): the last wake's result stands on the row
  for (const h of Array.isArray(r.heldBack) ? r.heldBack : []) row.append(el('div', 'connection-held', heldWords(h)));
  if (Array.isArray(r.heldBack) && r.heldBack.length) row.append(el('div', 'bnew-hint connection-held-do', ctx.canAct ? t('Take the name out of the declaration (Edit…), or change the value VibeSpace runs with; the note goes by itself at the next run whose value reads plain.')
    : t('Change the value VibeSpace runs with, or — once the Connections switch is on again — take the name out of the declaration (Edit…); the note goes by itself at the next run whose value reads plain.')));   // the switch off: no «Edit…» is drawn — the value first, the declaration after the switch
  const said = el('div', 'bnew-hint connection-said', ctx.kept.get(r.id) || '');
  const say = (a, ok) => {
    const text = a && a.ok ? ok : refusalWords(a);
    ctx.kept.set(r.id, text); said.textContent = text;
    if (!(a && a.ok) && !ctx.open()) showToast(text, { type: a && a.code === 'not_written' ? 'warning' : 'error' });   // T3: the row's own line while the dialog stands
    ctx.refresh();
  };
  if (ctx.canAct) {
    const acts = el('div', 'connection-acts');
    acts.append(
      btn(t('Edit…'), () => formDialog(r, (ok) => say({ ok: true }, ok)), 'connection-edit'),
      btn(t('Sign-in…'), () => { try { app.openConnectionSignIn(r.id); } catch { } }, 'connection-sign-in'),
      btn(t('Remove'), async () => {
        const id = r.id, label = r.label;   // captured before the await: the confirm's own values
        const yes = await showConfirmDialog({ title: t('Remove «{label}»', { label }), message: t('Who may use it is taken away first, then the declaration. The tool’s own sign-in stays in its own folder.'), confirmText: t('Remove'), danger: true });
        if (!yes) return;
        say(await call('DELETE', `/api/connections/${encodeURIComponent(id)}`), t('Removed.'));
      }, 'mounts-btn-danger connection-remove'),
    );
    row.append(acts);
  }
  // WHO MAY USE IT — in words, from the grants mirror ONCE IT IS IN; «Choose…» the picker (the switch on, the mirror read)
  const ws = whoState(ctx.grants, ctx.grantOf(r.id));
  const who = el('div', 'connection-who');
  who.append(el('div', 'connection-who-title', t('Who may use it')), el('div', 'connection-who-words' + (ws.kind === 'unread' ? ' connection-who-unread' : ''),
    ws.kind === 'unread' ? t('Who may use it could not be read.') : ws.kind === 'loading' ? t('Who may use it is not read yet.') : ws.kind === 'nobody' ? t('No conversation may use it yet.') : whoSentence(ws.stored, app)));
  if (ctx.canAct && (ws.kind === 'nobody' || ws.kind === 'some')) who.append(btn(t('Choose…'), () => whoDialog(app, r, ctx.grantOf(r.id), (ok) => say({ ok: true }, ok)), 'connection-who-choose'));
  who.append(el('div', 'bnew-hint', t('A plain command also works here; this choice does not decide it.')));
  row.append(who);
  // THE RECORD — this row's newest lines; no word of the command; «none» said ONCE (r10989 P1), NOT READ said as such
  const recEl = el('div', 'connection-record');
  recEl.append(el('div', 'connection-record-title', t('Runs through VibeSpace’s command')), el('div', 'bnew-hint', t('A direct run of the tool leaves no line here.')));
  if (rec.kind === 'notyet') recEl.append(el('div', 'bnew-hint connection-record-notyet', t('Not read yet')));   // r11052 T5: declared between the two reads
  else if (rec.kind === 'unread') recEl.append(el('div', 'bwho-refusal connection-record-unread', t('The record could not be read right now.')));   // said ONCE — the route's words would only repeat it (picture u4f-3)
  else if (rec.kind === 'none') recEl.append(el('div', 'bnew-hint connection-record-none', t('No run through VibeSpace’s command yet.')));
  else for (const l of rec.lines) recEl.append(el('div', 'connection-record-line', t('{when} — {who} — {verdict}', { when: at(l.at), who: whoWords(l), verdict: verdictWords(l.verdict) })));
  row.append(recEl, said);
  return row;
}

export function openConnectionsDialog(app) {
  const ss = getStateSync();
  const kept = new Map();   // row id → the last answer a press got here (never erased by a redraw)
  let live = true, gen = 0, lastAt = 0, askT = null, subscribed = false, switchSeen = null, offRead = null;
  // the grants mirror: 'loading' until its start answers, then 'in' (its start answered READ) or 'failed' — 主开发 r11052 THE MUST: the
  // start's ANSWER is read (the store answers false and never rejects); a failed start is asked again at every refresh (the store re-asks
  // a start that failed — src/lib/utils.js StateSync.init); a held one is said so until the hub's own snapshot lifts it
  let mirror = ss ? 'loading' : 'failed';
  // r11052 T6: AN AGENT'S LOOP DOES NOT DRIVE THE PAGE — ONE refresh a second at most, whatever asked for it (a mirror change, the
  // record's frame, the switch, a press)
  const ask = () => {
    if (!live || askT) return;
    askT = setTimeout(() => { askT = null; refresh(); }, Math.max(0, lastAt + 1000 - Date.now()));
  };
  const onAny = () => { ask(); };
  const onMsg = (m) => { if (m && m.type === 'connection-record') ask(); };
  // r10989 S4 / r11052 T4: the switch going off redraws the open dialog — the page that flips it draws from what it set (never the hub's
  // echo, which comes after the setting's delayed save)
  const onSwitch = (v) => { switchSeen = v === true; ask(); };
  const onRead = (name) => { if (name === 'grants') ask(); };   // r11092 W5: the grants store's being READ asks one refresh (an empty store tells no key)
  // one subject: the declared connections — ONE dialog lists them all
  const shell = createModalShell({ id: 'connections-dialog', opener: 'person', title: t('Connections'), dialogClass: 'bwho-dialog connections-dialog', kind: 'form',
    onClose: () => {
      live = false; if (askT) { clearTimeout(askT); askT = null; }
      try { ss?.off?.('connections', '*', onAny); ss?.off?.('grants', '*', onAny); } catch { }
      try { app?.ws?.offGlobal?.(onMsg); } catch { }
      try { app?.settings?.off?.('connections.cliLogins', onSwitch); } catch { }
      try { offRead?.(); } catch { }
    } });
  if (shell.raised) return shell;
  const intro = el('div', 'bnew-hint connections-intro', t('A connection is a command-line tool that keeps its own sign-in in its own folder. VibeSpace never copies or reads that sign-in.'));
  const list = el('div', 'connections-list');
  const addBtn = btn(t('Declare a connection…'), () => formDialog(null, (ok) => { showToast(ok); ask(); }), 'connections-declare');
  shell.body.append(intro, addBtn, list);
  const grantOf = (id) => { try { return ss?.get?.('grants', grantKey(id)) || null; } catch { return null; } };
  /** the grants mirror's start, its ANSWER read: true ⇒ 'in'; false (no answer, or held) ⇒ 'failed' — asked again at the next refresh */
  async function askGrants() {
    if (!ss) { mirror = 'failed'; return; }
    let okIn = false;
    try { okIn = await ss.init('grants'); } catch { okIn = false; }
    if (!subscribed && live) { subscribed = true; try { ss.on('grants', '*', onAny); } catch { } }   // a later snapshot asks a refresh — laid ONLY while the dialog stands (r11092 W4)
    mirror = okIn === true ? 'in' : 'failed';
  }
  async function refresh() {
    const my = ++gen; lastAt = Date.now();
    if (mirror !== 'in') await askGrants();   // r11052: a failed start is never stuck — asked again here, at every refresh
    const [r, rec] = (await Promise.all([fetchJson('/api/connections/read', { method: 'POST' }), fetchJson('/api/connections/record/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ per: 5 }) })])).map((x) => readAnswer(x));
    if (!live || my !== gen) return;   // r10989 S1: the newest draw wins — an older answer never draws over a newer one
    list.replaceChildren();
    const why = r && (r.unread || r.error);   // the store held, or the read itself failed: said as NOT READ, never as an empty list
    if (why || !r || !Array.isArray(r.connections)) { list.append(el('div', 'bwho-refusal connections-unread', t('The declared connections could not be read: {why}', { why: why || t('VibeSpace did not answer') }))); addBtn.hidden = true; return; }
    const on = switchSeen === null ? r.on === true : switchSeen;   // r11052 T4: what this page set, before the hub's echo
    addBtn.hidden = !on;   // off: its sentence below, never a control that cannot act
    if (!on) list.append(el('div', 'bnew-hint connections-off', t('With the Connections switch off, what is declared is shown here as it stands; nothing can be declared, changed or removed.')));
    const held = (() => { try { return !!(ss && typeof ss.unreadOf === 'function' && ss.unreadOf('grants')); } catch { return false; } })();
    const ctx = { canAct: on, kept, record: recordState(rec), grants: r.grantsRead === false || held ? 'failed' : mirror, grantOf, refresh: ask, open: () => live };
    for (const c of r.connections) list.append(drawRow(app, c, ctx));
    if (!r.connections.length) list.append(el('div', 'bnew-hint', t('No connection is declared.')));
  }
  try { ss?.init?.('connections').then(() => { if (live) ss?.on?.('connections', '*', onAny); }).catch(() => {}); } catch { /* the list reads by itself (POST /api/connections/read decides; the mirror only asks a refresh) */ }
  try { app?.ws?.onGlobal?.(onMsg); } catch { /* the record re-reads on the next redraw */ }
  try { app?.settings?.on?.('connections.cliLogins', onSwitch); } catch { /* the switch is read at every redraw */ }
  try { offRead = ss?.onRead?.(onRead) || null; } catch { /* a refresh reads the grants again by itself */ }
  refresh();
  return shell;
}
