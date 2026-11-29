// THE VAULT'S FILE ROW (lane lg-vault-file, B-0830 — design q-058 §1; the owner 2026-11-02: 「general 文件种类，这样什么 ssh key，
// 某些应用的授权文件啥的都能存进去了」): a FILE entry's facts on its row (its file's name, its size, its kind, a passphrase it
// needs), the owner's DOWNLOAD behind 验证是你 (the bytes go to the browser's own save — never drawn on the page), and
// 添加 › 文件… (pick or drop ONE file; its size is checked BEFORE it is read; then POST /api/vault/files). Every word a person
// reads goes through t(); every text lands by textContent. Nothing here keeps a byte past the press that read it.
import { notSignIn } from './person-input.js'; // B-b589 (c): the chrome's own boxes that are no sign-in wear the «not a sign-in» marks
import { t } from './i18n.js';
import { createModalShell, fetchJson, showToast, showConfirmDialog, copyText } from './utils.js';
import { revealValue, revealWords, revealLeftMs, revealHeaders, askRevealPassword, noteRevealLeft, forgetReveal } from './vault-reveal.js';
import { stampAt } from './page-time.js';   // lane ui-language: the ONE formatter of a time a person reads
import { wordsRefusalWords } from './vault-paste-box.js';   // the name / description rule's refusals in their own words
import { FILE_MAX, RUN_FILE_BYTES_MAX } from '../vault-file.js';   // THE cap (the owner's D1, 2026-11-03) — the page refuses a bigger file before reading a byte of it

const FILE_MIN = 8;   // = src/vault-file.js fileVerdict's floor (a shorter file cannot be masked in a run's output)
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (label, cls) => { const b = mk('button', cls, label); b.type = 'button'; return b; };

/** A size in a person's words. */
function sizeWords(n) {
  const b = Math.max(0, Math.floor(Number(n) || 0));
  if (b < 1024) return t('{n} bytes', { n: b });
  if (b < 1024 * 1024) return t('{n} KB', { n: Math.round(b / 102.4) / 10 });
  return t('{n} MB', { n: Math.round(b / 104857.6) / 10 });
}
const KIND_WORDS = { 'ssh-key': () => t('SSH key'), pem: () => t('Certificate or PEM'), generic: () => t('File') };
const fileKindWord = (k) => (KIND_WORDS[k] || KIND_WORDS.generic)();
/** 主开发 r4378 (a)(b): a file past what a run can carry says so ON ITS ROW, at once — the run's own refusal in a person's words
 *  (src/vault-file.js tooLargeForARunWords): its lines and size, the figure, and what still works. A plain mark: nothing greyed. */
function tooLargeForARunLine(f) {
  const fr = f && f.forRun;
  if (!fr || fr.fits !== false) return null;
  const size = sizeWords(fr.size), max = sizeWords(fr.max);
  return Number.isInteger(fr.lines)
    ? t('Too large for a run ({lines} lines, {size}) — a run carries files of up to {max} in all, so that every line of them can be kept out of its output. It stays in the vault: you can download it, and an agent can still ask you for it', { lines: fr.lines, size, max })
    : t('Too large for a run ({size}) — a run carries files of up to {max} in all, so that every line of them can be kept out of its output. It stays in the vault: you can download it, and an agent can still ask you for it', { size, max });
}

