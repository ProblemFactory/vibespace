import { standsWords, notPastedWords, pasteIntoWords } from './upload-ask.js';   // r6992: the ONE wording of «already here», and a Cancel's own words
import { driveAwayWords, showToast, showInputDialog, showConfirmDialog, copyText, formatSize, createModalShell, freshKey, attachPopoverClose, placeMenu, absUrl as absUrlShared, hostsHeldWords, heldWordsOf, pagesHeldWords } from './utils.js';
import { t, resolveLang } from './i18n.js';
import { wordsFor as mountWords } from '../mount-error-words.js'; // B-02f6: a pull folder's hold worded by its code (the row's own words)
import { agentUpdateAction, isAgentOld } from './agent-update-door.js'; // B-bd27 X1: «Update its agent…» on a refusal for an old agent
import { stampAt as when, num } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { startFileDownload } from './file-download.js';
import { enterRow } from './resume-pacer.js'; // row B-8c35: the window that a conversation runs in
import { isOfficeFile } from '../office-open.js'; // §7.9: which files offer "Open with LibreOffice" (the PURE table)
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place
/** the app's file clipboard changed (a Copy, a Cut, a Cut's paste): the bar's ⋯ judges again whether the window's menu holds a row
 *  (the paste door, r6999) — trailing-bar.js listens */
const clipboardMoved = () => { try { window.dispatchEvent(new CustomEvent('vs-file-clipboard')); } catch { } };
/** r7421 (4): a Cut whose paste has moved its items (any door) — an offer drawn before is never pressed into a failure */
const CUT_DONE = new WeakSet();

/**
 * FileExplorer ops mixin — context/background menus, clipboard (copy/cut/
 * paste), rename/delete/duplicate, archive compress/extract, properties,
 * new file/folder. Extracted from file-explorer.js (2.92.0 split).
 */
// lane windows-device-fs verify-r2: a Files refusal the hub sent as a CODE (src/remote-fs.js fsErrorBody), in the reader's
// language — the English `error` beside it is for older clients and agents. Any other error: its own text, as before.
const WIN_UNSUPPORTED = {
  zip: () => t('folder download as .zip is not available on Windows machines yet'),
  'archive-list': () => t('opening an archive (.zip / .tar) is not available on Windows machines yet'),
  'archive-entry': () => t('opening a file inside an archive is not available on Windows machines yet'),
  'archive-extract': () => t('extracting an archive is not available on Windows machines yet'),
  'make-archive': () => t('making an archive (.zip / .tar) is not available on Windows machines yet'),
};
/** B-bd27 X1: a refusal that says the machine's agent is too old carries its door as the toast's action (undefined otherwise). */
export const fsErrorAction = (d, host = null) => (d && isAgentOld(d.code) ? agentUpdateAction(host || (d.params && d.params.machine) || null) : undefined);
/** B-23e5, 主开发's r275 / r316 / r336: the header a person's own press carries — ONE door today, the Files window's Refresh (its
 *  toolbar button, its folded toolbar menu, its context menu; the door census in test-safe-fs-path-memory names each); the hub asks
 *  such a call once even when it remembers the path as dead */
