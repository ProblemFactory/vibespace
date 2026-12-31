// PURE (DOM-free, `t` injected — the usage-source.js precedent) — THE WORDING
// of a CLI-config receipt (docs/design-harness-settings.zh.md §4.3): what the
// Settings window's apply chip and Manage agents' «VibeSpace integration…», here and on a machine, say
// about ONE managed key on ONE machine. One function so the three surfaces
// cannot drift, and so scripts/test-harness-settings.mjs can drive every
// state without a browser. A receipt is the server's fresh read (D2: never a
// persisted "applied at"); `lastWrite` is the in-memory local write receipt.
//   receiptLine(r, { t, where, lastWriteAt, now }) → { tone: 'ok'|'warn'|'bad'|'dim', text, apply? }
//   (`apply: true` = a LOCAL file that will be created: the surface draws a working Apply button beside the line)
//   tone maps to the existing .ob-ok / .ob-warn / .ob-bad classes (theme vars).
const fmt = (v) => (v === null || v === undefined ? '—' : typeof v === 'string' ? JSON.stringify(v) : String(v));
function ago(ms, t) {
  if (!(ms >= 0)) return '';
  const m = Math.round(ms / 60000);
  if (m < 1) return t('just now');
  if (m < 60) return t('{n} min ago', { n: m });
  const h = Math.round(m / 60);
  if (h < 48) return t('{n} h ago', { n: h });
  return t('{n} d ago', { n: Math.round(h / 24) });
}
/** One line for one receipt. `where` = the machine's label ("this machine" or a host name). */
export function receiptLine(r, { t, where, lastWriteAt = null, now = Date.now(), remote = false } = {}) {
  const file = r.rel ? '~/' + r.rel : (r.file || '');
  const target = r.path ? `${file} → ${r.path}` : file;
  switch (r && r.state) {
    case 'applied':
    case 'unchanged': {
      const when = (lastWriteAt ? ` · ${t('written {ago}', { ago: ago(now - lastWriteAt, t) })}` : '') + (r.readAt ? ` · ${t('last read {ago}', { ago: ago(now - r.readAt, t) })}` : '');   // r3784: a reused read says its age
      return { tone: 'ok', text: `✓ ${where}: ${target} = ${fmt(r.want)}${when}` };
    }
    case 'differs':
      return { tone: 'warn', text: `⚠ ${where}: ${target} ${t('is {current} (wanted {want})', { current: fmt(r.current), want: fmt(r.want) })} — ${remote ? t('written at the next tool install or session start on that machine') : t('written again at the next start or setting change')}` };
    case 'missing': {
      // WHY it is missing (lane hooks-create — the receipt's `missing`, or its `reason` off a remote helper's CFG line):
      // 'will-create' = its directory exists (the CLI has run) and the next registration creates it — locally the
      // surface draws an Apply button beside the line (`apply: true`), so the words name it; 'no-dir' = the CLI has
      // not run on that machine and nothing is created; anything else (an older helper said nothing) = not found.
      const kind = r.missing || r.reason;
      if (kind === 'will-create') return remote
        ? { tone: 'warn', text: `? ${where}: ${file} ${t('will be created at the next tool install or session start on that machine')}` }
        : { tone: 'warn', text: `? ${where}: ${file} ${t('will be created at the next start — or press Apply')}`, apply: true };
      if (kind === 'no-dir') return { tone: 'dim', text: `? ${where}: ${t('{dir} not found — the CLI has not run on this machine, so nothing is written', { dir: file.replace(/\/[^/]*$/, '') || file })}` };
      return { tone: 'warn', text: `? ${where}: ${file} ${t('not found')}` };
    }
    case 'unreadable':
    case 'refused':
      // r3064: a link to nowhere, or a path that cannot be read (its mode, a folder), is said for what it is
      if (/^a link to nowhere/.test(String(r.reason || ''))) return { tone: 'bad', text: `⚠ ${where}: ${file} ${t('is a link to nowhere — not touched')}` };
      if (/^could not be read/.test(String(r.reason || ''))) return { tone: 'bad', text: `⚠ ${where}: ${file} ${t('cannot be read — not touched')} (${r.reason})` };
      return { tone: 'bad', text: `⚠ ${where}: ${file} ${t('is not valid after a hand edit — not touched')}${r.reason ? ` (${r.reason})` : ''}` };
    case 'error':
      // r3064: a WHOLE-RUN line (no key) is the helper's own failure — the same words for a read (--status) and a write
      if (r && !r.key && !r.harness) return { tone: 'bad', text: `⚠ ${where}: ${t('the helper failed')}${r.reason ? ` — ${r.reason}` : ''}` };
      return { tone: 'bad', text: `⚠ ${where}: ${t('could not be written')}${r.reason ? ` — ${r.reason}` : ''}` };
    case 'unknown':
    default:
      // r3462: the helper's read of this machine's files did not answer within the route's bound (a home that stops answering)
      if (r && (r.reason === 'not-known-now' || r.reason === 'not-read')) return { tone: 'warn', text: `? ${where}: ${target} ${r.reason === 'not-read' ? t('not known now — the read of the file failed') : t('not known now — the file did not answer in time')}${r.readAt ? ` · ${t('last read {ago}', { ago: ago(now - r.readAt, t) })}` : ''}` };
      if (r && /no-node/.test(String(r.reason || ''))) return { tone: 'bad', text: `✗ ${where}: ${t('node missing on the host — agent tools cannot run')}` };
      return { tone: 'dim', text: `? ${where}: ${t('not checked — reinstall the agent tools')}` };
  }
}
/** What a REFUSED server root says wherever it would otherwise report what it
 *  wrote (lane hook-root-guard, src/server-root.js): Manage agents, the
 *  Settings chip and "Check machines…" — never "registered". `refused` =
 *  {kind, checkout?} off /api/agent-hooks or a host's agent-tools status. */