/** A file row's extras: `box` = its file line (name · size · kind), `chips` = the passphrase state, `doors` = Download. */
export function fileExtras(row) {
  const f = row && row.file;
  if (!f) return { box: null, chips: [], doors: [] };
  const box = mk('div', 'vw-file');
  box.append(mk('span', 'vw-file-name', f.name), mk('span', 'vw-file-meta', `${sizeWords(f.size)} · ${fileKindWord(f.kind)}`));
  const runLine = tooLargeForARunLine(f);
  if (runLine) { const m = mk('div', 'vw-file-run', runLine); m.dataset.state = 'too-large-for-a-run'; box.append(m); }
  // B-0830 U3a (the owner's D2 of 2026-11-03): what its HEADER says in the clear — a key's type and fingerprint (its public half
  // behind «Copy public key»), a certificate's subject, issuer and end date. Public facts: an agent's list carries them too.
  const d = f.derived || null;
  const doorsFirst = [];
  if (d && (d.publicKey || d.subject)) {
    const dv = mk('div', 'vw-file-derived');
    if (d.publicKey) {
      dv.append(mk('span', 'vw-file-meta', d.keyType || ''), mk('span', 'vw-file-fp', d.fingerprint || ''));
      const cp = btn(t('Copy public key'), 'vw-btn vw-file-copy-pub');
      cp.title = t('The public half of the key — not a secret: register it on a server or a code host');
      cp.onclick = async () => { const done = await copyText(d.publicKey); showToast(done ? t('Public key copied') : t('The browser refused the clipboard — nothing was copied'), done ? {} : { type: 'error' }); };
      doorsFirst.push(cp);
    }
    if (d.subject) {
      const ends = d.notAfter ? Date.parse(d.notAfter) : NaN;
      dv.append(mk('span', 'vw-file-subject', d.subject), ...(d.issuer ? [mk('span', 'vw-file-meta', t('issued by {issuer}', { issuer: d.issuer }))] : []), ...(d.fingerprint ? [mk('span', 'vw-file-fp', d.fingerprint)] : []),   // r5987 (c): a certificate's fingerprint, drawn as a key's is
        ...(Number.isFinite(ends) ? [mk('span', 'vw-file-meta', ends < Date.now() ? t('it ended {date}', { date: stampAt(ends, { words: true }) }) : t('it ends {date}', { date: stampAt(ends, { words: true }) }))] : []));
    }
    box.append(dv);
  } else if (d && d.derivable === false) box.append(mk('div', 'vw-file-meta', t('Its public half is not in its header — not shown')));
  else if (!d && (f.kind === 'ssh-key' || f.kind === 'pem')) box.append(mk('div', 'vw-file-meta vw-file-old', t('Stored before the vault read a key\'s public facts — they show once it is stored again (Replace file…)')));   // 主开发 r5885: an older entry says why it shows none (an unlock derives nothing)
  const chips = [];
  if (f.encrypted && d && !d.publicKey) box.append(mk('div', 'vw-file-meta vw-file-recipe', t('Only an OpenSSH key is decrypted here — to store this one without its passphrase, convert it on your own machine with ssh-keygen -p -N "" -f followed by the file, then add it again')));   // B-0830 U3a (b), r5838 (4): the refusal teaches the recipe
  if (f.encrypted) {
    const c = mk('span', 'vw-chip vw-chip-state vw-file-pass', t('Needs its passphrase'));
    c.dataset.state = 'encrypted';
    c.title = t('A private key protected by its passphrase, stored as it is — a command run with it needs that passphrase, and VibeSpace never types it');
    chips.push(c);
  }
  const dl = btn(t('Download'), 'vw-btn vw-file-download');   // the window's own door style (src/lib/vault-window.js btnEl)
  dl.title = t('Save the file on this device — asks for the second password unless this page verified it in the last 5 minutes; the file is never shown on the page');   // 主开发 r5043 (a): the reveal door's own 5-minute window per page, as for a text value
  dl.onclick = () => downloadFile(row, dl);
  const doors = [...doorsFirst, dl];
  if (f.encrypted && d && d.publicKey && row.store === 'secrets' && /^keyfile:/.test(String(row.entry || ''))) {   // B-0830 U3a (b): the owner's decrypt-then-store
    const dec = btn(t('Decrypt and store…'), 'vw-btn vw-file-decrypt');
    dec.title = t('Type its passphrase once: the vault keeps the key without it, so a command run with it needs no passphrase');
    dec.onclick = () => showDecryptDialog(row);
    doors.push(dec);
  }
  // 主开发 r5048 — «Replace file…» on the OWNER's file row (a keyfile entry): new bytes under the same entry (its run switch, who may use
  // it and every reference stand)
  if (row.store === 'secrets' && /^keyfile:/.test(String(row.entry || ''))) {
    const rp = btn(t('Replace file…'), 'vw-btn vw-file-replace');
    rp.title = t('Put a new file in its place — its name, its description and who may use it stay');
    rp.onclick = () => showFileReplaceDialog(row);
    doors.push(rp);
  }
  return { box, chips, doors };
}