export const ATTENDED_HEADERS = Object.freeze({ 'X-VibeSpace-Attended': '1' });
// B-23e5 line 311's musts — r2221 item 6 / r2222 (6): a «saved» reply NAMES the text it saved (its length and digest); the page
// compares it with the text it sent — a reply that does not (a proxy's page, a body that could not be read) is no reply. The digest is
// the hub's own (src/server/file-writes.js digestOf: cyrb53 over UTF-16 code units — a plain-http page has no Web Crypto).
export function textDigest(text) {
  const s = String(text);
  let h1 = 0xdeadbeef ^ s.length, h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
export const namesText = (data, text) => !!(data && data.saved && data.saved.length === String(text).length && data.saved.digest === textDigest(text));
// r2221 LAW C: ONE sentence for every press a save still out answers — Save, Save & Close, Reload, the code editor's ✕, the pane's ✕
export const stillSavingWords = (name) => t('{name}: still saving…', { name });

/** B-e0df (r6076 (1)(b)(c)): what a folder merge SAID, in the reader's language — another copy's stage in the folder (running, or left
 *  by one that stopped: never removed by its look), one inside the copy, not copied, and a move that therefore kept its source */
export function fsNoteText(n) {
  if (n && n.code === 'modes_not_kept') return t("{name} landed, but the disk at «{dest}» keeps no permissions: it stands with that disk's own", { dest: n.dest || '', name: n.name || '' });   // 主开发 r9578 (6)
  if (n && n.code === 'owner_not_kept') return t('{name} landed at «{dest}», but its owner could not be kept', { name: n.name || '', dest: n.dest || '' });   // 主开发 r9783 (6) — r12178 F5: what is known (a disk may map the login to another owner; only some items may have been refused)
  if (n && n.code === 'source_changed') return t('{name} landed, but its source changed while it was copied — a file was gone before its permissions were read: that copy stands readable by its owner only', { name: n.name || '' });   // 主开发 r9689 (d) — «readable by its owner only» is true because of the far script's `umask 077` line (src/routes/files.js stagedCopyScript)
  if (n && n.code === 'stage_left') return t('another copy\'s unfinished stage stands in «{dest}»: {name} — not part of this copy (a copy still running, or one that stopped)', { dest: n.dest || '', name: n.name || '' });
  if (n && n.code === 'stage_skipped') return t('not copied: {name} — an earlier copy\'s unfinished stage inside the copied folder', { name: n.name || '' });
  if (n && n.code === 'source_kept') return t('the move kept its source «{name}»: it holds what was not copied', { name: n.name || '' });
  if (n && n.code === 'source_unchecked') return t('the move kept its source «{name}»: it could not be checked for what cannot be copied', { name: n.name || '' });   // 主开发 r13685 (3): a move between machines whose count was not known
  if (n && n.code === 'left_out') return t('{name}: {n} item(s) left out — a pipe, a socket or a device is not copied', { name: n.name || '', n: num(Number(n.count) || 0) });   // 主开发 r13111 (A): what a copy left out, said at its end
  // 主开发 r6651 (7): a move that replaced a folder whose set-aside could not be removed after — which folder is left, and where
  if (n && n.code === 'aside_kept') return t('«{name}» was replaced, but the one it replaced could not be removed ({why}): it is left as {aside} in {dir}', { name: n.name || '', why: n.why || '?', aside: n.aside || '', dir: n.dir || '' });
  return '';
}
// round 3's second follow (主开发 r7340 F1 / r7516 (2)): the stop's WHY, a plain phrase the worker chose by the error's code (src/safe-fs-worker.js
// WHY), said in the reader's language — never the call's words, a path or a partial's name
const MERGE_WHY = Object.freeze({ 'permission denied': () => t('permission denied'), 'the disk is full': () => t('the disk is full'), 'the disk is read-only': () => t('the disk is read-only'), 'the disk could not read or write it': () => t('the disk could not read or write it'), 'it was no longer there': () => t('it was no longer there'), 'its name is too long for that disk': () => t('its name is too long for that disk'), 'too many files were open': () => t('too many files were open'), 'it could not be copied': () => t('it could not be copied'), 'it is a socket, a pipe or a device, which cannot be copied': () => t('it is a socket, a pipe or a device, which cannot be copied'), 'a link stands in its place': () => t('a link stands in its place'), 'a file stands in its place': () => t('a file stands in its place'), 'a folder stands in its place': () => t('a folder stands in its place'), cancelled: () => t('cancelled') });
export function fsErrorText(d) {
  const p = (d && d.params) || {};
  // r7340: THIS machine's copy or move with Replace stopped (or was cancelled): ONE sentence — what landed of how many, where, the file, why
  // r7823 (2) / (4): nothing landed before the stop; a Cancel says WHERE it stopped (never a second «cancelled»); the deadlines worded
  if (d && d.code === 'merge_stopped' && p.total == null) return t('nothing landed in {dest}: {file}: {why}', { dest: String(p.dest || ''), file: String(p.file || ''), why: (MERGE_WHY[p.why] || MERGE_WHY['it could not be copied'])() });
  // row B-420a: a Cancel INSIDE one large file (written in pieces) — how much of it had landed; its unfinished copy removed by its own record
  if (d && d.code === 'cancel_in_file') return t('the Cancel stopped {name} at {bytes} of {size}: its unfinished copy was removed', { name: String(p.name || ''), bytes: formatSize(Number(p.bytes) || 0), size: formatSize(Number(p.size) || 0) }) + (p.move ? ' — ' + t('the source stands as it was') : '') + (p.replace ? ' — ' + t('the file standing at its name stays as it was') : '');
  if (d && d.code === 'merge_stopped' && p.why === 'cancelled' && Number.isInteger(p.bytes) && Number.isInteger(p.size)) return t('landed {landed} of {total} in {dest} — stopped inside {file} at {bytes} of {size}: its unfinished copy was removed', { landed: String(p.landed), total: String(p.total), dest: String(p.dest || ''), file: String(p.file || ''), bytes: formatSize(p.bytes), size: formatSize(p.size) });
  if (d && d.code === 'link_lost') return t("the link to that machine was lost: the copy of {name} there may still finish or be removed by itself", { name: String(p.name || '') });   // 主开发 r9453 (b): unknown, never «nothing stands»
  // follow (主开发 r9366 (2)): a MOVE on one ssh machine — its source said at every end; BOTH standing said by name when its removal failed
  // 主开发 r9689 (a): the link ended while the name was being taken — NOT KNOWN whether it landed, never «nothing stands» or «cancelled»
  if (d && d.code === 'landing_unknown') return p.move ? t('the link to that machine ended while {name} was taking its new name there: whether it was moved is not known — look in «{dest}» and at its source', { name: String(p.name || ''), dest: String(p.dest || '') }) : t('the link to that machine ended while {name} was taking its name there: whether it landed is not known — look in «{dest}»', { name: String(p.name || ''), dest: String(p.dest || '') });
  if (d && d.code === 'move_source_unknown') return t("{name} stands at its new place, but the link was lost before its source's removal was heard: the source may still stand", { name: String(p.name || '') });
  if (d && d.code === 'move_source_left') return t('{name} was copied to its new place, but its source could not be removed whole: both stand — what is left of it stays at {from}', { name: String(p.name || ''), from: String(p.from || '') });
  if (d && p.move && d.code === 'cancel_staged') return t('cancelled after {landed} of {total} files: the unfinished copy of {name} was removed, nothing stands at its name (a file is copied whole between two looks at the Cancel)', { landed: String(p.landed), total: String(p.total), name: String(p.name || '') }) + ' — ' + t('the source stands as it was');
  if (d && p.move && d.code === 'copy_unfinished') return (p.replace ? (p.named ? t('the move of {name} on that machine did not finish while it was taking its name: the link to a folder that stood at its name was removed', { name: String(p.name || '') }) : t('the move of {name} on that machine did not finish: the file standing at its name stays as it was', { name: String(p.name || '') })) : t('the move of {name} on that machine did not finish: nothing stands at its new name', { name: String(p.name || '') })) + ' — ' + t('the source stands as it was');
  if (d && p.move && d.code === 'made_meanwhile') return t('a name was made at {name} while it was moved: nothing was moved', { name: String(p.name || '') });
  if (d && d.code === 'cancel_staged') return t('cancelled after {landed} of {total} files: the unfinished copy of {name} was removed, nothing stands at its name (a file is copied whole between two looks at the Cancel)', { landed: String(p.landed), total: String(p.total), name: String(p.name || '') });
  if (d && d.code === 'copy_unfinished') return p.replace ? (p.named ? t('the copy of {name} on that machine did not finish while it was taking its name: the link to a folder that stood at its name was removed', { name: String(p.name || '') }) : t('the copy of {name} on that machine did not finish: the file standing at its name stays as it was', { name: String(p.name || '') })) : t('the copy of {name} on that machine did not finish: nothing stands at its name', { name: String(p.name || '') });
  if (d && d.code === 'made_meanwhile') return t('a name was made at {name} while it was copied: the copy was not put there', { name: String(p.name || '') });
  if (d && d.code === 'merge_stopped' && p.why === 'cancelled') return t('landed {landed} of {total} in {dest} — stopped at {file}', { landed: String(p.landed), total: String(p.total), dest: String(p.dest || ''), file: String(p.file || '') });
  if (d && d.code === 'merge_deadline') return p.verb === 'copy' ? t('the copy into {dest} did not end within {min} minutes and was stopped: what it had copied stands there; the one file it was writing may be left beside its own name, half-written, under a temporary name', { dest: String(p.dest || ''), min: String(p.min || '') }) : t('the move into {dest} did not end within {min} minutes and was stopped: what it had moved stands there, the rest stays where it was', { dest: String(p.dest || ''), min: String(p.min || '') });
  if (d && d.code === 'merge_stopped') return t('landed {landed} of {total} in {dest}: {file}: {why}', { landed: String(p.landed), total: String(p.total), dest: String(p.dest || ''), file: String(p.file || ''), why: (MERGE_WHY[p.why] || MERGE_WHY['it could not be copied'])() });
  if (d && d.error === 'cancelled before anything was copied') return t('cancelled before anything was copied');
  if (d && d.error === 'cancelled before anything was moved') return t('cancelled before anything was moved');
  if (d && d.code === 'device_agent_outdated') return t("this machine's agent is {version}, too old to browse files on Windows — rerun the device's install command (Remote → {machine} → Pairing command)", { version: p.version || t('an older version'), machine: p.machine || '?' });
  if (d && d.code === 'windows_unsupported' && WIN_UNSUPPORTED[p.op]) return WIN_UNSUPPORTED[p.op]();
  // lane file-preview-mount (userW inc-mvq4hn9x): the mount guard's refusal, said by the files router (src/routes/files.js
  // syncRefusedBody) — the storage by name, why, the way on; never the guard's raw «refused: a synchronous fs call…»
  if (d && d.code === 'storage_sync_refused') return p.mount ? t('this file is on the storage «{mount}», and this kind of preview cannot be shown for a file on a storage yet — download it, or copy it to a local folder and open it there', { mount: p.mount }) : t('this file is on a storage, and this kind of preview cannot be shown for a file on a storage yet — download it, or copy it to a local folder and open it there');
  if (d && d.code === 'parse_busy') return t('another document is being parsed — try again in a moment'); // the parse lane's turn never came (src/safe-fs.js LANES)
  // r3333 unit 2 (src/routes/files.js): the extraction journal HELD unread, or torn in this run — refused before anything starts
  if (d && d.code === 'extract_journal_unread') return t("the extraction journal could not be read, so it is not known whether an earlier extraction into this folder was cut short — try again when it reads (it is read again by itself)");
  if (d && d.code === 'extract_journal_torn') return t("the extraction journal's earlier record did not parse (it is kept aside), so it is not known whether an earlier extraction into this folder was cut short — extract it into a new or empty folder");
  if (d && d.code === 'extract_journal_unwritten') return t('the extraction journal could not be written, so an extraction cut short here could not be repaired by a later one — nothing was extracted; try again when VibeSpace can write its data folder again');   // B-574d: the mark not on disk — nothing started
  // B-3b03: the file pool had no live worker (its readers restart after a storage that did not answer) — refused, never run on the hub's loop
  if (d && d.code === 'storage_drive_away') return driveAwayWords();   // row B-e5ba: the drive that holds VibeSpace's data (src/server/data-drive.js)
  if (d && d.code === 'storage_no_worker') return t('the file readers are restarting — try again in a moment');
  if (d && d.code === 'storage_path_trying') return t('this folder or file is still being tried — wait for the answer to the first press');   // B-23e5's remainder
  if (d && d.code === 'storage_busy') return t('the file readers are all busy — try again in a moment');
  // r2299 LAW A (src/server/file-writes.js): a write that ended UNKNOWN — it may have been saved (never «not saved»); one the pool shows
  // never started; the read's own «not there» (r2221 ★7)
  if (d && d.code === 'write_unknown' && d.params && d.params.incomplete) return t('the write did not reply — it may have been saved, or the file there may be incomplete');   // B-bcb8's save unit (r6174 (c)): the field the editors read — an upload is a write too
  if (d && d.code === 'write_unknown') return t('the write did not reply — it may have been saved');
  if (d && d.code === 'write_never_started') return t('it never started');
  if (d && d.code === 'check_too_many') return t('more than {max} names in one check — upload fewer at a time', { max: p.max || 2000 });   // B-1db4's last round (r6726 4): the check's bound, worded (a caller that does not slice)
  // B-e0c3 (r8015 / r8019): the resume road's refusals a person meets, in their words
  if (d && d.code === 'upload_resume_paused') return t('paused at {pct}%: no connection — upload it again to go on from there', { pct: p.size ? Math.floor((Number(p.held) || 0) * 100 / p.size) : 0 });
  if (d && d.code === 'upload_disk_floor') return t("not enough room is left on the hub's disk for this file");
  if (d && d.code === 'upload_resume_placing') return t('{name} is still being written: its result has not come back; Retry asks for it (nothing is sent again)', { name: p.name || '' });   // B-e0c3 (主开发 r8391 (3) / r8402 (1)): the wait on «busy» ran out — «being written», the line's own word
  if (d && d.code === 'upload_dest_unread') return t('{dir} could not be read ({why}) — nothing was sent; upload it again when its storage answers', { dir: p.dir || '', why: p.why || '?' });   // r8402 (2): a raw failure of the start's look, by its code — never an errno line in a toast
  if (d && d.code === 'upload_remote_whole') return t('this is {size} — over the {max} the hub sends to another machine in one write, so it was not sent', { size: p.size || '?', max: p.max || '?' });   // B-e0c3 (主开发 r8361 MUST 1): refused at the start, before any piece
  if (d && d.code === 'upload_dest_unwritable') return t('this hub may not write in {dir} — nothing was sent', { dir: p.dir || '' });   // r8361 (f): judged at the start
  if (d && d.code === 'upload_resume_bound') return t('this sign-in already holds {count} unfinished uploads — remove one and go on', { count: p.count || 0 });
  if (d && d.code === 'upload_file_unreadable') return t('this file could not be read on this device — it may have been moved or deleted since it was picked');   // B-bf17 (r8059 (A)): the file's own fault, by a read of its first byte — never said as a lost connection
  if (d && d.code === 'upload_no_answer') return t('the connection ended before the hub answered — the file may not have arrived; upload it again');   // B-bf17 (r8047 (6)): the tree's own words for a network failure, never a browser's
  if (d && d.code === 'upload_target_stands') return t('«{name}» already stands there: not uploaded — upload it again to be asked whether to replace it', { name: p.name || '' });   // B-1db4: an upload without the person's word, a name that stands (an old tab, a race) — never replaced
  // B-6821: a move / a rename on another machine onto a name that stands there — refused by name (src/routes/files.js), in the reader's language
  if (d && d.code === 'move_target_stands') return p.keeps === false ? t('«{name}» already stands there — a move on that machine does not replace it: rename or remove the one standing there first', { name: p.name || '' }) : t('«{name}» already stands there — a move on that machine does not replace it: rename or remove the one standing there first, or copy it without Replace, which adds the new files and keeps those standing', { name: p.name || '' });   // B-e0df round 3 (r6339 (2)): a machine served by its device agent — what can be done there
  // 主开发 r7147: the kind conflict a Replace refuses before anything moves (a file onto a folder, a folder onto a file or a link) — the
  // sentence named to the owner, in the reader's language
  if (d && d.code === 'kind_stands') return p.kind === 'folder' ? t('{name} is a folder, not a file — nothing was replaced', { name: p.name || '' }) : p.kind === 'file' ? t('{name} is a file, not a folder — nothing was replaced', { name: p.name || '' }) : t('{name} is a link, not a folder (a copy never writes through a link) — nothing was replaced', { name: p.name || '' });
  if (d && d.code === 'replace_not_here') return p.keeps === false ? t('«{name}» already stands there — that machine does not merge a copy into it yet: rename or remove the one standing there first', { name: p.name || '' }) : t('«{name}» already stands there — that machine does not merge a copy into it yet: rename or remove the one standing there first, or copy without Replace, which adds the new files and keeps those standing', { name: p.name || '' });   // fresh read 3 (M4): a dialled machine's copy nests — no advice it would betray
  if (d && d.code === 'rename_case_kept') return t('«{name}» keeps its old case on this disk: nothing was renamed — rename it to another name first, then to the new one', { name: p.name || '' });   // B-32f1 (r6556): a case-blind disk under a Linux hub kept the case
  // 主开发 r14051 F1: the delete's door refusal (src/routes/files.js), in the reader's language
  if (d && d.code === 'delete_target_refused') return t('«{name}» is refused: a delete names one entry by its own name — never the home, the root, or a path with a «.» or «..» part; nothing was deleted', { name: p.name || '' });
  if (d && d.code === 'file_stands') return t('«{name}» is there already: nothing was made and nothing was changed — pick another name', { name: p.name || '' });
  if (d && d.code === 'rename_target_stands') return t('«{name}» already stands there: nothing was renamed — pick another name, or move or rename the one that stands there first', { name: p.name || '' });
  // 主开发 r6632 (5): the file road between machines (src/routes/files.js crossHostTransfer) — its refusals by code, in the reader's language
  if (d && d.code === 'src_gone') return p.move ? t('the file {src} is no longer there: nothing was moved', { src: p.src || '' }) : t('the file {src} is no longer there: nothing was copied', { src: p.src || '' });
  if (d && d.code === 'src_dangling') return p.move ? t('the file {src} is a link to nothing there: nothing was moved', { src: p.src || '' }) : t('the file {src} is a link to nothing there: nothing was copied', { src: p.src || '' });
  if (d && d.code === 'src_denied') return p.move ? t('the file {src} may not be read there: nothing was moved', { src: p.src || '' }) : t('the file {src} may not be read there: nothing was copied', { src: p.src || '' });
  if (d && d.code === 'size_zero_with_bytes') return p.move ? t('the file {src} states its size as 0 but has bytes (a file its system writes as it is read): nothing was moved', { src: p.src || '' }) : t('the file {src} states its size as 0 but has bytes (a file its system writes as it is read): nothing was copied', { src: p.src || '' });
  if (d && d.code === 'size_unknown') return p.move ? t('the size of {src} could not be read{why}: nothing was moved', { src: p.src || '', why: p.why ? ` (${p.why})` : '' }) : t('the size of {src} could not be read{why}: nothing was copied', { src: p.src || '', why: p.why ? ` (${p.why})` : '' });
  if (d && d.code === 'move_size_unknown') return t('the size of {src} could not be read{why}: without it a move cannot know the copy whole — nothing was moved', { src: p.src || '', why: p.why ? ` (${p.why})` : '' });
  if (d && d.code === 'dest_is_folder') return t('a folder stands at {dest}: a file is not copied over it', { dest: p.dest || '' });
  if (d && d.code === 'path_not_rooted') return p.what === 'source' ? t('the source «{path}» is neither absolute nor at the home (~): nothing was sent to any machine', { path: p.path || '' }) : t('the destination «{path}» is neither absolute nor at the home (~): nothing was sent to any machine', { path: p.path || '' });
  if (d && d.code === 'read_failed_after_landed') return p.move ? t('{why} — the file now stands whole at {dest} (its size matched); the move kept its source', { why: p.why || '', dest: p.dest || '' }) : t('{why} — the file now stands whole at {dest} (its size matched)', { why: p.why || '', dest: p.dest || '' });
  // B-3972 unit 2 (主开发 r14388 (2)): a save whose path the one builder refuses (src/remote-fs.js save_path_refused) — before any byte
  if (d && d.code === 'save_path_refused') return p.why === 'nul' ? t('not saved: the path holds a NUL character, which cannot be sent to that machine — nothing was sent, the file there is as it was') : t('not saved: the path is too long to send to that machine — nothing was sent, the file there is as it was');
  if (d && d.code === 'file_not_there') return t('there is no such file yet');   // r1733 (6): the looks hold every worker: one press, one worker
  if (d && d.code === 'storage_path_hung') return t('this folder or file did not answer in time — try again in {s} s', { s: (d.params && d.params.s) || 30 });   // B-23e5
  // B-5ce7's cure: a PARKED storage's folder — its name and its doors, in the reader's language (src/routes/files.js storage_parked);
  // B-edbe (主开发 r7240's named exception, this one row): it is tried again by itself — its next try in the reader's clock
  if (d && d.code === 'storage_parked') return ((p, t) => { const at = Number(p && p.at) > 0 ? when(Number(p.at)) : '', name = (p && p.name) || ''; return p && p.stopped ? t('“{name}” is disconnected: its provider refused the sign-in — sign in again on its row.', { name }) : (p && p.trying) || !(Number(p && p.at) > 0) ? t('“{name}” is reconnecting by itself (its listing kept hanging) — trying now; press Connect on its row to try again.', { name }) : t('“{name}” is reconnecting by itself (its listing kept hanging) — the next try is at {at}; press Connect on its row to try now.', { name, at }); })(p, t);
  // B-fcc7: a pull mount's folder while it is not mounted (src/routes/files.js pullShadowBody) — the row's state, never an empty folder
  // the B-f276 remainder (round wojcq4hn4): the machines list is HELD — said as the hold, never «offline»
  if (d && d.code === 'hosts-unread') return t('“{machine}”’s folder: {why}', { machine: p.machine || '?', why: hostsHeldWords() });
  // lane lg-remote-hardening (B-7f0b D8): a reply over its op's cap (src/agentd/answer-caps.js) — its size and the cap, never a bare error
  if (d && d.code === 'answer-too-large') return t("the machine's answer is {size} — over the {cap} this view may take, so it is not shown", { size: p.size || '?', cap: p.cap || '?' });
  // …and the hub's own refusal of a request over the device link's line (a write whose data is over it): nothing was sent
  if (d && d.code === 'control-line-too-large') return t('this is {size} — over the {cap} one transfer to the machine may carry, so it was not sent', { size: p.size || '?', cap: p.cap || '?' });
  if (d && d.code === 'machine_offline') return t('“{machine}” is offline — this folder shows its files only while the machine is connected', { machine: p.machine || '?' });
  // B-02f6: a write under a pull folder HELD by its pair (another row holds its place) — the row's hold, in the reader's language
  if (d && d.code === 'machine_folder_held') return t('“{machine}”’s folder {mountpoint} is not mounted — {why}', { machine: p.machine || '?', mountpoint: p.mountpoint || '', why: mountWords(p.heldCode, p.heldParams || {}, { t, lang: resolveLang() }) || t('another pull row holds this folder — remove one of the two rows') });
  if (d && d.code === 'machine_folder_unchecked') return t('“{machine}”’s folder {mountpoint}: where its link leads could not be checked in time, so nothing is written here — VibeSpace checks it again by itself, or remove the row and add it again to have it checked now', { machine: p.machine || '?', mountpoint: p.mountpoint || '' });   // B-02f6 remainder's follow (r1274)
  if (d && d.code === 'machine_folder_down') return t('“{machine}”’s folder is not mounted right now — this folder is where it appears; it is tried again by itself, or press Remount now on its row', { machine: p.machine || '?' });
  if (d && d.code === 'windows_no_shell') return t('this needs a POSIX shell ({shell}), and this Windows machine has none — not available on Windows machines without one yet', { shell: p.shell || 'sh' });
  return String((d && d.error) || '');
}

/** 主开发 r7975: A CANCEL's END, FROM THE HUB's OWN FACTS — a transfer that landed whole after a person's press. «ended»: the hub's cancel
 *  door found the op already ENDED when the press reached it (its answer `ended`): the copy had finished. «uncarried»: the press reached the
 *  hub while the op RAN and its road could not stop it (the status's `cancelUncarried`: one file written in one piece, a road that holds no
 *  mark) — never «had already finished» there. «unknown»: the door never answered — the plain fact. null: no press, or no whole landing. PURE */
export function cancelEndOf({ ok, pressed, uncarried = false, road = null, reply = null } = {}) {
  if (!ok || !pressed) return null;
  if (uncarried && road === 'device') return 'uncarried-device';   // row B-420a (c): a device's own copy, said by name
  if (uncarried && road === 'device-move') return 'uncarried-device-move';   // and its own move
  if (uncarried && road === 'landed') return 'uncarried-landed';   // 主开发 r9578: the press came after the name was taken
  if (uncarried && road === 'renamed') return 'uncarried-renamed';   // 主开发 r9783 (2): a move on one disk is one rename — nothing was written
  if (uncarried && road === 'folder') return 'uncarried-folder';   // 主开发 r9689 (c): a folder that landed after a press — never «in one piece»
  if (uncarried && road === 'pieces') return 'uncarried-pieces';   // 主开发 r9453 (b): a file written in pieces landed after its last look — never «in one piece»
  if (uncarried && road === 'kind-unknown') return 'unknown';   // 主开发 r12178 F1: the look behind the press did not answer — neither «in one piece» nor «a folder»: the plain landed words
  if (uncarried) return 'uncarried';
  return reply && reply.ended ? 'ended' : 'unknown';
}
/** 主开发 r7989 (i): the page waits for the cancel door's answer AT MOST `ms` — no answer in that time reads as none (the third end, «landed whole
 *  — the Cancel did not stop it»): a request that never settles never holds the paste's end, its toast or the items after it → the answer | null */
export const CANCEL_REPLY_MS = 3000;
export function replyWithin(p, ms = CANCEL_REPLY_MS) { let tm = null; return Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => { tm = setTimeout(() => r(null), ms); })]).finally(() => clearTimeout(tm)); }
/** the words of a Cancel's end beside the paste's toast, in the reader's language (one per end; never silence) */
export function cancelEndWords(how, name) {
  if (how === 'ended') return t('{name} had already finished when Cancel was pressed', { name });
  if (how === 'uncarried') return t('the Cancel came while {name} was being written in one piece and could not stop it — it has landed', { name });
  if (how === 'uncarried-device') return t("{name} was copied by that machine's own agent, which a Cancel cannot stop from here — it ran to its end", { name });
  if (how === 'uncarried-landed') return t("the Cancel came after {name} had taken its name — it has landed whole", { name });
  if (how === 'uncarried-renamed') return t('{name} was moved by one rename on its own disk — nothing was copied, and a rename is never stopped halfway: it stands at its new place', { name });
  if (how === 'uncarried-folder') return t('the Cancel came after every file of {name} had been carried — it has landed whole', { name });
  if (how === 'uncarried-pieces') return t("the Cancel came after {name}'s last piece had been read — it has landed whole", { name });
  if (how === 'uncarried-device-move') return t("{name} was moved by that machine's own agent, which a Cancel cannot stop from here — it ran to its end", { name });
  if (how === 'unknown') return t('{name} landed whole — the Cancel did not stop it', { name });
  return '';
}
/** 主开发 r7975 (2): a press on a transfer's row, by the row's state — DONE: «there was nothing to cancel»; ENDED failed or cancelled (it
 *  stands 3 s): the press CLOSES the row, nothing asked of the hub; running: the hub's cancel door is asked. PURE */
