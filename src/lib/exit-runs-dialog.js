// THE MACHINE'S COMMAND LIST (lane-exit-run-output E4, 2026-10-01 — the owner: "侧边栏也看不到指令和结果历史"). "Commands…"
// on a machine (the "Who can use it" dialog's button, the Machines card's button) lists the last 50 commands agents ran
// there — the time, the conversation, the command's head (the WHOLE command, copyable, opens the row: lane exit-see-whole), the verdict (exit N / could not start — why / timed out /
// refused), the duration — and a row opens its output: the first 4 KiB of stdout and stderr the audit line keeps (cut
// SAID). Drawn from a FRESH `GET /api/hosts/:id/exit-runs` (never a broadcast copy), then KEYED ROWS PATCHED IN PLACE
// on every `exit-audit` broadcast (the ONE audit writer notifies — the 2.309.0 rule): a new run lands on top, a row of
// the same key is re-worded without being re-created (an open expander stays open), the list keeps 50. Every string
// of a run (the command, the output, a conversation's name) is textContent — never innerHTML.
import { t, deviceLocale } from './i18n.js';
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { createModalShell, showToast, copyText, heldWordsOf } from './utils.js';
import { runRow, spawnFailureText, platformLabel, RUNS_DEFAULT, EXIT_RUN_TIMEOUT_MS, fmtBytes } from '../exit-reach.js';
import { encodedCommandOf } from '../encoded-command.js'; // lane machine-card-fold: a PowerShell -EncodedCommand row reads as its script
import { revealHidden } from '../hidden-chars.js';
import { agentUpdateDoor, isAgentOld } from './agent-update-door.js'; // B-bd27 X1: a run refused for an old agent carries its door
import { lostLine } from './device-acts-dialog.js'; // B-f7a6: the record's dropped lines, said in the Activity list's words

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
/** B-36d1: WHOSE run a person reads — the conversation, or «background job «name» of <the conversation>» (a job runs on its
 *  conversation's grant; its name is read live by the hub — never its id: «a background job of …» when it has none). `by` = { name, job?, jobName? }. */
export function runWho(by) {
  const who = (by && by.name) || '?';
  if (!by || !by.job) return who;
  return by.jobName ? t('background job «{job}» of {who}', { job: by.jobName, who }) : t('a background job of {who}', { who });
}
/** lane exit-runs-dialog-fit (2.369.209): a run's duration in tenths — one that rounds to nothing reads "<0.1 s", never "0.0 s". */
export function durationText(ms) {
  const s = (Math.max(0, Number(ms) || 0) / 1000).toFixed(1);
  return Number(s) === 0 ? '<0.1 s' : `${s} s`;
}
/** lane exit-runs-dialog-fit: a script / output pre WRAPS by default (the chat's `chat-pre-wrapped`, the class the chat's
 *  machine cards draw their command with); the chat's Wrap toggle (`chat-wrap-toggle`, the same words) switches it to
 *  no-wrap, where the pre scrolls sideways INSIDE itself — never the dialog. */
function wrapPre(cls, text) {
  const pre = el('pre', cls + ' chat-pre-wrapped', text);
  const btn = el('button', 'chat-wrap-toggle exit-runs-wrap', t('No Wrap'));
  btn.type = 'button';
  btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); const on = pre.classList.toggle('chat-pre-wrapped'); btn.textContent = on ? t('No Wrap') : t('Wrap'); };
  return { pre, btn };
}
const CMD_HEAD = 80;

/** The verdict of a run in the device's words. */
export function runVerdictText(r) {
  if (!r) return '';
  if (r.outcome === 'spawn_failed') return t('could not start — {why}', { why: spawnFailureText(r.spawnError, { interpreter: r.interpreter || 'sh' }) });
  if (r.outcome === 'timed_out') return t('timed out after {s} s', { s: EXIT_RUN_TIMEOUT_MS / 1000 });
  if (r.outcome === 'refused' && r.refusal === 'device_agent_outdated') return t('not run — the agent is too old to run commands on Windows; rerun the install command'); // lane device-upgrade-stuck
  if (r.outcome === 'refused') return t('refused ({code})', { code: r.refusal || '?' });
  // lane exit-transfer: a pull / push row says what moved and how it was checked — never "exit ?"
  if (r.transfer) return t(r.transfer.verb === 'push' ? 'pushed {size} · {check}' : 'pulled {size} · {check}', { size: fmtBytes(r.transfer.bytes), check: r.transfer.verified === 'sha256' ? t('sha256 verified') : t('size verified') });
  return t('exit {code}', { code: r.code == null ? '?' : r.code });
}
/** The row's KEY: the audit line's own id (verify r2 F7 — two runs of one command in the same millisecond were one row);
 *  a line from before the id: the instant + the conversation + the command. */
export const runKeyOf = (r) => (r.id ? `id:${r.id}` : `${Number(r.at) || 0}:${r.sessionKey || ''}:${String(r.cmd || '').slice(0, 200)}`);
/** lane exit-see-whole: Copy puts the WHOLE command (never the head) on the clipboard, said by a toast. */
export function copyCommand(cmd) {
  return Promise.resolve(copyText(String(cmd || ''))).then(() => { showToast(t('Command copied')); });
}
const whenText = (at) => when(Number(at) || 0, { seconds: true });