/** U1c (主开发 r4774 B): the window's ONE line for the sealed files the record does not name — the gentler road FIRST (the right
 *  record put back opens them), then the owner's door. Nothing is greyed; no For-you item (nothing waits on it). */
export function keptLineWords(n) {
  return n === 1
    ? t('1 sealed file is kept that the vault\'s record does not name — for example after the record was put back from an older copy. Put the right vault record back to open it, or remove it.')
    : t('{n} sealed files are kept that the vault\'s record does not name — for example after the record was put back from an older copy. Put the right vault record back to open them, or remove them.', { n });
}
/** «Remove them…» (U1c): 验证是你 first (the second password), then a confirm that lists their sizes and dates only and says once
 *  that it cannot be undone; the hub removes them, each asked again at its own turn. → true when the hub removed them */
let keptBusy = false;   // 主开发 r5497 (6): a second press while one runs is ignored (nothing greyed — test-vault-inventory)
export async function removeKeptFiles(kept, opts = {}) {
  const refresh = typeof opts.refresh === 'function' ? opts.refresh : () => {};
  const n = (kept && kept.count) || 0;
  if (!n || keptBusy) return false;
  keptBusy = true;
  try { return await removeKeptOnce(kept, n, refresh); } finally { keptBusy = false; }
}
async function removeKeptOnce(kept, n, refresh) {
  if (!revealLeftMs() && !(await askRevealPassword())) return false;
  const items = ((kept && kept.files) || []).map((f) => t('{size} · sealed {when}', { size: sizeWords(f.size), when: stampAt(f.at, { words: true }) }));
  const ok = await showConfirmDialog({
    title: n === 1 ? t('Remove the sealed file the record does not name?') : t('Remove the {n} sealed files the record does not name?', { n }),
    message: n === 1 ? t('Removing it cannot be undone.') : t('Removing them cannot be undone.'),
    items, confirmText: t('Remove'), danger: true,
  });
  if (!ok) return false;
  const r = await fetchJson('/api/vault/files/kept/remove', { method: 'POST', headers: { ...revealHeaders(), 'Content-Type': 'application/json' }, body: '{}' });
  if (r && r.ok) {
    noteRevealLeft(r.leftMs);
    showToast(r.left > 0 ? t('{removed} removed — {left} could not be removed and are still kept', { removed: r.removed || 0, left: r.left }) : t('Removed the sealed files the record did not name'), r.left > 0 ? { type: 'error' } : undefined);
    refresh();
    return r.left === 0;
  }
  if (r && r.code === 'reveal_needs_password') forgetReveal();
  showToast(r && r.code ? revealWords(r) : t('Could not remove them — the hub did not answer'), { type: 'error' });
  return false;
}