export function rowPress(status) { return status === 'done' ? 'nothing-to-cancel' : status === 'error' || status === 'cancelled' ? 'close' : 'ask'; }
/** 主开发 r7823 (3): the clipboard after a paste — a Cut cancelled midway keeps the item it stopped in and every item not tried; a Cut that
 *  ended keeps nothing; anything else stands as it was (the very same object). PURE */
export function clipAfterPaste(clip, { done = 0, cancelled = 0, stoppedAt = -1 } = {}) {
  if (!clip || clip.op !== 'cut') return clip;
  if (cancelled && stoppedAt >= 0) return { ...clip, paths: clip.paths.slice(stoppedAt) };
  return done ? null : clip;
}
/** r7516 / r7815: a transfer row's END as drawn — its class and its word; a Cancel is no failure (dim, «Cancelled»), only a failure is red.
 *  The one look of the row's end paint and of the listing's redraw from the kept state (src/lib/file-explorer-uploads.js). PURE */
export function rowEndLook(status, pct = 0) {
  if (status === 'done') return { cls: 'file-upload-done', word: '100%' };
  if (status === 'error') return { cls: 'file-upload-error', word: t('Failed') };
  if (status === 'cancelled') return { cls: 'file-upload-cancelled', word: t('Cancelled') };
  return { cls: null, word: pct + '%' };
}