export function refusalLine(refused, { t, remote = false } = {}) {
  if (!refused) return null;
  const text = refused.kind === 'worktree'
    ? t('Not registered — this VibeSpace runs from a git worktree of {checkout}; the CLI config belongs to the VibeSpace started from that checkout.', { checkout: refused.checkout || '?' })
    : refused.kind === 'tmp'
      ? t('Not registered — this VibeSpace runs from a temporary folder and never writes your CLI config.')
      : refused.kind === 'override'
        ? t('Not registered — VIBESPACE_SKIP_AGENT_HOOKS=1 is set for this VibeSpace.')
        : t('Not registered — this VibeSpace could not tell which folder it runs from.');
  return { tone: 'warn', text: remote ? `${text} ${t('It writes no CLI config on other machines either.')}` : text };
}
/** verify r2 ① (lane hook-root-guard): the hooks registered AFTER an earlier read error at boot — the chip says WHEN, so an
 *  owner who saw "could not tell which folder" knows which sessions have the tools (those started after HH:MM). */
export function recoveredLine(rec, { t } = {}) {
  if (!rec || !rec.at) return null;
  const d = new Date(rec.at); const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return { tone: 'ok', text: t('Registered at {time} after an earlier read error ({error}) — sessions started since then have the tools.', { time, error: String(rec.error || '').slice(0, 120) }) };
}
/** The "leave it alone" line for a cli-config row whose value is its `off` value. */
export function offLine({ t, rel, path }) {
  return { tone: 'dim', text: `${t("Leaving the CLI's own value alone")} (${rel ? '~/' + rel : ''}${path ? ' → ' + path : ''})` };
}
/** The chip head for a row by its apply kind (what the value is FOR). */
// lane ui-language (the walk's settings-8 / -9): `apply.how` is the engineer's line — CLI flags, an engine's rung in English
// («pool engine — the codex reset-credit rung …»). The head a person reads says only WHEN the value applies; `how` rides the
// head's tooltip, and joins the head in advanced mode.
// 主开发 2026-11-17 03:25Z: every word a person reads under a setting is in that person's language — a `how` in prose goes
// through the dictionary (t() here and on the tooltip, src/lib/settings-ui.js); a flag, an env name or a file's name has no
// entry and stays literal. A name we gave a module never reaches the screen.
export function applyHead(apply, { t, advanced = false } = {}) {
  if (!apply) return null;
  const how = apply.how ? t(apply.how) : '';
  if (apply.kind === 'spawn') return `${t('Applies to new sessions')}${apply.mode === 'terminal' ? ` (${t('terminal mode')})` : ''}${advanced && how ? ` · ${how}` : ''}${apply.live ? ` · ${t('running chat sessions follow from their next turn')}` : ''}`;
  if (apply.kind === 'server') return `${t('Read by VibeSpace')}${advanced && how ? ` · ${how}` : ''}`;
  if (apply.kind === 'cli-config') return t('Written into the CLI config');
  return null;
}