/** base64 → bytes (the browser's own decoder). */
function bytesOf(b64) { const s = atob(String(b64 || '')); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
/** THE DOWNLOAD: the reveal door (验证是你 first when this page has no window) answers the file once; the browser saves it. */
async function downloadFile(row, b = null) {
  if (b) b.disabled = true;
  try {
    const r = await revealValue(row.id);
    if (!r || !r.ok) { if (r && r.code !== 'cancelled') showToast(revealWords(r), { type: 'error' }); return false; }
    if (typeof r.bytes !== 'string') { showToast(t('That stored value could not be opened'), { type: 'error' }); return false; }
    const bytes = bytesOf(r.bytes);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
    const a = mk('a');
    a.href = url; a.download = (r.file && r.file.name) || (row.file && row.file.name) || 'file'; a.hidden = true;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    bytes.fill(0);
    showToast(t('Downloading {name}…', { name: a.download }));   // the browser saves it (it may ask where, or the person may cancel) — never «saved» before it is
    return true;
  } finally { if (b) b.disabled = false; }
}

/** A file's refusal in a person's words. */
export function fileRefusalWords(code) {
  if (code === 'file_too_large') return t('The vault keeps files up to 1 MB — this one is bigger');
  if (code === 'entry_unknown_id') return t('That file is no longer in the vault');
  if (code === 'file_empty') return t('That file is empty');
  if (code === 'file_too_small') return t('A file under 8 bytes cannot be kept as a file — add it as a key or password instead');
  if (code === 'file_name_bad') return t('That file\'s name cannot be used — rename the file and choose it again');
  if (code === 'file_one') return t('Choose one file at a time');
  if (code === 'file_folder') return t('A folder cannot be kept — choose one file');
  if (code === 'bytes_bad') return t('The file did not arrive whole — pick it again');
  if (code === 'file_in_flight') return t('That file is still being saved — wait for its answer');   // r5813: a second Save while the first seals (it IS under way)
  if (code === 'wrong_passphrase') return t('That passphrase does not open the key — nothing changed');   // B-0830 U3a (b)
  if (code === 'not_encrypted') return t('That file needs no passphrase — there is nothing to decrypt');
  if (code === 'passphrase_bad') return t('That passphrase cannot be used — at most 4 KB, no NUL character, no line break');
  if (code === 'decrypt_busy') return t('That key is being decrypted right now — wait for that answer');
  if (code === 'decrypt_unsupported') return t('Only an OpenSSH key is decrypted here — to store this one without its passphrase, convert it on your own machine with ssh-keygen -p -N "" -f followed by the file, then add it again');
  if (code === 'decrypt_no_tool') return t('This hub has no ssh-keygen — install OpenSSH\'s client tools (the openssh-client package) on it, then try again');
  if (code === 'decrypt_no_memory_place' || code === 'decrypt_helper_blocked') return t('This hub has no memory-only folder it may use for the plain copy — decrypt the key on your own machine with ssh-keygen -p -N "" -f followed by the file, then add it again');
  if (code === 'decrypt_timeout') return t('Decrypting the key took too long — nothing changed; try again');
  if (code === 'decrypt_failed') return t('The key could not be decrypted — nothing changed');
  if (code === 'vault_locked') return t('The vault is locked (vault_locked) — unlock it, then save');
  if (code === 'name_required') return t('Give it a name');
  if (code === 'note_too_long' || code === 'name_too_long') return t('Shorten its name or description');
  if (code === 'note_secret' || code === 'name_secret' || code === 'hidden_chars' || code === 'note_lines' || code === 'name_lines') return wordsRefusalWords(code);   // the words rule's own refusals
  return t('The file could not be saved ({code})', { code: String(code || 'error') });
}

/** THE FILE BOX — pick (or drop) ONE file: its size checked before it is read, then read as bytes. `onPick({ name, size, b64 })`
 *  | `onPick(null)` (cleared); `onError(words)`. The bytes live in the caller's closure only until it sends them. */
export function filePickEl({ onPick = () => {}, onError = () => {} } = {}) {
  const zone = mk('div', 'vault-file-drop');
  const input = mk('input', 'vault-file-input'); input.type = 'file';
  const choose = btn(t('Choose a file…'), 'btn-cancel vault-file-choose');
  const label = mk('span', 'vault-file-picked', t('or drop it here'));
  zone.append(choose, label, input);
  input.hidden = true;
  choose.onclick = () => input.click();
  // ONE file, never a folder; the event stops HERE — a drop on this box must never reach a surface below it (the chat window's
  // own drop uploads a file into the agent's working folder: adversarial read r1 of U2, a BLOCKER)
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  const take = (file, { items = null, count = 1 } = {}) => {
    if (count > 1) { onPick(null); onError(fileRefusalWords('file_one')); return; }
    const entry = items && items[0] && typeof items[0].webkitGetAsEntry === 'function' ? items[0].webkitGetAsEntry() : null;
    if (entry && entry.isDirectory) { onPick(null); onError(fileRefusalWords('file_folder')); return; }
    if (!file) return;
    if (file.size > FILE_MAX) { onPick(null); label.textContent = t('or drop it here'); onError(fileRefusalWords('file_too_large')); return; }
    if (file.size < FILE_MIN) { onPick(null); label.textContent = t('or drop it here'); onError(fileRefusalWords(file.size ? 'file_too_small' : 'file_empty')); return; }
    const rd = new FileReader();
    rd.onerror = () => { onPick(null); label.textContent = t('or drop it here'); onError(t('That file could not be read')); };   // r5043 (d): the pick and its label cleared, as the too-large branch does
    rd.onload = () => {
      const u8 = new Uint8Array(rd.result);
      let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      u8.fill(0);
      label.textContent = `${file.name} · ${sizeWords(file.size)}`;
      onError('');
      onPick({ name: file.name, size: file.size, b64: btoa(s) });
    };
    rd.readAsArrayBuffer(file);
  };
  input.onchange = () => take(input.files && input.files[0]);
  zone.addEventListener('dragenter', stop);
  zone.addEventListener('dragover', (e) => { stop(e); zone.classList.add('vault-file-over'); });
  zone.addEventListener('dragleave', (e) => { e.stopPropagation(); zone.classList.remove('vault-file-over'); });
  zone.addEventListener('drop', (e) => { stop(e); zone.classList.remove('vault-file-over'); const dt = e.dataTransfer || {}; const fl = dt.files || []; take(fl[0], { items: dt.items || null, count: fl.length || 0 }); });
  return { el: zone, clear: () => { input.value = ''; label.textContent = t('or drop it here'); onPick(null); } };
}

/** 主开发 r5048 — «Replace file…»: the file box alone (its name and description stay — Edit… keeps those) → POST
 *  /api/vault/files/<id>/replace. The dialog says what the press changes for others, in one sentence; the entry's name is drawn
 *  as TEXT (the shell's title is a text node). The old file stays whole until the hub's one record write names the new one. */
function showFileReplaceDialog(row) {
  const entry = String((row && row.entry) || ''), id = entry.startsWith('keyfile:') ? entry.slice(8) : '';
  if (!id) return null;
  const name = String((row && row.label) || (row && row.file && row.file.name) || 'file');
  let picked = null, saveNow = () => {};
  const { dialog, body, close, raised } = createModalShell({ id: 'vault-file-replace', key: entry, title: t('Replace «{name}»', { name }), dialogClass: 'vault-file-add-dialog', escapeToClose: true,   // §103: its subject is the entry it replaces
    unsaved: { isDirty: () => !!picked, save: () => saveNow(), discard: () => { picked = null; } }, kind: 'form' });
  if (raised) return null;
  const err = mk('div', 'vault-secret-error'); err.setAttribute('role', 'status');
  const runNote = mk('div', 'vault-file-run-note'); runNote.setAttribute('role', 'status'); runNote.hidden = true;
  const sayFit = (p) => { const over = !!p && p.size > RUN_FILE_BYTES_MAX; runNote.textContent = over ? t('Larger than a run can carry ({max} in all) — the vault keeps it and you can download it, but a command an agent runs cannot get it', { max: sizeWords(RUN_FILE_BYTES_MAX) }) : ''; runNote.hidden = !over; };
  const pick = filePickEl({ onPick: (p) => { picked = p; sayFit(p); }, onError: (w) => { err.textContent = w; } });
  const help = mk('div', 'vault-words-help', t('Runs and agents that may use this file get the new file from their next run on; its name, its description and who may use it stay as they are.'));
  const foot = mk('div', 'dialog-footer');
  const cancel = btn(t('Cancel'), 'btn-cancel');
  const save = btn(t('Replace'), 'btn-create');
  foot.append(cancel, save);
  body.append(help, pick.el, runNote, err);
  dialog.append(foot);
  cancel.onclick = () => { picked = null; close(); };
  save.onclick = saveNow = async () => {
    if (!picked) { err.textContent = t('Choose a file first'); return; }
    save.disabled = true;
    const r = await fetchJson(`/api/vault/files/${encodeURIComponent(id)}/replace`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: picked.name, size: picked.size, bytes: picked.b64 }) });
    save.disabled = false;
    if (r && r.ok) { picked = null; close(); showToast(t('Replaced the file of {name}', { name })); return; }
    err.textContent = fileRefusalWords(r && r.code);
  };
  return { dialog, close };
}