export function installExplorerOps(FileExplorer) {
  Object.assign(FileExplorer.prototype, {
    async createFile(at = null) {
    const here = this._acts(at); if (!here) return; // verify-r6 E1: the folder shown when the dialog opened
    // A NAME THAT IS TAKEN is said under the box, and the box stays with what was typed: nothing is made or changed (the door of a new file, never the save)
    const make = async (v) => {
      if (!v.trim()) return '';
      const r = await fetch('/api/file/new', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(here.hb({ path: here.path(v.trim()) })) }).catch(() => null);
      this.refresh();
      if (r?.ok) return '';
      // Show WHY (the server appends e.g. a read-only-mount hint) — the bare
      // "failed" toast hid the actual cause (real report).
      const d = await r?.json().catch(() => null); if (d?.code === 'file_stands') return fsErrorText(d);
      showToast(t('Create file failed') + (d?.error ? `: ${fsErrorText(d)}` : ''), { type: 'error', action: fsErrorAction(d, here.host) });
      return '';
    };
    await showInputDialog({ title: t('New File'), label: t('File name'), confirmText: t('Create'), act: make });
  },

    async createDir(at = null) {
    const here = this._acts(at); if (!here) return; // verify-r6 E1
    const n = await showInputDialog({ title: t('New Folder'), label: t('Folder name'), confirmText: t('Create') });
    if (!n || !n.trim()) return;
    const r = await fetch('/api/mkdir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(here.hb({ path: here.path(n.trim()) })) }).catch(() => null);
    if (!r?.ok) {
      const d = await r?.json().catch(() => null);
      showToast(t('Create folder failed') + (d?.error ? `: ${fsErrorText(d)}` : ''), { type: 'error', action: fsErrorAction(d, here.host) });
    }
    this.refresh();
  },

    _showContextMenu(x, y, dataset) {
    // Right-clicking an item outside the selection selects just it
    if (!this._selection.has(dataset.name)) {
      this._selection = new Set([dataset.name]);
      this._selAnchor = dataset.name;
      this._applySelectionClasses();
    }
    const sel = [...this._selection];
    const multi = sel.length > 1;
    const at = this._here(), fullPath = at.path(dataset.name), fullHost = at.host;   // B-06de: the machine taken WITH the path (a sync between menu and click never pairs another host); every row below acts there, or not at all (_acts)
    const isDir = dataset.isDir === 'true';
    const isArchive = /\.(zip|tar|tgz|tbz2|txz|gz|bz2|xz)$/i.test(dataset.name);
    const items = [];
    let officeAsk = null; // §7.9: the open-with verdict still on its way when the menu opens

    // Touch (design-mobile-gaps #6): a long-press is the only way into a
    // multi-selection without modifier keys — the first row enters the mode.
    if (this.app.isTouch && !this._selectMode) items.push({ label: t('Select\u2026'), action: () => this._enterSelectMode(dataset.name) });
    if (multi) {
      items.push({ label: t('Compress {n} items\u2026', { n: sel.length }), action: () => this._compressSelection(sel, at) });
      items.push({ label: t('Copy ({n})', { n: sel.length }), action: () => this._clipboardSet('copy', at) });
      items.push({ label: t('Cut ({n})', { n: sel.length }), action: () => this._clipboardSet('cut', at) });
      const pasteMulti = this.pasteOffer();   // 主开发 r6999: a row's own menu offers Paste too — into the WINDOW's folder, said by its name, frozen at the open
      if (pasteMulti) items.push({ label: pasteMulti.label, action: () => this._paste(pasteMulti.here, pasteMulti.clip) });
      items.push({ sep: true });
      items.push({ label: t('Delete {n} items', { n: sel.length }), action: () => this._deleteSelection(at) });
      return this._buildMenu(x, y, items);
    }

    if (isDir) {
      items.push({ label: t('Open'), action: () => { if (this._acts(at)) this.navigate(fullPath, { attended: true }); } });   // B-23e5: the context menu's Open, pressed
      items.push({ label: t('Open in new window'), action: () => this.app.openFileExplorer(fullPath, { host: fullHost || undefined, attended: true }) });   // B-23e5: pressed
    } else {
      items.push({ label: t('Open'), action: () => this.app.openFile(fullPath, dataset.name, { host: fullHost || undefined, attended: true }) });
      items.push({ label: t('Edit'), action: () => this.app.openEditor(fullPath, dataset.name, { host: fullHost || undefined, attended: true }) });
      items.push({ label: t('Open as Hex'), action: () => this.app.openFile(fullPath, dataset.name, { hex: true, host: fullHost || undefined, attended: true }) });
      // §7.9 "Open with LibreOffice" — the file's REAL path on ITS machine (`fullPath` + `fullHost`, never the window's
      // host-labelled title): the app runs where the file is. LibreOffice absent there ⇒ ONE plain sentence + "Install
      // LibreOffice on <machine>…" (app.officeMenuItems — never a greyed row); an answer that arrives after the menu
      // opened patches these rows in place (_patchMenuRows)
      if (isOfficeFile(dataset.name) && this.app.officeMenuItems && this.app.officeVerdictFor) {
        const host = fullHost || null;
        const q = this.app.officeVerdictFor(host, fullPath);
        items.push(...this.app.officeMenuItems(q.cached, { host, file: fullPath }));
        if (!q.cached) officeAsk = { promise: q.promise, host, file: fullPath };
      }
      // Layer 0 apps (owner D4): a .deb the user has — its plan on the machine that holds it (THE install dialog; the
      // file is copied into that machine's package cache with its sha256, so it comes back after a rebuild)
      if (/\.deb$/i.test(dataset.name) && this.app.openDebInstall) items.push({ label: t('Install this package…'), action: () => this.app.openDebInstall({ host: fullHost || null, path: fullPath }) });
    }
    if (isArchive && !isDir) {
      items.push({ sep: true });
      items.push({ label: t('Extract Here'), action: () => this._extractArchive(dataset.name, true, at) });
      items.push({ label: t('Extract to Folder\u2026'), action: () => this._extractArchive(dataset.name, false, at) });
    }
    // Published pages (2.364.0 "\u63a5\u7ba1artifact"): self-contained HTML (design
    // canvases, mockups, reports) hosted at a stable /p/<id> share URL \u2014
    // local files only (the page store copies from this machine's disk)
    if (!isDir && !fullHost && /\.html?$/i.test(dataset.name)) {
      items.push({ label: t('Publish page\u2026'), action: () => this._publishPageDialog(fullPath, dataset.name) });
    }
    items.push({ sep: true });
    items.push({ label: t('Copy'), action: () => this._clipboardSet('copy', at) });
    items.push({ label: t('Cut'), action: () => this._clipboardSet('cut', at) });
    const pasteOne = this.pasteOffer();   // 主开发 r6999 / r7003: Paste on a row's menu (a phone whose list fills the window has no empty place)
    if (pasteOne) items.push({ label: pasteOne.label, action: () => this._paste(pasteOne.here, pasteOne.clip) });   // what the entry names, where it names: frozen at the open (verify-r6 E1)
    items.push({ label: t('Duplicate'), action: () => this._duplicate(dataset.name, at) });
    items.push({ label: t('Compress to Archive\u2026'), action: () => this._compressSelection([dataset.name], at) });
    if (isDir) items.push({ label: t('Download as Zip'), action: () => { window.open(`/api/download-zip?path=${encodeURIComponent(fullPath)}${at.hp}`); } });
    else items.push({ label: t('Download'), action: () => startFileDownload({ path: fullPath, host: fullHost }) }); // the ONE file download (file-download.js): an <a download>, a refusal toasts
    items.push({ label: t('Copy Path'), action: () => copyText(fullPath) });

    if (isDir) {
      items.push({ sep: true });
      const isBookmarked = this._bookmarks.some(b => b.path === fullPath && (b.host || '') === fullHost);
      items.push({ label: isBookmarked ? t('\u2605 Bookmarked') : t('\u2606 Add to bookmarks'), action: () => {
        if (!isBookmarked) {
          const label = dataset.name || fullPath.split('/').pop();
          this._bookmarks.push({ label, path: fullPath, ...(fullHost ? { host: fullHost } : {}) });
          this._saveBookmarks(); this._renderBookmarks();
        }
      }});
      items.push({ label: t('Open Terminal Here'), action: () => this.app.openShellTerminal(fullPath, { hostId: fullHost || undefined }) });
      if (!fullHost) items.push({ label: t('Share this folder…'), submenu: () => this._shareFolderSubmenu(fullPath) });
      items.push({ label: t('Sessions'), submenu: () => {
        const sub = [];
        sub.push({ label: t('+ New session'), action: () => this.app.showNewSessionDialog({ cwd: fullPath, hostId: fullHost || undefined }) });
        // Same path on a DIFFERENT machine is a different folder — match host too
        const sessionsHere = (this.app.sidebar?._allSessions || []).filter(s => s.cwd === fullPath && (s.host || null) === (fullHost || null));
        for (const s of sessionsHere) {
          const customName = this.app.sidebar?.getCustomName(s);
          const dispName = nameOfConv(this.app.sidebar, s) || s.sessionId.substring(0, 12) + '...';
          const badge = s.status === 'live' ? '\u25CF ' : s.status === 'tmux' ? '\u25C6 ' : '';
          const agentOpts = {
            backend: s.backend || 'claude',
            backendSessionId: s.backendSessionId || s.sessionId,
            agentKind: s.agentKind || 'primary',
            agentRole: s.agentRole || '',
            agentNickname: s.agentNickname || '',
            sourceKind: s.sourceKind || '',
            parentThreadId: s.parentThreadId || null,
            hostId: s.host || undefined, keeperSid: s.keeperSid || undefined, // remote sessions resume ON their host
          };
          sub.push({ label: `${badge}${dispName}`, action: () => {
            if (s.status === 'stopped') this.app.resumeSession(s.sessionId, s.cwd, customName || s.name, agentOpts);
            else if (s.status === 'live' && s.webuiId) this.app.attachSession(s.webuiId, s.webuiName || dispName, s.cwd, { mode: s.webuiMode, ...agentOpts });
            else if (s.status === 'live' || s.status === 'external') enterRow(this.app, s, nameOfConv(this.app.sidebar, s, { own: true }));   // row B-8c35: into the window that runs it; where nobody knows one it says so, and starts nothing
            else if (s.status === 'tmux') this.app.attachTmuxSession(s.tmuxTarget, dispName, s.cwd);
          }});
        }
        return sub;
      }});
      const tasks = this.app.sidebar?._tasks || [];
      if (tasks.length > 0) {
        items.push({ label: t('Add to task'), submenu: () => {
          return tasks.map(t => ({ label: t.title, action: () => this.app.sidebar?._taskAddFolder(t.id, fullHost ? `${fullHost}::${fullPath}` : fullPath) }));   // B-06de: a folder of ANOTHER machine's Files is that machine's row (`host::/path`)
        }});
      }
    }
    items.push({ sep: true });
    items.push({ label: t('Rename'), action: () => this._rename(dataset.name, at) });
    items.push({ label: t('Properties'), action: () => this._showProperties(dataset.name, at) });
    items.push({ label: t('Delete'), action: () => this._delete(dataset.name, isDir, at) });
    const menu = this._buildMenu(x, y, items);
    if (officeAsk) officeAsk.promise.then((v) => { if (v && menu && menu.isConnected) this._patchMenuRows(menu, 'office', this.app.officeMenuItems(v, { host: officeAsk.host, file: officeAsk.file })); });
  },

  /** §7.9: replace the rows whose `key` starts with `prefix` in an OPEN menu (the open-with verdict arrived after it
   *  opened) — built by the same `_menuItemEl` as every row, in place, the rest of the menu untouched. */
  _patchMenuRows(menu, prefix, items) {
    const old = [...menu.querySelectorAll('[data-key]')].filter((el) => el.dataset.key.startsWith(prefix));
    if (!old.length) return false;
    for (const item of items) menu.insertBefore(this._menuItemEl(menu, item), old[0]);
    for (const el of old) el.remove();
    return true;
  },

    _showBackgroundMenu(x, y) {
    const clip = this.app._fileClipboard, at = this._here();
    const items = [];
    const offer = this.pasteOffer();   // r7421 (4): the empty place reads the same offer — the count that WILL move, frozen at the draw, none for a Cut all home
    if (offer) items.push({ label: offer.n === 1 ? t('Paste 1 item') : t('Paste {n} items', { n: offer.n }), action: () => this._paste(offer.here, offer.clip) });   // one item takes the singular (the entry's words otherwise as they were, r7003)
    items.push({ label: t('New File'), action: () => this.createFile(at) });
    items.push({ label: t('Open Terminal Here'), action: () => this.app.openShellTerminal(at.dir, { hostId: at.host || undefined }) });
    items.push({ label: t('New Folder'), action: () => this.createDir(at) });
    items.push({ sep: true });
    if (this.app.isTouch && !this._selectMode) items.push({ label: t('Select\u2026'), action: () => this._enterSelectMode(null) });
    items.push({ label: t('Select All'), action: () => { this._selection = new Set(this._renderOrder); this._applySelectionClasses(); if (this._selectMode) this._renderSelectBar(); } });
    items.push({ label: t('Refresh'), action: () => this.refresh({ attended: true }) });   // B-23e5 r336: the context menu's Refresh is the same press as the toolbar's
    items.push({ label: t('Copy Path'), action: () => copyText(at.dir) });
    if (!at.host) items.push({ label: t('Share this folder…'), submenu: () => this._shareFolderSubmenu(at.dir) });
    items.push({ label: t('Properties'), action: () => this._showProperties(null, at) });
    this._buildMenu(x, y, items);
  },

  // Submenu for a folder's "Share this folder…": create a share LINK, or mount
  // this folder onto a remote machine (a flattened "Mount to <host>" per cached
  // machine + a picker that fetches fresh).
  _shareFolderSubmenu(fullPath) {
    const sub = [{ label: t('Create share link'), action: () => this.app.sidebar?._showBridgeShareDialog?.(fullPath) }];
    const hosts = this.app.sidebar?._hostsData?.hosts || [];
    for (const h of hosts) sub.push({ label: t('Mount to {name}', { name: h.name }), action: () => this.app.sidebar?._showHostMountDialog?.(h, fullPath) });
    sub.push({ label: hosts.length ? t('Mount to another machine…') : t('Mount to a remote machine…'), action: () => this.app.sidebar?._showHostMountPicker?.(fullPath) });
    return sub;
  },

  /** One menu row (the menu builder's and _patchMenuRows'): a plain item, a submenu head, or (§7.9) a NOTE — a plain
   *  sentence, not a control (no click, no hover state: it says a state, the row after it is the action). */
  _menuItemEl(menu, item) {
      const el = document.createElement('div'); el.className = item.note ? 'context-menu-note' : 'context-menu-item'; el.textContent = item.label;
      if (item.key) el.dataset.key = item.key;
      if (item.note) {
        el.setAttribute('role', 'note');
        el.onmouseenter = () => menu.querySelectorAll('.context-submenu').forEach(sx => sx.remove());
      } else if (item.submenu) {
        el.classList.add('has-submenu');
        el.onmouseenter = () => {
          menu.querySelectorAll('.context-submenu').forEach(sx => sx.remove());
          const subItems = item.submenu();
          const sub = document.createElement('div'); sub.className = 'context-menu context-submenu';
          sub.style.left = menu.offsetWidth + 'px'; sub.style.top = (el.offsetTop - menu.scrollTop) + 'px';
          for (const si of subItems) {
            const se = document.createElement('div'); se.className = 'context-menu-item'; se.textContent = si.label;
            se.onclick = () => { menu.remove(); si.action(); };
            sub.appendChild(se);
          }
          menu.appendChild(sub);
          // clamp the submenu into the viewport (same protocol as the menu
          // itself — bottom/right-edge submenus ran off-screen)
          requestAnimationFrame(() => {
            const r = sub.getBoundingClientRect();
            if (r.right > window.innerWidth) sub.style.left = (-sub.offsetWidth) + 'px';
            const overflowY = r.bottom - window.innerHeight;
            if (overflowY > 0) sub.style.top = Math.max(0, (el.offsetTop - menu.scrollTop) - overflowY - 4) + 'px';
          });
        };
      } else {
        // hovering a plain item must dismiss a sibling's open submenu —
        // without this the submenu stuck around until another submenu opened
        el.onmouseenter = () => menu.querySelectorAll('.context-submenu').forEach(sx => sx.remove());
        el.onclick = () => { menu.remove(); item.action(); };
      }
      return el;
  },

    _buildMenu(x, y, items) {
    document.querySelectorAll('.context-menu').forEach(m => m.remove());
    const menu = document.createElement('div'); menu.className = 'context-menu';
    menu.dataset.popover = '1'; // global Escape protocol
    menu.style.visibility = 'hidden'; // clamped below before first paint
    menu.style.left = x + 'px'; menu.style.top = y + 'px';
    for (const item of items) {
      if (item.sep) { const d = document.createElement('div'); d.className = 'context-menu-sep'; menu.appendChild(d); continue; }
      menu.appendChild(this._menuItemEl(menu, item));
    }
    document.body.appendChild(menu);
    // THE ONE placement (utils.js placeMenu — lane ui-controls-and-bugs, the width sweep's rule 4): bounded by the screen,
    // placed AGAIN when §7.9 patches the office rows in after it opened (it grew past a 1024×700 screen's edge: «删除» below
    // it, no scroll), its closing rows (Rename / Properties / Delete) in view when it scrolls
    placeMenu(menu, x, y, { follow: true });   // its office rows arrive after it opened: placed again then
    attachPopoverClose(menu);
    return menu; // §7.9: the caller may patch rows in place (_patchMenuRows)
  },

    /** THE PASTE DOOR (主开发 r6999 / r7003): the entry a row's menu and the window's menu offer — «Paste N items into «folder»», the
     *  folder the window SHOWS by its name (cut in the middle when long) — as an OFFER { label, here, clip }: the folder, the machine and the clipboard FROZEN when the menu is drawn (verify-r6 E1: a layout sync
     *  that moves this window while the menu is open never lands the paste anywhere but where the entry said). null with nothing to
     *  paste, with no folder shown yet (a first listing that failed: never «/»), or for a Cut whose every item already stands in
     *  this very folder (its paste would move nothing) */
    pasteOffer() {
    const clip = this.app && this.app._fileClipboard;
    if (!clip || !Array.isArray(clip.paths) || !clip.paths.length) return null;
    if (!this.currentPath || this._listHost === null) return null;   // (…nor for a machine whose folder was not read yet)
    if (clip.op === 'cut' && CUT_DONE.has(clip)) return null;   // r7421 (4): already moved by another door
    // r7421 (2): the folder's names kept WITH the offer — a «(copy)» name is chosen from the folder the entry named, never the listing on show at the press
    const atDraw = this.items || []; let names = null;   // the listing ON SHOW at the draw (a navigation replaces this.items, never edits it): named only when a «(copy)» name is chosen
    const here = Object.freeze({ ...this._here(), get names() { return names || (names = Object.freeze(atDraw.map((i) => i && i.name).filter(Boolean))); } });
    // r7421 (4): the count is what WILL move — a Cut's items already in this very folder stay where they are
    const moves = clip.op === 'cut' && (clip.host || '') === here.host ? clip.paths.filter((src) => here.path(String(src).split('/').pop()) !== src).length : clip.paths.length;
    if (!moves) return null;
    const folder = String(this.currentPath).split('/').filter(Boolean).pop() || '/';
    const machine = here.host ? ((this._hostNames && this._hostNames[here.host]) || here.host) : null;   // r7421 (3): another machine's folder says which
    return { label: pasteIntoWords(moves, folder, machine), n: moves, here, clip };
  },

    _clipboardSet(op, at = null) {
    if (!this._selection.size) return;
    const here = this._acts(at); if (!here) return;
    const paths = [...this._selection].map((n) => here.path(n));
    const dirs = paths.filter((p) => (this.items || []).some((i) => i && i.isDirectory && here.path(i.name) === p));   // r6992 (c): the folder sentence only for a folder
    this.app._fileClipboard = { op, paths, dirs, host: here.host };
    clipboardMoved();
    showToast(op === 'cut' ? (paths.length === 1 ? t('Cut 1 item') : t('Cut {n} items', { n: paths.length })) : (paths.length === 1 ? t('Copied 1 item') : t('Copied {n} items', { n: paths.length })));
    this._applySelectionClasses();
  },

    _uniqueName(base, here = null) {
    const dot = base.startsWith('.') ? -1 : base.lastIndexOf('.');
    const stem = dot > 0 ? base.slice(0, dot) : base;
    const ext = dot > 0 ? base.slice(dot) : '';
    let cand = `${stem} (copy)${ext}`, n = 2;
    const names = new Set(here && Array.isArray(here.names) ? here.names : (this.items || []).map(i => i.name));   // r7421 (2): an offer's own folder's names
    while (names.has(cand)) cand = `${stem} (copy ${n++})${ext}`;
    return (here ? here.dir : this.currentPath) + '/' + cand;
  },

    async _paste(at = null, clipAt = null) {
    const clip = clipAt && Array.isArray(clipAt.paths) ? clipAt : this.app._fileClipboard;   // an entry's offer: what it named (the clipboard when its menu was drawn)
    if (!clip || !clip.paths.length) return;
    if (clip.op === 'cut' && CUT_DONE.has(clip)) { showToast(t('Nothing was pasted: these items were already moved')); return; }   // r7421 (4): pressed after another door moved them — said, never «failed»
    const api = clip.op === 'cut' ? '/api/file/move' : '/api/file/copy';
    // Cross-host aware: clipboard remembers its SOURCE host; posting with
    // srcHost/destHost routes same-host ops to cp/mv and cross-host (or
    // host↔local) ops through the server relay.
    const here = at && typeof at.path === 'function' ? at : this._here(); // verify-r6 E1: the folder and machine the paste lands in, frozen before any await (an Overwrite? confirm) — or when the menu that offered it was drawn
    if (here.dir && !this._acts(here, { folder: false })) return;
    if (!here.dir) { showToast(t('Nothing was pasted: this window shows no folder yet'), { type: 'error' }); return; }   // a first listing that failed: never the machine's root (every door: a row's, the window's, the empty place's, Ctrl/⌘+V)
    const srcHost = clip.host || '', destHost = here.host;
    const sameHost = srcHost === destHost;
    let overwriteAll = null, done = 0, failed = 0, cancelled = 0, stoppedAt = -1;
    const cancelSaid = [];   // r7516: a Cancel is said as a Cancel with its count, never as a failure
    const lateSaid = [];   // 主开发 r7889 (ii): a Cancel the copy outran — it had already finished: said, never nothing
    const said = [], noted = [], declined = [];   // declined: names the person's own Cancel left out (r6992 (b): never a failure) · noted: what a folder merge SAID (B-e0df); said: a failure's own words (B-6821)
    // progress:1 → the server answers with an opId immediately and the copy
    // runs as a polled op (2.215.0 — a big/cross-machine paste used to hold
    // the request with ZERO feedback). The progress row only renders if the
    // op outlives 400ms, so small pastes look exactly like before.
    const post = (src, dest, overwrite) => {
      const body = sameHost ? here.hb({ src, dest, overwrite, progress: 1 }) : { src, dest, overwrite, srcHost, destHost, progress: 1 };
      return fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    };
    for (const src of clip.paths) {
      const base = src.split('/').pop();
      let dest = here.path(base);
      if (dest === src && sameHost) {             // same path only counts on the same host
        if (clip.op === 'cut') continue;          // move onto itself: no-op
        dest = this._uniqueName(base, here);      // copy into same dir: duplicate
      }
      const label = clip.op === 'cut' ? t('Moving {name}…', { name: base }) : t('Copying {name}…', { name: base });
      const attempt = async (overwrite) => {
        const r = await post(src, dest, overwrite);
        const d = await r?.json().catch(() => ({}));
        if (r && r.status === 409) return { ok: false, error: 'exists' };
        if (!r?.ok) return { ok: false, error: (d?.error && fsErrorText(d)) || t('unknown error') };
        if (d?.opId) return await this._trackTransferOp(d.opId, label, dest, { verb: clip.op === 'cut' ? 'move' : 'copy', where: dest.slice(0, dest.lastIndexOf('/')) || '/' });
        return { ok: true };
      };
      let out = await attempt(false);
      if (!out.ok && out.error === 'exists') {
        if (overwriteAll === null) {
          // B-e0df round 3 (r6076 (2)): ONE word on every road that asks — a folder is MERGED (same-name files replaced, every other file
          // stays): this machine's copy and move, one ssh machine's copy and move, every paste across machines; a machine served by its
          // device agent never asks (its copy keeps the release's, its move refuses at once, r6339 (3))
          // r6992 (c): ONE wording of «already here» on every road (the upload's); the merge sentence only for a FOLDER
          const folder = (clip.dirs || []).includes(src);
          overwriteAll = await showConfirmDialog({ title: t('Overwrite?'), message: standsWords([dest.split('/').pop()]) + (folder ? (/^(zh|ja)/.test(resolveLang()) ? '' : ' ') + t('A folder is merged: files with the same name are replaced; every other file in it stays.') : ''), confirmText: t('Overwrite'), danger: true });
        }
        if (!overwriteAll) { declined.push(dest.split('/').pop()); continue; }   // r7421 (2): the Cancel names the file the question named   // the person's own Cancel: left out and said so, never a failure
        out = await attempt(true);
      }
      if (out.notes) noted.push(...out.notes);   // B-e0df (S-5): what a merge said, on a failure too
      if (out.ok) { done++; if (out.cancelEnd) lateSaid.push({ name: base, how: out.cancelEnd }); } else if (out.cancelled) { cancelled++; stoppedAt = clip.paths.indexOf(src); if (out.error && (out.counted || /^landed \d+ of \d+ in /.test(out.error))) cancelSaid.push(out.error); break; } else { failed++; if (out.error && out.error !== 'exists') said.push(out.error); }   // r7516: a Cancel ends the paste, counted apart, never as failed —   // B-6821: a failure's words reach the toast — r6399 M2: a Cancel that stopped a merge says how many files already stand, and where
    }
    if (clip.op === 'cut' && done && !failed && !declined.length && !cancelled) CUT_DONE.add(clip);   // r7421 (4): only a Cut whose every item moved (a Cancel, r7516, ends the paste before the rest)
    // 主开发 r7823 (3): a Cut cancelled midway keeps on the clipboard the item it stopped in (its rest stands at the source) and every
    // item not tried; a Cut that ended keeps nothing — only THIS Cut's clipboard, either way (r7421: a Copy made while it ran stays), the change said to the paste door (r6999)
    const nextClip = clipAfterPaste(clip, { done, cancelled, stoppedAt });
    if (nextClip !== clip && this.app._fileClipboard === clip) { this.app._fileClipboard = nextClip; if (nextClip) this._applySelectionClasses?.(); clipboardMoved(); }   // only THIS Cut's clipboard: a Copy made while it ran stays
    const worded = noted.filter((x) => fsNoteText(x)), noteWords = (worded.length ? ' — ' + fsNoteText(worded[0]) + (worded.length > 1 ? ` (+${worded.length - 1})` : '') : '')   // B-e0df (S-5): the first note, and how many more — 主开发 r13480 (4): a note with no words (a code this page does not word) is never drawn, never a dangling dash
      + (lateSaid.length ? ' — ' + cancelEndWords(lateSaid[0].how, lateSaid[0].name) : '');   // r7889 (ii) · r7975: which of the two happened, by the hub's own facts
    const declinedWords = declined.length ? notPastedWords(declined) : '';   // r6992 (b): what the person's Cancel left out, in the upload's own words
    const cancelWords = !cancelled ? '' : cancelSaid.length ? t('Cancelled: {words}', { words: cancelSaid[0] }) : t('Cancelled');   // r6399 M2: a plain Cancel says only that
    if (failed) showToast(t('Pasted {done}, failed {failed}', { done, failed }) + (said.length ? ' — ' + said[0] : '') + (cancelWords ? ' · ' + cancelWords : '') + (declinedWords ? ' — ' + declinedWords : '') + noteWords, { type: 'error' });
    const pastedWords = done === 1 ? t('Pasted 1 item') : t('Pasted {n} items', { n: done });   // r7042: one item takes the singular
    if (!failed && cancelled) showToast((done ? pastedWords + ' · ' : '') + cancelWords + (declinedWords ? ' — ' + declinedWords : '') + noteWords);   // r7516: a Cancel is said as a Cancel, never a failure — with what the person's own question-Cancel left out
    else if (!failed && declined.length) showToast((done ? pastedWords + ' — ' : '') + declinedWords + noteWords);
    else if (!failed) showToast(pastedWords + noteWords);
    this.refresh();
  },

  // Poll a copy/move transfer op and surface it as a persistent inline
  // progress row (same machinery as uploads/extraction). The row appears
  // only after 400ms — quick ops never flash chrome. Resolves
  // {ok, error, cancelled} so _paste keeps its sequential confirm flow.
  _trackTransferOp(opId, label, dest, { verb = 'copy', where = null } = {}) {
    return new Promise((resolve) => {
      // r7340 F3 / r7516 (3): the row stands WHERE THE PASTE WAS MADE (the folder the person pasted into), ONE row a transfer, its count
      // moving (bytes landed of the total), its head «Copying» / «Moving» in the Upload popover (src/lib/file-explorer-uploads.js)
      const upload = {
        // 主开发 r7889 (ii): a Cancel pressed on a row whose copy had ENDED whole is answered plainly — never nothing, never a failure
        xhr: { abort: () => {
          upload.cancelPressed = true;
          const how = rowPress(upload.status);
          if (how === 'nothing-to-cancel') { showToast(t('{name} had already finished — there was nothing to cancel', { name: dest.slice(dest.lastIndexOf('/') + 1) || label })); return; }
          if (how === 'close') { this._activeUploads.delete(key); this._updateUploadRing(); this._renderItems(); return; }   // 主开发 r7975 (2): a row that ENDED failed or cancelled — the press closes it
          upload.cancelReply = fetch('/api/file/transfer-status?id=' + encodeURIComponent(opId), { method: 'DELETE' }).then((r) => r.json()).catch(() => null);   // r7975: the door's answer says whether the press came after the end
        } },
        files: [], destDir: where || dest, displayNames: [label], isFolder: false, transfer: verb, done: 0, total: 0,
        pct: 0, status: 'uploading', domRefs: new Map(),
      };
      const key = 'transfer-' + opId;
      let shown = false;
      const showT = setTimeout(() => {
        shown = true;
        this._activeUploads.set(key, upload);
        this._updateUploadRing();
        this._renderItems();
      }, 400);
      const finish = (ok, st) => {
        clearTimeout(showT);
        const cancelled = st?.status === 'cancelled';
        // r7340 F3: the try that met the question («exists») ends its row AT ONCE — the person answers the question, never two rows
        if (shown && st && st.error === 'exists') { this._activeUploads.delete(key); this._updateUploadRing(); this._renderItems(); shown = false; }
        if (shown) {
          upload.status = ok ? 'done' : (cancelled ? 'cancelled' : 'error');   // r7516: a Cancel stays a Cancel when the listing draws its row again (its paste's own refresh)
          upload.pct = 100;
          // 主开发 r7823 (4): a row that ENDED no longer says it runs — its item's own name, beside «100%», «Cancelled» or «Failed»
          const ended = dest.slice(dest.lastIndexOf('/') + 1) || label;
          upload.displayNames = [ended];
          for (const ref of upload.domRefs.values()) {
            const nm = ref.row.querySelector('.file-name'); if (nm) nm.textContent = ended;
            const look = rowEndLook(upload.status, 100);   // r7815: a Cancel is no failure — dim; the one look the listing's redraw draws too
            ref.row.classList.add(look.cls);
            ref.fill.style.width = '100%';
            ref.pctLabel.textContent = look.word;
          }
          setTimeout(() => { this._activeUploads.delete(key); this._updateUploadRing(); this.refresh(); }, ok ? 1200 : 3000);
        }
        const out = { ok, error: (st?.error && fsErrorText(st)) || null, cancelled, counted: st?.code === 'merge_stopped', notes: (st && Array.isArray(st.notes) && st.notes) || null };
        // 主开发 r7975: a whole landing after a press — WHICH of the two happened, by the hub's own facts (its door's answer awaited)
        if (!(ok && upload.cancelPressed)) resolve({ ...out, cancelEnd: null });
        else replyWithin(upload.cancelReply).then((reply) => resolve({ ...out, cancelEnd: cancelEndOf({ ok, pressed: true, uncarried: !!(st && st.cancelUncarried), road: (st && st.cancelRoad) || null, reply }) }));   // r7989 (i): bounded
      };
      const poll = setInterval(async () => {
        let st = null;
        try { const rr = await fetch('/api/file/transfer-status?id=' + encodeURIComponent(opId)); st = rr.ok ? await rr.json() : null; } catch {}
        if (!st) {
          clearInterval(poll);
          // Status lost = server restart mid-op: the spawned child can OUTLIVE
          // the server (KillMode=process) and finish AFTER this 'Failed' — say
          // so instead of claiming a clean failure (restart audit #28).
          showToast(t('Transfer status lost (server restarted) — it may still have completed'), { type: 'error' });
          finish(false, null); return;
        }
        if (st.status === 'running') {
          const pct = st.total ? Math.min(99, Math.round(st.done / st.total * 100)) : 0;
          upload.pct = pct; upload.done = st.done || 0; upload.total = st.total || 0;   // r7340 F3: the count the popover shows
          for (const ref of upload.domRefs.values()) {
            ref.fill.style.width = pct + '%';
            ref.pctLabel.textContent = st.total ? pct + '% · ' + formatSize(st.done) : formatSize(st.done);
          }
          return;
        }
        clearInterval(poll);
        finish(st.status === 'done', st);
      }, 500);
    });
  },

    async _duplicate(name, at = null) {
    const here = this._acts(at); if (!here) return;
    const r = await fetch('/api/file/copy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(here.hb({ src: here.path(name), dest: this._uniqueName(name) })) }).catch(() => null);
    if (!r?.ok) showToast(t('Duplicate failed'), { type: 'error' });
    else { const b = await r.json().catch(() => null), lo = b && Array.isArray(b.notes) ? b.notes.find((x) => x && x.code === 'left_out') : null; if (lo) showToast(fsNoteText(lo)); }   // 主开发 r13111 (A): the count said, only when above nought
    this.refresh();
  },

    async _compressSelection(names, at = null) {
    if (!names.length) return;
    const here = this._acts(at); if (!here) return; // verify-r6 E1: the folder and machine of the selection, frozen before the dialogs
    const def = (names.length === 1 ? names[0] : (here.dir.split('/').pop() || 'archive')) + '.zip';
    const out = await showInputDialog({ title: t('Compress {n} items', { n: names.length }), label: t('Archive name (.zip / .tar.gz / .tar / .tar.xz)'), value: def, confirmText: t('Compress') });
    if (!out || !out.trim()) return;
    const dest = here.path(out.trim());
    const paths = names.map(n => here.path(n));
    const post = (overwrite) => fetch('/api/archive', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(here.hb({ paths, dest, overwrite })) }).catch(() => null);
    showToast(t('Compressing\u2026'));
    let r = await post(false);
    if (r && r.status === 409) {
      const ok = await showConfirmDialog({ title: t('Overwrite'), message: t('"{name}" already exists. Overwrite?', { name: out.trim() }), confirmText: t('Overwrite'), danger: true });
      if (!ok) return;
      r = await post(true);
    }
    const d = await r?.json().catch(() => ({}));
    // r === null = network-level failure (server restart mid-compress): the
    // zip/tar child can outlive the server and complete anyway (#28)
    if (!r) showToast(t('Compress failed: server unreachable — it may still have completed'), { type: 'error' });
    else if (!r.ok) showToast(t('Compress failed: {msg}', { msg: (d?.error && fsErrorText(d)) || t('unknown error') }), { type: 'error', action: fsErrorAction(d, here.host) });
    else if (d?.warnings) showToast(t('Created {name}; the archiver said: {words}', { name: out.trim(), words: d.warnings }), { type: 'warn', duration: 20000 });   // r11812 M2: made, with the program's own words about what it left out or changed
    else showToast(d?.size != null ? t('Created {name} ({size})', { name: out.trim(), size: formatSize(d.size) }) : t('Created {name}', { name: out.trim() }));   // another machine's archive answers no size: never «0 B»
    this.refresh();
  },

    async _extractArchive(name, here, from = null) {
    const at = this._acts(from); if (!at) return; // verify-r6 E1: the archive's folder and machine, frozen before the dialog
    const src = at.path(name);
    let dest = at.dir;
    if (!here) {
      const defFolder = name.replace(/\.(zip|tar\.gz|tar\.bz2|tar\.xz|tar|tgz|tbz2|txz|gz|bz2|xz)$/i, '');
      const d = await showInputDialog({ title: t('Extract to Folder'), label: t('Destination folder (under current directory)'), value: defFolder, confirmText: t('Extract') });
      if (!d || !d.trim()) return;
      dest = at.path(d.trim());
    }
    // overwrite:false = skip files that already exist (never destructive).
    // Extraction runs as a server-side op with a PERSISTENT progress row
    // (reuses the upload rows + button ring — a big archive used to look frozen
    // for minutes). REMOTE hosts used to be excluded from this and fell back to
    // the plain 5-minute synchronous call with zero feedback — the exact
    // pre-2.111.18 bug, surviving remote-only.
    const r = await fetch('/api/archive/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(at.hb({ path: src, dest, overwrite: false, progress: 1 })) }).catch(() => null);
    const dd = await r?.json().catch(() => ({}));
    if (!r?.ok) { showToast(t('Extract failed: {msg}', { msg: (dd?.error && fsErrorText(dd)) || t('unknown error') }), { type: 'error', action: fsErrorAction(dd, at.host) }); return; }
    if (dd.opId) { this._trackExtractOp(dd.opId, name, dest, at.host); return; }
    showToast(here ? t('Extracted here') : t('Extracted to {name}', { name: dest.split('/').pop() }));
    this.refresh();
  },

  // Poll a server-side extraction op and surface it as a persistent inline
  // progress row (same machinery as uploads: list row + button ring + popover).
  _trackExtractOp(opId, name, dest, host = null) { // B-bd27 X1: `host` = the machine frozen before the dialog (its door)
    const label = t('Extracting {name}\u2026', { name });
    const upload = {
      xhr: { abort: () => fetch('/api/archive/extract-status?id=' + encodeURIComponent(opId), { method: 'DELETE' }).catch(() => {}) },
      files: [], destDir: dest, displayNames: [label], isFolder: false,
      pct: 0, status: 'uploading', domRefs: new Map(),
    };
    const key = 'extract-' + opId;
    this._activeUploads.set(key, upload);
    this._updateUploadRing();
    if (this.currentPath === dest) this._renderItems();
    const finish = (ok, st) => {
      upload.status = ok ? 'done' : 'error';
      upload.pct = 100;
      for (const ref of upload.domRefs.values()) {
        ref.row.classList.add(ok ? 'file-upload-done' : 'file-upload-error');
        ref.fill.style.width = '100%';
        ref.pctLabel.textContent = ok ? '100%' : t('Failed');
      }
      if (ok) showToast(t('Extracted to {name}', { name: (st?.dest || dest).split('/').pop() }));
      // st === null = status lost to a server restart — the unzip/tar child
      // may have died mid-file (the server-side journal forces a repairing
      // overwrite on the next extract into this dest) or completed (#28)
      else if (!st) showToast(t('Extract status lost (server restarted) — it may still have completed'), { type: 'error' });
      else if (st.status !== 'cancelled') showToast(t('Extract failed: {msg}', { msg: (st.error && fsErrorText(st)) || t('unknown error') }), { type: 'error', action: fsErrorAction(st, host) });
      setTimeout(() => { this._activeUploads.delete(key); this._updateUploadRing(); this.refresh(); }, ok ? 1200 : 4000);
    };
    const poll = setInterval(async () => {
      let st = null;
      try { const rr = await fetch('/api/archive/extract-status?id=' + encodeURIComponent(opId)); st = rr.ok ? await rr.json() : null; } catch {}
      if (!st) { clearInterval(poll); finish(false, null); return; }
      if (st.status === 'listing' || st.status === 'running') {
        const pct = st.total ? Math.min(99, Math.round(st.done / st.total * 100)) : 0;
        upload.pct = pct;
        for (const ref of upload.domRefs.values()) {
          ref.fill.style.width = pct + '%';
          // remote extraction reports no per-entry count (one ssh command, no
          // stream to tally) — "0 files" forever read as stuck, say Working…
          ref.pctLabel.textContent = st.total ? pct + '%' : (st.done ? t('{n} files', { n: st.done }) : t('Working…'));
        }
        return;
      }
      clearInterval(poll);
      finish(st.status === 'done', st);
    }, 700);
  },

    async _deleteSelection(at = null) {
    const names = [...this._selection];
    if (!names.length) return;
    const here = this._acts(at); if (!here) return; // verify-r6 E1: what the confirm names is what is deleted — the folder and machine shown NOW
    const machine = this._machineOf(here);   // 主开发 r20098: a delete is of one machine, and its question says which
    const ok = await showConfirmDialog({ title: t('Delete'), message: names.length === 1 ? (machine ? t('Delete "{name}" on {machine}?', { name: names[0], machine }) : t('Delete "{name}"?', { name: names[0] })) : machine ? t('Delete {n} items on {machine}? Folders are removed with all contents.', { n: names.length, machine }) : t('Delete {n} items? Folders are removed with all contents.', { n: names.length }), confirmText: t('Delete'), danger: true });
    if (!ok) return;
    let failed = 0, why = '';
    for (const n of names) {
      const r = await fetch(`/api/file?path=${encodeURIComponent(here.path(n))}${here.hp}`, { method: 'DELETE' }).catch(() => null);
      if (!r?.ok) { failed++; if (!why && r) { const d = await r.json().catch(() => null); if (d?.error) why = fsErrorText(d); } }   // 主开发 r14051 F1: the first refusal's reason, said
    }
    if (failed) showToast(t('Delete failed for {n} item(s)', { n: failed }) + (why ? `: ${why}` : ''), { type: 'error' });
    this._selection.clear();
    this.refresh();
  },

    async _showProperties(name, at = null) {
    const here = this._acts(at); if (!here) return;
    const fp = name ? here.path(name) : here.dir;
    // Open INSTANTLY with placeholders; a recursive-size du on a big tree can
    // take many seconds and a click with no response reads as broken.
    const { overlay, body, close: done, raised } = createModalShell({ id: 'file-props-dialog', key: fp, beside: true, title: t('Properties'), escapeToClose: true, kind: 'form' });
    if (raised) return;   // raised: the same subject's form, as it was
    overlay.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(); } });
    const rows = [
      ['Name', fp.split('/').pop() || '/'],
      ['Path', fp],
      ['Type', '…'], ['Size', '…'], ['Modified', '…'], ['Created', '…'], ['Permissions', '…'],
    ];
    // Display labels — `cells` stays keyed by the English ids in `rows`
    const rowLabels = { Name: t('Name'), Path: t('Path'), Type: t('Type'), Size: t('Size'), Modified: t('Modified'), Created: t('Created'), Permissions: t('Permissions') };
    const table = document.createElement('div');
    table.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:12px;';
    const cells = {};
    for (const [k, v] of rows) {
      const kEl = document.createElement('div'); kEl.textContent = rowLabels[k] || k; kEl.style.color = 'var(--text-dim)';
      const vEl = document.createElement('div'); vEl.textContent = v; vEl.style.cssText = 'word-break:break-all;user-select:text;';
      cells[k] = vEl;
      table.append(kEl, vEl);
    }
    body.appendChild(table);
    // fast stat (no recursive size) fills everything visible immediately…
    fetch(`/api/file/stat?path=${encodeURIComponent(fp)}${here.hp}`).then(r => r.json()).then((d) => {
      if (!d || d.error) { cells.Type.textContent = t('Could not read properties') + (d?.code ? ` — ${fsErrorText(d)}` : ''); return; }
      cells.Type.textContent = d.isDirectory ? t('Folder ({n} items)', { n: d.entryCount ?? '?' }) : t('File');
      cells.Size.textContent = d.isDirectory ? t('calculating…') : formatSize(d.size);
      // the near shape 主开发 ruled (today its clock, this year without the year — the reader's round: today's files read «2026/11/13 01:19»)
      cells.Modified.textContent = d.modified ? when(d.modified, { seconds: true }) : '-';
      cells.Created.textContent = d.created ? when(d.created, { seconds: true }) : '-';
      cells.Permissions.textContent = d.mode || '-';
      // …then the slow recursive size streams in for folders when it's done
      if (d.isDirectory) {
        fetch(`/api/file/stat?path=${encodeURIComponent(fp)}&du=1${here.hp}`).then(r => r.json()).then((d2) => {
          if (!overlay.isConnected) return; // dialog closed meanwhile
          // `du` = the REMOTE branch's field name for the same number (shape
          // drift: the remote du ran, shipped, and was dropped as 'unknown')
          const du = d2?.duSize ?? d2?.du;
          // verify-r2: a walk the device stopped at its bound SAYS so — the size is a floor, never the folder's whole size
          cells.Size.textContent = du == null ? t('unknown') : d2.duPartial ? t('at least {size} (stopped counting after {n} entries)', { size: formatSize(du), n: num(d2.duPartial) }) : t('{size} (recursive)', { size: formatSize(du) });
        }).catch(() => { if (overlay.isConnected) cells.Size.textContent = t('unknown'); });
      }
    }).catch(() => { cells.Type.textContent = t('Could not read properties'); });
  },

    async _rename(oldName, at = null) {
    const here = this._acts(at); if (!here) return; // verify-r6 E1
    const n = await showInputDialog({ title: t('Rename'), label: t('New name'), value: oldName, confirmText: t('Rename') });
    if (!n || n === oldName) return;
    const r = await fetch('/api/rename', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(here.hb({ oldPath: here.path(oldName), newPath: here.path(n) })) }).catch(() => null);
    if (!r?.ok) { const d = r ? await r.json().catch(() => null) : null; showToast(t('Rename failed') + (d?.error ? `: ${fsErrorText(d)}` : ''), { type: 'error', action: fsErrorAction(d, here.host) }); }   // B-3b03 follow-up: the hub's reason (a refusal: «the file readers are restarting…»), never a bare «failed»
    this.refresh();
  },

    async _delete(name, isDir, at = null) {
    const here = this._acts(at); if (!here) return; // verify-r6 E1: what the confirm names is what is deleted — the folder and machine shown NOW
    const machine = this._machineOf(here);   // 主开发 r20098: a delete is of one machine, and its question says which
    const ok = await showConfirmDialog({ title: isDir ? t('Delete Folder') : t('Delete File'), message: (machine ? t('Delete "{name}" on {machine}?', { name, machine }) : t('Delete "{name}"?', { name })) + (isDir ? t(' All contents will be removed.') : ''), confirmText: t('Delete'), danger: true });
    if (!ok) return;
    const r = await fetch(`/api/file?path=${encodeURIComponent(here.path(name))}${here.hp}`, { method: 'DELETE' }).catch(() => null);
    if (!r?.ok) { const d = r ? await r.json().catch(() => null) : null; showToast(t('Delete failed') + (d?.error ? `: ${fsErrorText(d)}` : ''), { type: 'error', action: fsErrorAction(d, here.host) }); }   // 主开发 r14051 F1: the hub's reason, as the rename's failure says it
    this.refresh();
  },
  // ── Published pages (2.364.0 "接管artifact") ──────────────────────────
  // One dialog is create + manage: shows current state when the file is
  // already published (stable URL upsert), lock toggle mirrors the 2.359.0
  // path-mount semantics (default private = login-only; public = anyone).
  async _publishPageDialog(fullPath, name) {
    const pr = await fetch(`/api/pages/by-path?path=${encodeURIComponent(fullPath)}`).then((r) => r.json()).catch(() => null);
    const existing = pr?.page || null;
    const pagesHeld = !!pr && pr.code === 'pages_unread';   // 主开发 r3005: the list of published pages is held (it could not be read) — never «not published yet»
    // not the subject: name — the file's own name (the last part of fullPath, the key)
    const { body, close, raised } = createModalShell({ id: 'publish-page-dialog', key: fullPath, beside: true, title: existing ? t('Published page') : t('Publish page'), escapeToClose: true, minWidth: '420px', kind: 'form' });
    if (raised) return null;   // raised: the same subject's form, as it was
    // (declared BEFORE the markup reads it — lane dialog-yield r3: below it, a published file's dialog threw «Cannot access
    // 'absUrl' before initialization» and stood EMPTY, pre-existing since the published-URL row)
    const absUrl = (u) => absUrlShared(u); // instance public URL when mapped, else this browser's origin
    const esc = (x) => String(x || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    body.innerHTML = `
      <label style="display:block;margin-bottom:8px">${t('Page name')}<input class="dialog-input" id="pp-name" value="${esc(existing?.name || name.replace(/\.html?$/i, ''))}"></label>
      <label class="dialog-check-row" style="margin-bottom:10px"><input type="checkbox" id="pp-public" ${existing?.public ? 'checked' : ''}> ${t('Public — anyone with the link can view (no login)')}</label>
      ${existing ? `<div class="pp-url" style="font-size:12px;margin-bottom:10px;word-break:break-all;opacity:.8">${esc(absUrl(existing.url))}</div>` : ''}
      ${pagesHeld ? `<div class="empty-hint empty-hint-inline pp-held" style="margin-bottom:10px">${esc(t('VibeSpace cannot read its list of published pages right now, so this file may already be published. Nothing is lost: every link given out stays, though it answers «cannot be shown right now» until the list reads; a publish pressed now is not taken — press it again then (it tries again every few minutes).'))}</div>` : ''}
      <div class="dialog-footer" style="display:flex;gap:8px;justify-content:flex-end">
        ${existing ? `<button class="btn-cancel" id="pp-unpub">${t('Unpublish')}</button><button class="btn-cancel" id="pp-copy">${t('Copy link')}</button><button class="btn-cancel" id="pp-open">${t('Open')}</button>` : ''}
        <button class="btn-create" id="pp-go">${existing ? t('Republish') : t('Publish')}</button>
      </div>`;
    // server URLs are relative when no public URL is configured — join with
    // this browser's origin so Copy link is always shareable (review-caught)
    const openPage = (url) => this.app.openBrowser ? this.app.openBrowser(absUrl(url)) : window.open(absUrl(url), '_blank');
    if (existing) {
      body.querySelector('#pp-copy').onclick = () => { copyText(absUrl(existing.url)); showToast(t('Link copied')); };
      body.querySelector('#pp-open').onclick = () => { openPage(existing.url); close(); };
      body.querySelector('#pp-unpub').onclick = async () => {
        if (await changed()) return;
        const r = await fetch(`/api/pages/${existing.id}`, { method: 'DELETE' }).then((x) => x.json()).catch(() => null);
        if (r?.ok) { showToast(t('Page unpublished')); close(); }
        else showToast(t('Unpublish failed: {err}', { err: heldWordsOf(r) || r?.error || t('server unreachable') }), { type: 'error' });
      };
    }
    /** RE-READ at the answer (lane dialog-yield r2): the form stays open beside the work — published or unpublished elsewhere
     *  meanwhile ⇒ refused with words naming it, and the form drawn again as it is now (never a Republish over a page gone) */
    //  (r3: a re-read that FAILED — the network, a 5xx page that is no JSON — is no news about the page: it says it could not
    //  re-check and the person's press stays theirs to repeat; c3ed5f0a called a 502 «unpublished elsewhere» and dropped the Unpublish)
    const changed = async () => {
      const read = await fetch(`/api/pages/by-path?path=${encodeURIComponent(fullPath)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (!read || typeof read !== 'object' || !('page' in read)) { showToast(t('Could not re-check this page — try again'), { type: 'error', duration: 6000 }); return true; }
      if (read.code === 'pages_unread') { showToast(pagesHeldWords(), { type: 'error', duration: 6000 }); return true; }   // held: no news about the page, the press stays the person's to repeat
      const now = read.page || null;
      if ((now?.id || null) === (existing?.id || null)) return false;
      showToast(now ? t('This file was published elsewhere while the dialog was open — it shows as it is now') : t('This page was unpublished elsewhere while the dialog was open — it shows as it is now'), { type: 'warn', duration: 6000 });
      close(); this._publishPageDialog(fullPath, name);
      return true;
    };
    // B-ddf3 (主开发 r5760 (b)): the press is ATTENDED until its reply — the button itself says «Publishing…» (aria-busy, no disabled
    // look, no hint) and a second press meanwhile is the same press, never a second publish; its own words come back at the reply
    const go = body.querySelector('#pp-go'), goWords = go.textContent;
    let publishing = false;
    go.onclick = async () => {
      if (publishing) return;
      publishing = true; go.textContent = t('Publishing…'); go.setAttribute('aria-busy', 'true');
      let r = null, payload = null;
      try {
        if (await changed()) return;
        payload = { path: fullPath, name: body.querySelector('#pp-name').value.trim(), public: body.querySelector('#pp-public').checked };
        r = await fetch('/api/pages/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then((x) => x.json()).catch(() => null);
        // source file gone but the page exists → apply the flags without a re-snapshot
        if (!r?.page && existing && /file not found/.test(r?.error || '')) {
          r = await fetch(`/api/pages/${existing.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ public: payload.public, name: payload.name }) }).then((x) => x.json()).catch(() => null);
        }
      } finally { publishing = false; go.textContent = goWords; go.removeAttribute('aria-busy'); }
      if (!r?.page) { showToast(t('Publish failed: {err}', { err: heldWordsOf(r) || r?.error || t('server unreachable') }), { type: 'error' }); return; }
      close();
      const { body: b2, close: c2, raised } = createModalShell({ id: 'page-published-dialog', key: freshKey('published'), beside: true, title: t('Page published'), escapeToClose: true, minWidth: '420px', kind: 'form' });
      if (raised) return;   // raised: the same subject's form, as it was
      b2.innerHTML = `
        <div style="font-size:12px;word-break:break-all;margin-bottom:6px">${esc(absUrl(r.page.url))}</div>
        <div style="font-size:11px;opacity:.7;margin-bottom:10px">${r.page.public ? t('Public — anyone with the link can view (no login)') : t('Private — viewers need a VibeSpace login')}</div>
        <div class="dialog-footer" style="display:flex;gap:8px;justify-content:flex-end">
          <button class="btn-cancel" id="pp2-copy">${t('Copy link')}</button>
          <button class="btn-create" id="pp2-open">${t('Open')}</button>
        </div>`;
      b2.querySelector('#pp2-copy').onclick = () => { copyText(absUrl(r.page.url)); showToast(t('Link copied')); };
      b2.querySelector('#pp2-open').onclick = () => { openPage(r.page.url); c2(); };
    };
  },
  });
}
