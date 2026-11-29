// src/lib/vault-file-words.js — B-0830 (lane lg-vault-file): THE WORDS OF A FILE ENTRY's DOORS, ONE module for every surface that
// says them: the Vault row's dialogs (src/lib/vault-file-row.js) and an agent's decrypt card (src/lib/vault-paste-box.js — 主开发
// r6077 (d): its who-may-use lines come from the SAME function as the row dialog's). Pure words: it imports only the dictionary and
// the words rule's refusals, so a bundle of the card never reaches the row's dialogs.
import { t } from './i18n.js';
import { wordsRefusalWords } from './vault-paste-box.js';   // the name / description rule's refusals in their own words

/** B-0830 U3a (b) — «Decrypt and store…» (主开发 r5838 (2)): what the person is told BEFORE the press — after it, whoever may use the
 *  entry uses it with nothing asked of the person; the dialog names the STANDING holders (the hub's read of «Who may use it…» and
 *  the run switch, at its open and again at the press — 主开发 r6120), says the approvals for a few hours or one command end now,
 *  or that it cannot tell. The passphrase is typed once, sent once, and the field is emptied after every press; 验证是你 first
 *  when this page has no window. */
export function whoMayUseWords(h) {   // B-0830 U3b: exported — an agent's decrypt card reads THIS function (主开发 r6077 (d), ONE truth)
  // 主开发 r6120: ONLY what is durable and true — the STANDING holders by name (read fresh at the dialog's open and again at its press),
  // or that there is none; ONE sentence that approvals given for a few hours or for one command END NOW (the decrypt ends them and
  // those conversations ask again); where the standing grants cannot be read, that it cannot tell
  if (!h || h.unknown) return [t('The vault cannot read its standing grants right now — it cannot tell you who would use it with no passphrase after this')];
  const names = (Array.isArray(h.standing) ? h.standing : []).map((m) => (m.kind === 'everyone' ? t('every agent') : m.kind === 'own' ? t('{name} (the conversation that stored it)', { name: String(m.name || '').slice(0, 60) }) : String(m.name || m.key || '').slice(0, 60))).filter(Boolean);   // own: B-0830 U3b — an agent's own key
  const lines = [names.length ? t('{n} may use it with no passphrase after this — its standing grants: {names}', { n: names.length, names: names.join(', ') }) : t('No standing grant names it.')];
  if (h.open) lines.push(t('«Usable by agent runs» is on: any agent\'s run may use it after this — each new kind of command still shows you its card.'));
  lines.push(t('Approvals given for a few hours or for one command end now — those conversations ask again at their next run.'));
  return lines;
}

/** A file's refusal in a person's words. */
export function fileRefusalWords(code) {   // B-0830 U3b: exported — the decrypt card says a refusal in the row's own words
  if (code === 'holders_changed') return t('Who may use it changed while this was open — read the new list, then press again');   // B-0830 U3b (the card's box; the dialog says its own sentence)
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