/** B-0830 U3a (b) — «Decrypt and store…» (主开发 r5838 (2)): what the person is told BEFORE the press — after it, whoever may use the
 *  entry uses it with nothing asked of the person; the dialog names the STANDING holders (the hub's read of «Who may use it…» and
 *  the run switch, at its open and again at the press — 主开发 r6120), says the approvals for a few hours or one command end now,
 *  or that it cannot tell. The passphrase is typed once, sent once, and the field is emptied after every press; 验证是你 first
 *  when this page has no window. */
function whoMayUseWords(h) {
  // 主开发 r6120: ONLY what is durable and true — the STANDING holders by name (read fresh at the dialog's open and again at its press),
  // or that there is none; ONE sentence that approvals given for a few hours or for one command END NOW (the decrypt ends them and
  // those conversations ask again); where the standing grants cannot be read, that it cannot tell
  if (!h || h.unknown) return [t('The vault cannot read its standing grants right now — it cannot tell you who would use it with no passphrase after this')];
  const names = (Array.isArray(h.standing) ? h.standing : []).map((m) => (m.kind === 'everyone' ? t('every agent') : String(m.name || m.key || '').slice(0, 60))).filter(Boolean);
  const lines = [names.length ? t('{n} may use it with no passphrase after this — its standing grants: {names}', { n: names.length, names: names.join(', ') }) : t('No standing grant names it.')];
  if (h.open) lines.push(t('«Usable by agent runs» is on: any agent\'s run may use it after this — each new kind of command still shows you its card.'));
  lines.push(t('Approvals given for a few hours or for one command end now — those conversations ask again at their next run.'));
  return lines;
}
function showDecryptDialog(row) {
  const entry = String((row && row.entry) || ''), id = entry.startsWith('keyfile:') ? entry.slice(8) : '';
  if (!id) return null;
  const name = String((row && row.label) || (row && row.file && row.file.name) || 'file');
  let saveNow = () => {}, busy = false;
  const { dialog, body, close, raised, ready } = createModalShell({ id: 'vault-file-decrypt', key: entry, title: t('Decrypt and store «{name}»', { name }), dialogClass: 'vault-file-add-dialog', escapeToClose: true,
    unsaved: { isDirty: () => !!pass.value, save: () => saveNow(), discard: () => { pass.value = ''; } }, kind: 'form' });
  if (raised) return null;
  const help = mk('div', 'vault-words-help', t('The vault keeps this key without its passphrase from now on: a command run with it needs no passphrase. Its plain copy is made in the hub\'s memory only and removed at once; the passphrase is not kept.'));
  const who = mk('div', 'vault-words-help vault-file-decrypt-who');
  let sig = null;
  const drawWho = (h) => { who.textContent = ''; for (const l of whoMayUseWords(h)) who.append(mk('div', '', l)); sig = h && typeof h.sig === 'string' ? h.sig : null; };
  who.append(mk('div', '', t('Reading who may use it…')));
  ready.then((shell) => { if (shell) fetchJson(`/api/vault/files/${encodeURIComponent(id)}/holders`).then((h) => drawWho(h && h.ok ? h : { unknown: true }), () => drawWho({ unknown: true })); });   // read FRESH when the form OPENS (r6120; §103 r4: a keyed form may wait behind the open one)
  const pass = document.createElement('input'); pass.type = 'password'; pass.className = 'vault-pw vault-file-decrypt-pass'; pass.autocomplete = 'off'; pass.spellcheck = false; pass.setAttribute('aria-label', t('Its passphrase'));
  const label = mk('label', 'vault-secret-field'); label.append(mk('span', 'vault-secret-label', t('Its passphrase')), pass);
  const err = mk('div', 'vault-secret-error'); err.setAttribute('role', 'status');
  const foot = mk('div', 'dialog-footer');
  const cancel = btn(t('Cancel'), 'btn-cancel');
  const save = btn(t('Decrypt and store'), 'btn-create');
  foot.append(cancel, save);
  body.append(help, who, label, err);
  dialog.append(foot);
  cancel.onclick = () => { pass.value = ''; close(); };
  save.onclick = saveNow = async () => {
    if (busy) return;
    const p = pass.value;
    pass.value = '';   // emptied after EVERY press — the typed passphrase never stays on the page
    if (!p) { err.textContent = t('Type its passphrase first'); return; }
    busy = true;
    try {
      if (!revealLeftMs() && !(await askRevealPassword())) return;
      const r = await fetchJson('/api/vault/files/decrypt', { method: 'POST', headers: { ...revealHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ id, passphrase: p, sig }) });   // sig: the standing list this dialog showed — read again at the press (r6120)
      if (r && r.ok) { noteRevealLeft(r.leftMs); close(); showToast(t('Stored «{name}» without its passphrase', { name })); return; }
      if (r && r.code === 'holders_changed') { drawWho({ standing: r.standing, sig: r.sig, open: r.open, unknown: r.unknown }); err.textContent = t('Who may use it changed while this dialog was open — read the new list, then press again'); return; }   // nothing stored: the new list drawn once
      if (r && r.code === 'reveal_needs_password') forgetReveal();
      err.textContent = r && r.code === 'reveal_needs_password' ? revealWords(r) : fileRefusalWords(r && r.code);
    } finally { busy = false; }
  };
  return { dialog, close };
}