/** The ONE row painter (keyed; `patchRow` re-words an existing node in place). */
export function paintRow(node, r) {
  node.dataset.key = runKeyOf(r);
  node.dataset.outcome = r.outcome;
  let sum = node.querySelector(':scope > summary');
  if (!sum) { sum = el('summary', 'exit-runs-sum'); node.appendChild(sum); }
  sum.textContent = '';
  sum.append(el('span', 'exit-runs-when', whenText(r.at)), el('span', 'exit-runs-who', runWho(r)));
  // lane exit-see-whole (design 013 piece 1b; the owner: 「也没地方看到完整版」): the summary keeps the HEAD on one line; the
  // WHOLE command opens the body as itself (its lines kept, wrapped) with Copy — never a hover `title`
  const cmd = String(r.cmd || '');
  const enc = encodedCommandOf(cmd);   // lane machine-card-fold: the head reads "PowerShell: <the script's first line>"
  const flat = (enc && enc.ok ? `PowerShell: ${enc.head}` : cmd).replace(/\n/g, ' ');
  // lane exit-runs-dialog-fit (the owner: 「这个界面展示不全」): the row is time · who · ONE flexible column — the head
  // (two lines at most, the whole command one click away in the body) over its outcome line (the verdict, a transfer's
  // size, the duration: never a lone "0.0 s" line)
  const main = el('div', 'exit-runs-main');
  const outcome = el('div', 'exit-runs-outcome');
  outcome.append(el('span', 'exit-runs-verdict', runVerdictText(r)), ' · ', el('span', 'exit-runs-ms', durationText(r.ms)));
  main.append(el('code', 'exit-runs-cmd', flat.length > CMD_HEAD ? flat.slice(0, CMD_HEAD - 1) + '…' : flat), outcome);
  if (r.outcome === 'refused' && isAgentOld(r.refusal)) { const d = el('div', 'exit-runs-door'); d.append(agentUpdateDoor(r.hostId, { cls: 'btn-cancel agent-update-door' })); main.append(d); } // B-bd27 X1: its own slot under the outcome line
  sum.append(main);
  let body = node.querySelector(':scope > .exit-runs-out');
  if (!body) { body = el('div', 'exit-runs-out'); node.appendChild(body); }
  body.textContent = '';
  if (cmd) {
    const box = el('div', 'exit-runs-cmdbox');
    const copy = el('button', 'btn-cancel exit-runs-copy', t('Copy command'));
    copy.type = 'button';
    copy.onclick = (e) => { e.preventDefault(); e.stopPropagation(); copyCommand(cmd); };
    const tools = el('div', 'exit-runs-tools');
    // lane machine-card-fold: an encoded command's body = its decoded script (hidden characters spelled ⟦U+XXXX⟧ under an
    // alert line), the line itself behind "Show full command"; Copy still copies the line that ran
    if (enc && enc.ok) {
      const raw = el('details', 'exit-runs-raw');
      raw.append(el('summary', null, t('Show full command')), el('pre', 'exit-runs-cmd-all chat-pre-wrapped', cmd));
      box.append(el('div', 'exit-runs-stream', t('PowerShell script (decoded from {flag})', { flag: enc.flag })));
      if (enc.hidden.length) box.append(el('div', 'exit-runs-hidden', t('The script carries characters that change the order it reads in or are not drawn at all: {codes}', { codes: enc.hidden.slice(0, 6).join(', ') })));
      const w = wrapPre('exit-runs-cmd-all exit-runs-script', revealHidden(enc.shown));
      tools.append(copy, w.btn);
      box.append(w.pre, raw, tools);
    } else {
      const w = wrapPre('exit-runs-cmd-all', cmd);
      tools.append(copy, w.btn);
      box.append(w.pre, tools);
    }
    body.appendChild(box);
  }
  const flags = [r.asked ? t('asked you first') : '', r.revokedDuringRun ? t('access was removed while it ran') : '', r.interpreter ? r.interpreter : ''].filter(Boolean);
  if (flags.length) body.appendChild(el('div', 'exit-runs-flags', flags.join(' · ')));
  // lane exit-transfer: a transfer row's body is its two ends, the size and the sha256 (it has no output)
  if (r.transfer) {
    const x = r.transfer;
    body.appendChild(el('div', 'exit-runs-stream', x.verb === 'push' ? t('from here → on the machine') : t('on the machine → here')));
    body.appendChild(el('pre', 'exit-runs-pre chat-pre-wrapped', x.verb === 'push' ? `${x.local}\n→ ${x.remote}` : `${x.remote}\n→ ${x.local}`));
    if (x.bytes != null) body.appendChild(el('div', 'exit-runs-flags', `${fmtBytes(x.bytes)} (${x.bytes})${x.sha256 ? ' · sha256 ' + x.sha256 : ''}`));
    return node;
  }
  const any = (r.stdout && r.stdout.trim()) || (r.stderr && r.stderr.trim());
  for (const stream of ['stderr', 'stdout']) {
    const text = String(r[stream] || '');
    if (!text.trim()) continue;
    const w = wrapPre('exit-runs-pre', text);
    const head = el('div', 'exit-runs-head');
    head.append(el('span', 'exit-runs-stream', stream), w.btn);
    body.append(head, w.pre);
    if (r.cut && r.cut[stream]) body.appendChild(el('div', 'exit-runs-cut', t('cut at 4 KiB')));
  }
  // verify r1 F4: blank-only output is said as such, and its cut too
  if (!any) body.appendChild(el('div', 'exit-runs-none', ((r.stdout || r.stderr) ? t('no visible output') : t('no output')) + ((r.cut && (r.cut.stdout || r.cut.stderr)) ? ` · ${t('cut at 4 KiB')}` : '')));
  return node;
}

