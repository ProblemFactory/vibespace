// B-1db4 (主开发 r6556, lane nl-mounts): the page's ONE ask before an upload is sent — every upload road (Files: the buttons, a drop,
// the phone; the chat composer's attach and drop) calls it. The upload's OWN road answers which top names stand where it would land
// (POST /api/upload/check: a conversation's kept folder numbers a same name and is never asked); any standing ⇒ the paste's own
// question, ONCE for the batch, the names listed. Overwrite ⇒ every file, sent with the word; Cancel ⇒ the files under a standing
// name left out (said by the caller). A check that cannot answer sends NOTHING — never read as «nothing stands».
import { showConfirmDialog } from './utils.js';
import { t } from './i18n.js';
import { fsErrorText } from './file-explorer-ops.js';
import { topsOf, planUpload, listNames, CHECK_MAX } from '../upload-plan.js';

const nameOf = (f) => f._relPath || f.webkitRelativePath || f.name;

/** → { files, overwrite, skipped } (the files to send) or { error } (nothing sent). `rel(f)` = the caller's upload name of a file. */
export async function askUploadStands(files, { destDir, host, sessionId = '', uploadDirSet = false, rel = nameOf } = {}) {
  const list = (files || []).filter(Boolean);
  const names = list.map(rel);
  const url = host ? `/api/upload/check?host=${encodeURIComponent(host)}` : '/api/upload/check';
  // the hub asks at most CHECK_MAX top names a call (its row's bound): a bigger batch is asked in slices, ONE answer each
  const tops = topsOf(names), stand = [];
  for (let i = 0; i < Math.max(tops.length, 1); i += CHECK_MAX) {
    let r = null, d = null;
    try {
      r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destDir, names: tops.slice(i, i + CHECK_MAX), ...(sessionId ? { sessionId } : {}), ...(uploadDirSet ? { uploadDirSet: '1' } : {}) }) });
      d = await r.json().catch(() => null);
    } catch { }
    if (!r || !r.ok || !d || !Array.isArray(d.stand)) return { error: (d && d.error && fsErrorText(d)) || t('the folder could not be checked — nothing was uploaded') };
    stand.push(...d.stand);
  }
  const d = { stand };
  let word = false;
  if (d.stand.length) word = await showConfirmDialog({ title: t('Overwrite?'), message: standsWords(d.stand), confirmText: t('Overwrite'), danger: true });
  const plan = planUpload(names, d.stand, !!word);
  return { files: plan.keep.map((i) => list[i]), overwrite: plan.overwrite, skipped: plan.skipped };
}

/** THE SHARED HALF of every «Overwrite?» — an upload's, a paste's, a cut-paste's (主开发 r6992 (a) / (c), from the pictures): ONE wording
 *  in every language; one name «exists», several «exist». A paste adds its own second sentence only for a folder. */
export function standsWords(names) {
  return names.length === 1 ? t('{names} already exists here. Overwrite existing item(s)?', { names: listNames(names) }) : t('{names} already exist here. Overwrite existing item(s)?', { names: listNames(names) });
}
/** THE PASTE DOOR's WORDS (主开发 r6999 / r7003): the entry NAMES the folder it lands in — the window's folder, cut in the middle
 *  when long — on a row's menu and the window's menu alike (on a folder row «this folder» read as that row). */
export function middleCut(name, max = 32) {
  const s = String(name || ''), a = typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (g) => g.segment) : Array.from(s);   // by what a person sees as ONE character (a flag, a family, a skin tone kept whole)
  if (a.length <= max) return a.join('');
  const keep = max - 1, head = Math.ceil(keep / 2), tail = Math.floor(keep / 2);
  return a.slice(0, head).join('') + '…' + a.slice(a.length - tail).join('');
}
export function pasteIntoWords(n, folder, machine = null) {
  const f = middleCut(folder);
  if (machine) { const m = middleCut(machine); return n === 1 ? t('Paste 1 item into «{folder}» on {machine}', { folder: f, machine: m }) : t('Paste {n} items into «{folder}» on {machine}', { n, folder: f, machine: m }); }   // r7421 (3): a folder on ANOTHER machine says which
  return n === 1 ? t('Paste 1 item into «{folder}»', { folder: f }) : t('Paste {n} items into «{folder}»', { n, folder: f });
}
/** A PASTE the person's Cancel left out (r6992 (b)): said as the upload's Cancel says it, never a failure. */
export function notPastedWords(names) { return t('Not pasted (already here): {names}', { names: listNames(names) }); }
/** The words for the files a Cancel left out — the caller shows them beside its own outcome. */
export function skippedWords(skipped) { return t('Not uploaded (already here): {names}', { names: listNames(skipped) }); }