/** 添加 › 文件… — the owner's FILE: the file, a name (default: the file's name without its extension), a description →
 *  POST /api/vault/files (a person on this page; unlocked only). `refresh()` redraws the window's list on success. */
export function showFileAddDialog({ refresh = () => {} } = {}) {
  let saveNow = () => {};
  let picked = null;
  // one subject: one file being added (the 文件… door)
  const { dialog, body, close, raised } = createModalShell({ id: 'vault-file-add', title: t('Add a file'), dialogClass: 'vault-file-add-dialog', escapeToClose: true,
    unsaved: { isDirty: () => !!(picked || name.value || note.value), save: () => saveNow(), discard: () => { picked = null; } }, kind: 'form' });
  if (raised) return null;
  const field = (label, control) => { const l = mk('label', 'vault-secret-field'); l.append(mk('span', 'vault-secret-label', label), control); return l; };
  const err = mk('div', 'vault-secret-error'); err.setAttribute('role', 'status');
  const name = mk('input', 'vault-pw vault-secret-name'); name.type = 'text'; name.maxLength = 80; name.autocomplete = 'off'; notSignIn(name); name.placeholder = t('What it is — e.g. Deploy key for the build server');
  const note = mk('textarea', 'vault-pw vault-secret-note'); note.rows = 2; note.maxLength = 400; note.placeholder = t('What it is for — which system, which account, what it may do (agents that may use it read this)');
  // 主开发 r4378 (b): the door says AT ONCE when the chosen file is over what a run can carry — a plain note; the save stays a save
  const runNote = mk('div', 'vault-file-run-note'); runNote.setAttribute('role', 'status'); runNote.hidden = true;
  const sayRunFit = (p) => { const over = !!p && p.size > RUN_FILE_BYTES_MAX; runNote.textContent = over ? t('Larger than a run can carry ({max} in all) — the vault keeps it and you can download it, but a command an agent runs cannot get it', { max: sizeWords(RUN_FILE_BYTES_MAX) }) : ''; runNote.hidden = !over; };
  const pick = filePickEl({ onPick: (p) => { picked = p; sayRunFit(p); if (p && !name.value) name.placeholder = p.name.replace(/\.[^.]{1,12}$/, '') || p.name; }, onError: (w) => { err.textContent = w; } });
  const help = mk('div', 'vault-words-help', t('An SSH key, a certificate, a kubeconfig, a licence file — up to 1 MB. A command an agent runs gets files of up to {max} in all, each as a private file for that run; nobody sees a file\'s contents on a page.', { max: sizeWords(RUN_FILE_BYTES_MAX) }));
  const foot = mk('div', 'dialog-footer');
  const cancel = btn(t('Cancel'), 'btn-cancel');
  const save = btn(t('Save to vault'), 'btn-create');
  foot.append(cancel, save);
  body.append(help, field(t('File'), pick.el), runNote, field(t('Name'), name), field(t('Description'), note), err);
  dialog.append(foot);
  cancel.onclick = () => { picked = null; close(); };
  save.onclick = saveNow = async () => {
    if (!picked) { err.textContent = t('Choose a file first'); return; }
    save.disabled = true;
    const r = await fetchJson('/api/vault/files', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: name.value, note: note.value.replace(/\s*[\r\n]+\s*/g, ' '), filename: picked.name, size: picked.size, bytes: picked.b64 }) });
    save.disabled = false;
    if (r && r.ok) {
      picked = null; close();
      showToast(r.encrypted ? t('Saved to the vault: {name} — it needs its passphrase, which a command run with it must have (VibeSpace never types it)', { name: r.label || name.value }) : t('Saved to the vault: {name}', { name: r.label || name.value }));
      try { refresh(); } catch { }
      return;
    }
    err.textContent = fileRefusalWords(r && r.code);
  };
  return { dialog, close };
}