/** Open the command list of `hostId`. Resolves when drawn. */
export async function openExitRunsDialog(app, { hostId, name = '' } = {}) {
  let off = null, upsert = null;
  const queued = []; // verify r1 F3: lines that land while the fresh GET is in flight (applied after it; the keyed upsert dedups)
  // verify r1 F3: the listener is armed BEFORE the GET — pre-fix it was armed after the list was drawn, so a run that
  // landed during the GET was in no row until the dialog was reopened (the broadcast missed, the GET too early)
  off = app && app.ws && typeof app.ws.onGlobal === 'function' ? app.ws.onGlobal((m) => {
    if (!m || m.type !== 'exit-audit' || !m.line || String(m.line.hostId || '') !== String(hostId)) return;
    const r = runRow(m.line);   // the ONE audit writer's line, judged by the PURE row rule (never trusted raw)
    if (!r) return;
    if (upsert) upsert(r); else queued.push(r);
  }) : null;
  const unhook = () => { try { off?.(); } catch { } off = null; };
  const { body, close, dialog, raised } = createModalShell({ id: 'exit-runs-dialog', key: hostId, title: t('Commands run on {machine}', { machine: name || hostId }), dialogClass: 'exit-runs-dialog', bodyClass: 'exit-runs-body', escapeToClose: true, onClose: unhook, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  body.textContent = t('Loading…');
  let d = null;
  try {
    const res = await fetch(`/api/hosts/${encodeURIComponent(hostId)}/exit-runs?limit=${RUNS_DEFAULT}`);
    d = await res.json().catch(() => ({}));
    if (!res.ok || d.error) throw new Error(heldWordsOf(d) || d.error || `HTTP ${res.status}`);   // a hold by its code: the page's sentence
  } catch (e) {
    unhook();
    body.textContent = t('Could not load the command list') + (e && e.message ? ` — ${e.message}` : '');
    showToast(t('Could not load the command list'), { type: 'error' });
    return;
  }
  const machine = (d.machine && d.machine.name) || name || hostId;
  const hdr = dialog.querySelector('.dialog-header h3'); if (hdr) hdr.textContent = t('Commands run on {machine}', { machine });
  body.textContent = '';
  const note = el('p', 'agents-note exit-runs-note', t('The last 50 commands agents ran on {machine}, newest first; a row opens its output (the first 4 KiB of each stream).', { machine }));
  body.appendChild(note);
  const lostText = lostLine(d.lost); if (lostText) body.appendChild(el('p', 'agents-note exit-runs-lost', lostText));   // B-f7a6: lines the exit audit dropped
  const plat = d.machine && platformLabel(d.machine.platform);
  if (plat && d.machine.interpreter) body.appendChild(el('p', 'agents-note exit-runs-platform', t('Commands run under {interpreter} ({platform})', { interpreter: d.machine.interpreter, platform: plat })));
  const list = el('div', 'exit-runs-list');
  list.setAttribute('role', 'list');
  const empty = el('p', 'agents-note exit-runs-empty', t('No command has run here yet'));
  body.append(list, empty);
  const rows = new Map(); // key → node
  const syncEmpty = () => { empty.style.display = rows.size ? 'none' : ''; };
  /** KEYED, IN PLACE: an existing row is re-worded (its open state kept), a new one lands by its instant; 50 kept. */
  const place = (r) => {
    const key = runKeyOf(r);
    const had = rows.get(key);
    if (had) { paintRow(had, r); return had; }
    const node = paintRow(document.createElement('details'), r);
    node.className = 'exit-runs-row';
    node.setAttribute('role', 'listitem');
    node._at = Number(r.at) || 0;
    const after = [...list.children].find((n) => (n._at || 0) < node._at);
    if (after) list.insertBefore(node, after); else list.appendChild(node);
    rows.set(key, node);
    while (list.children.length > RUNS_DEFAULT) { const last = list.lastElementChild; rows.delete(last.dataset.key); last.remove(); }
    syncEmpty();
    return node;
  };
  // the fresh list, newest first as the server answers it; then the lines that landed during the GET (keyed: a row
  // the GET already carried is re-worded in place, never doubled); from here the listener places directly
  for (const r of [...(d.runs || [])].reverse()) place({ ...r });
  for (const r of queued.splice(0)) place(r);
  upsert = place;
  syncEmpty();
  return { close, upsert: place, rows };
}
