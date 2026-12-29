// ACCESS AND NOTIFICATION — TWO OPERATIONS, ACCESS FIRST (R4, the owner
// 2026-09-27: "你之前的交互的问题是把'让agent能访问对话'和'让agent会被通知'
// 耦合在一起了" / "这实际上应该是两种不同的操作，前者是后者的前提"; docs/
// design-communication-panel.zh.md §7.3 R4). Two dialogs, one per operation,
// at each of the three grains (a conversation, the whole account, the
// conversations a rule matches):
//
//  · GRANT ACCESS… (`showGrantAccessDialog`) — who may SEE and ACT: a row per
//    agent session or Task Group with its authority (draft — the user
//    approves; send — directly, only where both caps allow it, otherwise the
//    option is not drawn and the reason is). Access alone wakes nobody. A
//    rule's pattern is edited here (the rule IS its access grain).
//  · NOTIFY… (`showNotifyDialog`) — who is WOKEN and on what: a row per
//    watcher whose picker offers ONLY the principals that already hold access
//    at this grain (none ⇒ the empty state points at Grant access…); each row
//    carries the pre-R4 fields — On (every message / a filter of CLOSED rule
//    kinds), Deliver (a wake per batch / one digest per window), the window,
//    the per-watcher daily cap (its OWN ledger), the receipt opt-in — and its
//    own honest estimate; the total sums every row's ceiling. A number past
//    its bound (window 1440 min, cap 1000/day) is CLAMPED VISIBLY: the field
//    says "kept at the maximum, N" (the 2026-09-26 hotfix found the owner's
//    9999 silently read as 1440).
//
// THE FORM HAS A RHYTHM (A3/A6): labels in the house 11/500, the short
// fields paired on a two-column grid, notes as 10px dim lines under the
// field they explain; RULE ROWS carry their own KIND SELECTOR (A4). THE
// LIVE ESTIMATE IS HONEST AND MEASURED AFTER THE FACT (§7.1/§7.2): every edit
// re-asks the server (the corpus never reaches the browser). THE LATENCY
// CLAIM IS PER LANE (§19 P2). Every string is textContent (channel-chrome's
// primitives), never innerHTML. The rule kinds and their validation are the
// PURE module's own (src/channel-filter.js, bundled like channel-caps), so a
// dialog cannot draw a rule — or a watcher without access — the route would
// refuse.
import { fetchJson, showToast, createModalShell, showContextMenu, halfStands } from './utils.js';
import { personDialogOf } from './form-yield.js'; // PURE (lane dialog-yield r2): the ONE dialog predicate set
import { t } from './i18n.js';
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { needLine, settingsDoor } from './need-line.js'; // lane ui-needs-a-button (channels-policy-10)
import { icon, el, btn } from './channel-chrome.js';
import * as F from '../channel-filter.js';
import * as P from '../channel-policy.js';
import * as chanCaps from '../channel-caps.js';
// a3 i18n: route failures by CODE; a principal's kind and a Task Group's title in words.
import { routeErrorText, wakeWhyText, principalKindText, groupTitle, principalText, notifiedName, notifiedListText, accessAuthorityText, grainSummaryText, clampNoteText, notifySentence, notifyAnswers, watcherOfAnswers } from './channel-words.js';
// the ONE principal picker (search + list, keyed, recent picks) — never a <select> of the whole roster
import { principalPicker, rosterFromApp } from './principal-picker.js';
import { goneGroupWords, archivedNamed } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import { nowLine, whoNow, rowsAtRest, madeAnew, oneSave, onePress } from './save-over.js';   // B-574d: a Save of which a half stands
import { rowToPick, principalOfRow, exceptRemoved, seenAgain } from './principal-picker-model.js';   // lane grants-unify: «除了» — a stored row drawn, a pick written
/** lane held-except-doors: a grant-model principal's key (what a Save that takes an exception away names — `removeExcept`). */
const pkOfPrincipal = (p) => (p.kind === 'group' ? `group:${p.id}` : p.kind === 'conversation' ? `conversation:${p.key}` : 'everyone');
import { budgetText } from './webhook-view.js';   // lane webhook-l2-ui: a path's wake budget line
import * as DM from '../decision-model.js';   // lane decision-rule: D1's plan ceilings, price and budget default (the cost line)
import { teamPlaces } from './team-places.js';   // row B-5418: who has it through a team, under the list

const RULE_LABELS = () => ({
  'mention': t('mentions'),
  'keyword': t('contains keyword'),
  'regex': t('matches the regular expression'),
  'sender-in-group': t('sender is one of'),
  'from-address': t('from (name or address)'),
  'subject': t('subject contains'),
  'has-attachment': t('has an attachment'),
  'not-contains': t('does not contain'),
  'time-window': t('arrives between (HH:MM–HH:MM)'),
  // lane channel-threads (spec §5.4): the two PLACE rules — a reply to the user's / this agent's message, a thread it is in.
  // Owner decision A (2026-09-28): a thread is a real TOPIC (a quote chain never is), and a QUOTE of my message counts
  // under both — said on the row, so the rule reads as what it does
  'reply-to-mine': t('replies to or quotes a message of mine'),
  'in-thread-with-me': t('is in a thread I am in, or quotes a message of mine'),
  // lane reply-to-sent (owner 2026-10-07): a quote, a topic / thread reply or a mail-thread reply answering what THIS
  // agent sent — the vendor's own marker, never a clock (lane channel-reply-real, owner 2026-10-08, B-a871); on a group
  // or All agents each member is judged for its own sends
  'reply-to-sent': t('is a quote, a reply in a thread, or a reply in the mail thread of a message this agent sent'),
  // lane webhook-l2-ui: a FACT the message carries (a webhook path's declared keys, sender / subject / event) equals a value
  'fact': t('has the fact (key = value)'),
  // lane decision-rule: the person's condition in plain words, judged per message by the LLM plugin
  'decision': t('is judged by the LLM plugin'),
});


function fieldLabel(text) { return el('div', 'chan-opt-label', text); }
function selectBox(options, value) {
  const s = el('select', 'chan-opt-input');
  for (const o of options) { const op = el('option', '', o.label); op.value = o.value; if (o.value === value) op.selected = true; if (o.disabled) op.disabled = true; s.appendChild(op); }
  return s;
}
function textInput(value, placeholder = '') { const i = el('input', 'chan-opt-input'); i.type = 'text'; i.value = value || ''; i.placeholder = placeholder; return i; }
function numberInput(value, { min = 0, max = 1000, step = 1 } = {}) { const i = el('input', 'chan-opt-input'); i.type = 'number'; i.min = String(min); i.max = String(max); i.step = String(step); i.value = String(value); return i; }
/** A labelled field on the two-column grid. */
function field(label, input) { const f = el('div', 'chan-af-field'); f.append(fieldLabel(label), input); return f; }
function noteEl(text, warn = false) { return el('div', 'chan-flow-note' + (warn ? ' chan-warn' : ''), text); }
/** A fresh rule of one kind (the shape the PURE validator expects). */
function freshRule(kind) { return kind === 'decision' ? { kind, condition: '', question: 'predicate', threshold: F.DECISION.threshold.def, perHour: F.DECISION.perHour.def } : kind === 'time-window' ? { kind, from: '09:00', to: '18:00' } : kind === 'sender-in-group' ? { kind, members: [] } : kind === 'fact' ? { kind, key: '', value: '' } : F.PLACE_RULE_KINDS.includes(kind) || kind === 'has-attachment' ? { kind } : { kind, value: '' }; }

/** The per-lane latency sentence from the digest's structure. */
export function wakeLatencyText(wl) {
  const w = wl || {};
  const age = (s) => chanCaps.humanAge(s);
  switch (w.lane) {
    case 'push': return w.coalesceSeconds > 0
      ? t('Wakes arrive within ~{age} — push carries messages here; hits are coalesced for {n} s so a burst is one wake', { age: age(w.seconds), n: w.coalesceSeconds })
      : t('Wakes arrive within ~{age} — push carries messages here, one wake per message (coalescing is off)', { age: age(w.seconds) });
    case 'scan': return w.seconds === null || w.seconds === undefined
      ? t('No wake latency can be claimed: this scan lane has no source right now ({why})', { why: chanCaps.laneWhyText(w.why || 'no-source', { t }) })
      : t('Wakes arrive within ~{age} — this conversation is read by a scan of the local client ({source})', { age: age(w.seconds), source: chanCaps.scanSourceText(w.source, { t }) || '?' });
    case 'reconcile': return t('Wakes arrive within ~{age} — the poll is on its reconciliation cadence while push is declared exclusive', { age: age(w.seconds) });
    case 'poll': return w.kick
      ? t('Wakes arrive within ~{age} — push only kicks the cursor here; the poll carries the messages', { age: age(w.seconds) })
      : t('Wakes arrive within ~{age} — this conversation is polled', { age: age(w.seconds) });
    default: return t('Wake latency unknown');
  }
}

/** The estimate as ONE stat + its honesty hint. */
export function estimateParts(e, atSet, stats) {
  if (!e) return { stat: t('Estimating…'), hint: '' };
  const hints = [];
  if (e.truncated) hints.push(t('only {d} days of history are stored — the rate is over that span', { d: e.windowDays }));
  if (e.sampled) hints.push(t('only the newest {n} records were read; older ones exist unread', { n: e.total }));
  if (atSet && stats) hints.push(t('estimated ~{a}/day when set; actually {b}/day since (7-day measurement)', { a: atSet.matchedPerDay, b: Math.round((stats.hits7d / 7) * 10) / 10 }));
  return { stat: t('~{n}/day would wake (of ~{m}/day)', { n: e.matchedPerDay, m: e.totalPerDay }), hint: hints.join(' · ') };
}

/** The pattern rule labels (a CONVERSATION pattern, §7.3 — a closed set
 *  apart from the message rules above). */
const PATTERN_LABELS = () => ({
  'title': t('title contains'),
  'participant': t('includes the person'),
  'from-address': t('a message from (address or @domain)'),
  'kind': t('conversation kind is'),
});
const KIND_WORDS = () => ({ dm: t('direct message'), group: t('group'), thread: t('mail thread') });
const pkOf = (p) => (p && p.kind && p.id ? `${p.kind}:${p.id}` : '');
const JSON_HDR = { 'Content-Type': 'application/json' };

/** Every principal the owner may give access to: ALL AGENTS (lane
 *  everyone-principal — every conversation, now and later), the live agent
 *  sessions and the Task Groups (named by their `title` — a1 §2.4 A5), plus
 *  any principal a stored row names that is not live now (kept, said so). */
const EVERYONE_KEY = 'everyone:*';
function principalChoices(app, stored = []) {
  const live = (app.sidebar && app.sidebar._webuiSessions) || [];
  const groups = (app.sidebar && app.sidebar._tasks) || [];
  const out = [{ value: EVERYONE_KEY, label: t('All agents'), kind: 'everyone', id: '*', name: null }];
  for (const s of live) {
    const cid = s.backendSessionId || s.claudeSessionId;
    if (!cid || s.early?.fork || out.some((w) => w.kind === 'agent' && w.id === cid)) continue;   // row B-0b2c: a fork that waits for its first message shows its source's id: it is offered once it has its own
    out.push({ value: `agent:${cid}`, label: t('Agent · {name}', { name: s.name || cid }), kind: 'agent', id: cid, name: s.name || null });
  }
  // row B-96a4: an archived group is a choice only where it is stored already (it gives nothing), and says that it is archived
  const held = new Set(stored.filter((r) => r && r.principal && r.principal.kind === 'group').map((r) => r.principal.id));
  for (const g of groups) if (g && g.id && (!g.archived || held.has(g.id))) out.push({ value: `group:${g.id}`, label: t('Group · {name}', { name: g.archived ? archivedNamed(groupTitle(g)) : groupTitle(g) }), kind: 'group', id: g.id, name: groupTitle(g) || null, ...(g.archived ? { archived: true } : {}) });
  for (const r of stored) {
    const p = r && r.principal;
    if (!p || p.kind === 'everyone' || out.some((w) => w.kind === p.kind && w.id === p.id)) continue;
    out.unshift({ value: pkOf(p), label: t('{kind} · {name} (not live now)', { kind: principalKindText(p.kind), name: p.name || p.id }), kind: p.kind, id: p.id, name: p.name || null });
  }
  return out;
}

/**
 * Where a grain lives + its two lists NOW (the dialogs re-read before they
 * draw): `target` = `{kind:'conversation', conv}` | `{kind:'account',
 * adapter}` | `{kind:'pattern', adapter, id?}` (no id = a NEW rule).
 */
export async function grainState(target) {
  const st = await readGrain(target);
  // the STAMP of the two lists as drawn (mirror-193, PURE `grainStamp`) — every whole-list save sends it as `base`
  if (st) st.stamp = F.grainStamp({ access: st.access, watchers: st.watchers, except: st.except, watchExcept: st.watchExcept, pattern: st.id ? st.pattern : null });   // lane grants-unify: + the members left out; row B-708a: + which conversations the rule takes in, as it was read
  return st;
}
async function readGrain(target) {
  if (target.kind === 'conversation') {
    const c0 = target.conv;
    const base = `/api/channels/${encodeURIComponent(c0.adapterId)}/${encodeURIComponent(c0.id)}`;
    const full = await fetchJson(base);
    if (!full || full.error) { showToast(routeErrorText(full), { type: 'error' }); return null; }
    const conv = full.conversation;
    const own = conv.own || { access: [], watchers: [] };
    return {
      kind: 'conversation', target, conv, name: conv.title || conv.id, base,
      // the account's own sign-in name — "Only when this name is mentioned" starts from it
      selfName: (full.adapter && full.adapter.auth && full.adapter.auth.user) || '',
      access: own.access || [], watchers: own.watchers || [],
      except: own.except || [], watchExcept: own.watchExcept || [],   // lane grants-unify: «除了» — the members of a picked Task Group / All agents left out
      // lane channel-agent-watch W3: who holds access ABOVE this chat (the account, a rule, an approved request) — Notify…
      // may name them without a per-chat access row (the PURE rule `validateWatchers` judges by the same list)
      eligibleAbove: Array.isArray(conv.eligibleAbove) ? conv.eligibleAbove : [],
      above: Array.isArray(conv.eligibleAbove) ? conv.eligibleAbove : [],   // row B-88b4: the access above this grain, as far as the page is told of it (an account's: of none)
      caps: conv.authorityCaps || { offersSend: false, sendWhy: 'unknown', policyRequiresReview: true },
      latencyNote: wakeLatencyText(conv.wakeLatency), stats: conv.stats || null,
      wakeBudget: conv.wakeBudget || null,   // lane webhook-l2-ui: the path's per-hour wake budget (`{used, lim}`) or null
      inherited: (conv.watchers || []).filter((w) => w.source && w.source !== 'conversation'),
      accessUrl: `${base}/access`, watchersUrl: `${base}/watchers`,
      preview: (rule) => fetchJson(`${base}/rules/preview`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ rule }) }),
      estimate: async (filter) => {
        const r = await fetchJson(`${base}/estimate`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ filter }) });
        if (!r || r.error) return { error: (r && r.error) || t('Estimate failed') };
        const parts = estimateParts(r.estimate, null, conv.stats);
        return { estimate: r.estimate, stat: parts.stat, hint: parts.hint };
      },
    };
  }
  // THE ACCOUNT AND RULE GRAINS ARE RE-READ TOO (mirror-193): `target.adapter` is the panel's broadcast-fed copy,
  // a frame behind any write it has not heard of yet — drawn from it, the dialog showed (and its whole-list save
  // WROTE) a list the server had already moved on from: a principal granted a moment earlier lost its access.
  const fresh = await fetchJson(`/api/channels/adapters/${encodeURIComponent(target.adapter.id)}/view`);
  if (!fresh || fresh.error || !fresh.adapter) { showToast(routeErrorText(fresh), { type: 'error' }); return null; }
  const a = fresh.adapter;
  // r12738 t5: NOT READ IS NEVER EMPTY on a page too — while the index reads the account's grants are unknown: the door says so on its
  // press and opens once they are read (never a dialog drawn over an empty list, whose save would write it)
  if (a.indexReading) { showToast(t('The channels are starting: the list of conversations is being read — access can be given once it is read'), { type: 'info' }); return null; }
  const aid = encodeURIComponent(a.id);
  const caps = { offersSend: (a.sendAs || []).length > 0, sendWhy: (a.sendAs || []).length ? null : 'read-only-adapter', policyRequiresReview: !(a.policy && a.policy.mode === 'direct') };
  const scopeEstimate = (kind, pattern) => async (filter, how, principal) => {
    if (kind === 'pattern') { const pv = F.validatePattern(pattern()); if (!pv.ok) return { error: t('The rule is incomplete: {why}', { why: F.filterProblemText(pv, { t, ruleLabel: (k) => PATTERN_LABELS()[k] || k }) }) }; }
    const r = await fetchJson(`/api/channels/adapters/${aid}/estimate`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ scope: { kind }, pattern: kind === 'pattern' ? pattern() : undefined, filter, ...how, principal }) });
    if (!r || r.error) return { error: (r && r.error) || t('Estimate failed') };
    const e = r.estimate;
    const hints = [t('over {n} conversations', { n: e.conversations })];
    if (e.sampled) hints.push(t('sampled — {k} of them read, the newest records only', { k: e.covered }));
    if (e.truncated) hints.push(t('only {d} days of history are stored — the rate is over that span', { d: e.windowDays }));
    return { estimate: e, expected: r.expectedWakesPerDay, stat: t('about {n} wakes a day (~{m} matching messages a day)', { n: Math.round(r.expectedWakesPerDay * 10) / 10, m: e.matchedPerDay }), hint: hints.join(' · ') };
  };
  // lane notify-rules-r2: the rule preview over the grain's conversations (the local logs, zero vendor calls)
  const scopePreview = (kind, pattern) => (rule) => fetchJson(`/api/channels/adapters/${aid}/rules/preview`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ rule, scope: { kind }, ...(kind === 'pattern' ? { pattern: pattern() } : {}) }) });
  if (target.kind === 'account') {
    const g = a.accountGrain || { access: [], watchers: [] };
    return { kind: 'account', target, adapter: a, name: a.label || a.id, selfName: (a.auth && a.auth.user) || '', access: g.access || [], above: [], watchers: g.watchers || [], except: g.except || [], watchExcept: g.watchExcept || [], caps, accessUrl: `/api/channels/adapters/${aid}/access`, watchersUrl: `/api/channels/adapters/${aid}/watchers`, preview: scopePreview('account', null), estimate: scopeEstimate('account') };
  }
  const pa = target.id ? (a.patterns || []).find((p) => p.id === target.id) : null;
  if (target.id && !pa) { showToast(t('That rule no longer exists'), { type: 'error' }); return null; }
  const pat = pa && pa.pattern ? { match: pa.pattern.match, rules: pa.pattern.rules.map((r) => ({ ...r })) } : { match: 'any', rules: [{ kind: 'title', value: '' }] };
  return {
    kind: 'pattern', target, adapter: a, id: pa ? pa.id : null, name: a.label || a.id, selfName: (a.auth && a.auth.user) || '', pattern: pat, patternLabel: pa ? pa.patternLabel : null,
    access: pa ? (pa.access || []) : [], above: (a.accountGrain || {}).access || [], watchers: pa ? (pa.watchers || []) : [], except: pa ? (pa.except || []) : [], watchExcept: pa ? (pa.watchExcept || []) : [], caps,
    accessUrl: pa ? `/api/channels/adapters/${aid}/patterns/${encodeURIComponent(pa.id)}/access` : `/api/channels/adapters/${aid}/patterns`,
    watchersUrl: pa ? `/api/channels/adapters/${aid}/patterns/${encodeURIComponent(pa.id)}/watchers` : null,
    estimate: scopeEstimate('pattern', () => pat),
    preview: scopePreview('pattern', () => pat),
  };
}
/** `anew` (mirror-193): a whole-list write refused `grain-changed` — the lists moved since the dialog read
 *  them — is not an error to read and dismiss: the dialog opens again on the lists as they are now, once they are read (`reopens`).
 *  `base_needed` is the same news: where a group was marked «this group only» meanwhile, the stamp this dialog hands back is, letter for letter, the one a page from before the update sends (src/channel-filter.js asBefore).
 *  So is a Save of which a half stands while the disk did not take it (B-574d, utils.js grantHalfWords): the lists have moved by this very Save, and the next one would be refused over the old stamp;
 *  what the person changed is kept over them (`sent`: what the dialog held at this Save). */
async function put(url, body, method = 'PUT', anew = null, sent = null) {
  const r = await fetchJson(url, { method, headers: JSON_HDR, body: JSON.stringify(body) });
  if (r && (r.code === 'grain-changed' || r.code === 'base_needed') && anew) { await anew.look({ half: null, moved: t('The list changed while this dialog was open (another window, or an agent) — here it is as it is now; nothing was saved'), sent }); return null; }
  // lane held-except-doors: the hub holds a 除了 this dialog never drew — nothing written; it re-opens on the lists as they are
  if (r && r.code === 'except_unnamed' && anew) { await anew.look({ half: null, moved: t('This grant changed while the dialog was open — close it and open it again'), sent }); return null; }
  if (halfStands(r) && anew) { await anew.look({ half: routeErrorText(r), moved: null, sent }); return null; }
  if (!r || r.error) { showToast(routeErrorText(r, { ruleLabel: (k, which) => (which === 'pattern' ? PATTERN_LABELS()[k] : RULE_LABELS()[k]) || k }), { type: 'error' }); return null; }
  return r;
}
/** …and that opening: the lists are read first, the dialog stays as it is till they are (row B-3bb4, save-over.js madeAnew; why they could not be read, grainState says) */
const reopens = (target, live, make, keep) => madeAnew({ read: () => grainState(target), live, make, keep, say: (words, half) => showToast(words, { type: 'error', ...(half ? { duration: 12000 } : {}) }) });
/** …and the parts of a dialog its Save reads: all but its row of buttons (oneSave holds them while the Save is on its way) */
const besides = (actions) => () => [...actions.parentNode.children].filter((n) => n !== actions);
const grainTitle = (st, what) => (st.kind === 'conversation'
  ? (what === 'access' ? t('Grant access — {title}', { title: st.name }) : t('Notify — {title}', { title: st.name }))
  : st.kind === 'account'
    ? (what === 'access' ? t('Grant access to the whole account — {label}', { label: st.name }) : t('Notify on the whole account — {label}', { label: st.name }))
    : (what === 'access' ? t('Grant access to the conversations matching a rule — {label}', { label: st.name }) : t('Notify on the conversations matching a rule — {label}', { label: st.name })));

/** The rule editor of a PATTERN grain (conversation facts, a closed set). */
function patternEditor(body, pat, onChange) {
  const box = el('div', 'chan-af-rules chan-pat-rules');
  const mrow = el('div', 'chan-af-row');
  mrow.appendChild(el('span', 'chan-af-inline', t('Conversations where')));
  const msel = selectBox([{ value: 'any', label: t('any rule holds') }, { value: 'every', label: t('every rule holds') }], pat.match);
  msel.onchange = () => { pat.match = msel.value; onChange(); };
  mrow.appendChild(msel);
  box.appendChild(mrow);
  const plist = el('div', 'chan-af-list');
  box.appendChild(plist);
  const padd = btn(t('Add rule'), null, 'chan-af-add');
  padd.prepend(icon('plus', 11));
  box.appendChild(padd);
  const draw = () => {
    plist.textContent = '';
    pat.rules.forEach((r, idx) => {
      const row = el('div', 'chan-af-rule');
      const ks = selectBox(F.CONV_RULE_KINDS.map((k) => ({ value: k, label: PATTERN_LABELS()[k] || k })), r.kind);
      ks.onchange = () => { pat.rules[idx] = { kind: ks.value, value: ks.value === 'kind' ? 'group' : '' }; draw(); onChange(); };
      row.appendChild(ks);
      const fields = el('span', 'chan-af-fields');
      if (r.kind === 'kind') {
        const vs = selectBox(F.CONV_KINDS.map((k) => ({ value: k, label: KIND_WORDS()[k] || k })), r.value || 'group');
        vs.onchange = () => { r.value = vs.value; onChange(); };
        fields.appendChild(vs);
      } else {
        const inp = textInput(r.value, r.kind === 'from-address' ? 'name@example.com / @example.com' : t('text'));
        inp.oninput = () => { r.value = inp.value; onChange(); };
        fields.appendChild(inp);
      }
      row.appendChild(fields);
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'icon-btn chan-af-rm'; rm.title = t('Remove');
      rm.appendChild(icon('close', 12));
      rm.onclick = () => { pat.rules.splice(idx, 1); draw(); onChange(); };
      row.appendChild(rm);
      plist.appendChild(row);
    });
  };
  padd.onclick = () => { pat.rules.push({ kind: 'title', value: '' }); draw(); onChange(); };
  draw();
  body.appendChild(field(t('Which conversations'), box));
}

/**
 * GRANT ACCESS… — the FIRST operation. One row per agent or group with its
 * authority; Add / Remove; Save writes the grain's whole access list (a rule
 * with its pattern). Removing a principal's access removes its notification
 * in the same write (said under the rows before the save).
 */
/** A REFUSED SAVE KEEPS THE KEYBOARD (verify round 5, 2026-09-27): disabling the focused Save button (or the picker's
 *  box while the write is in flight) drops the focus to `body`, and a dialog whose Esc listens on its own overlay is
 *  then deaf to the keyboard — a keyboard user who Tabbed to Save and pressed Enter could not leave a failed save
 *  without the mouse. When the focus fell out of the dialog, it goes back to the button (a no-op once the dialog closed). */
function refocus(btn) {
  try { if (btn && btn.isConnected && (document.activeElement === document.body || !personDialogOf(btn)?.contains(document.activeElement))) btn.focus({ preventScroll: true }); } catch {}
}
/** a grain's SUBJECT (lane dialog-yield r3 — a form's identity is its key): a conversation, an account, one rule of it — the
 *  grant dialog re-opened for another target is another form (a GRANT edited on the wrong conversation, measured on c3ed5f0a) */
const grainKeyOf = (target) => !target ? '' : target.kind === 'conversation' ? `conversation:${target.conv && target.conv.adapterId}/${target.conv && target.conv.id}` : `${target.kind}:${target.adapter && target.adapter.id}:${target.id || ''}`;
export async function showGrantAccessDialog(app, target, { over = null, stands = null } = {}) {   // stands: the grain as it was just read (row B-3bb4)
  const st = stands || await grainState(target);
  if (!st) return;
  // plain words (channel-polish, 2026-09-27): the dialog ASKS its question; the grain is said under it
  // the picker's roster listener ends WITH the dialog (verify round 2: it used to live until the next broadcast)
  let part = null;
  // lane dialog-unsaved-guard: ✕ / Esc / the backdrop with a row changed asks (grantAccessBody says what changed)
  // not the subject: over — the form before this one, of the same grain, a Save of which a half stands: it is closed by then, and what was changed in it is laid over what stands
  // not the subject: stands — the same grain as the form before this one read it: with it nothing is awaited between that form's close and this one
  const { body, close, leave, raised, live } = createModalShell({ id: 'chan-access-dialog', key: grainKeyOf(target), title: t('Who may read and act here?'), dialogClass: 'chan-dialog chan-assign chan-access', escapeToClose: true, onClose: () => { if (part) { part.picker.close(); part.teams.end(); } },
    unsaved: { isDirty: () => !!part && part.isDirty(), save: () => part && part.save() }, kind: 'form' });
  if (raised) return;   // raised: the same subject's form, as it was
  part = grantAccessBody(app, st, body, { close, leave, live, target, over });
}
/** THE GRANT ACCESS BODY (lane account-policy-door): the ONE renderer of a grain's access rows — Grant access… draws
 *  it, and so does the account's Reach & policy… (its section 2, `notify: false` — section 3 is its Notify door).
 *  `setCaps(caps)` re-draws the authority choices IN PLACE: the section-1 policy just turned direct ⇒ `send` is
 *  offered without a reopen; turned review ⇒ every row reads draft again. `reopen` = what a `grain-changed` re-opens; it is
 *  handed the grain as it was read then, and `over` (B-574d): the form after whose Save a half stands, { read, sent, mine } = the lists as it had read them, as that Save sent them and as it
 *  held them: what was changed in it is kept, over what stands now.
 *  `isDirty()` / `save()` (lane dialog-unsaved-guard) = the rows (and a rule's conditions) against what it drew, and its
 *  Save as a function — the dialog that hosts it hands both to createModalShell's `unsaved`. */
export function grantAccessBody(app, st, body, { close, leave, live, target, notify = true, reopen = null, policyAbove = false, over = null } = {}) {
  let picker = null;
  body.appendChild(el('div', 'chan-dialog-sub', st.kind === 'conversation' ? st.name : st.kind === 'account' ? t('The whole account — {label}', { label: st.name }) : t('The conversations matching a rule — {label}', { label: st.name })));
  body.appendChild(noteEl(st.kind === 'account'
    ? t('Who may see every conversation of this account — now and later — and act on them: read, search, refresh, reply (and write a new message where the account can). Access alone never wakes anyone.')
    : st.kind === 'pattern'
      ? t('Who may see the conversations that match the rule — now and later — and act on them. Access alone never wakes anyone.')
      : t('Who may see this conversation and act on it: read, search, refresh and reply. Access alone never wakes anyone.')));
  const ruleNow = st.kind === 'pattern' ? JSON.stringify(st.pattern) : ''; if (over && [over.read, over.sent].some((p) => p.rule !== over.mine.rule)) st.pattern = JSON.parse(over.mine.rule);
  // whom the store names here, and whoever the form before this one held picked (they may not be live: no roster names them)
  const byRow = (r) => ({ kind: r.kind === 'group' ? 'group' : 'agent', id: r.id, name: r.name || null });
  const stored = over ? [...st.access, ...over.mine.known.filter((r) => r.kind !== 'everyone' && over.mine.selected.includes(r.key) && !st.access.some((x) => pkOf(x.principal) === r.key)).map((r) => ({ principal: byRow(r) }))] : st.access;
  if (st.kind === 'pattern') patternEditor(body, st.pattern, () => {});
  let cap = F.authorityCapCode(st.caps);
  // Slack «send directly» (主开发 r11359 (b)): while who would see it is not known, a send grant is still offered and KEPT (it reads
  // capped until the audience is known — the note says so); every other cap refuses it here
  const refusesSend = () => F.writeCapCode(st.caps);   // the write's ONE answer (src/channel-filter.js writeCapCode)
  const capWords = (c) => F.authorityCapText(c, { t, sendWhyText: chanCaps.sendWhyText });
  const rows = st.access.map((r) => ({ key: pkOf(r.principal), authority: r.authority === 'send' && !refusesSend() ? 'send' : 'draft' }));
  const onlyWas = new Set(st.access.filter((r) => r.principal && r.principal.kind === 'group' && r.principal.only === true).map((r) => pkOf(r.principal)));   // the chain's cure (C)
  // ALL AGENTS's row first (the chips put it first; the rows follow)
  const allFirst = () => rows.sort((a, b) => (b.key === EVERYONE_KEY) - (a.key === EVERYONE_KEY));
  allFirst();
  // WHO (the ONE picker, multi-select — chips, the box focused on open): the live roster + every principal
  // that already holds access here but is not live now (said on its row); a pick adds its authority row
  const pickRows = () => {
    const live = rosterFromApp(app);
    const have = new Set(live.map((r) => r.key));
    for (const c of principalChoices(app, stored)) if (c.kind !== 'everyone' && !have.has(c.value)) live.unshift({ key: c.value, kind: c.kind === 'group' ? 'group' : 'agent', id: c.id, name: c.archived ? archivedNamed(c.name || c.id) : c.name || c.id, hint: c.archived ? '' : t('not live now'), groupIds: [], groupNames: [] });
    return live;
  };
  body.appendChild(fieldLabel(t('Access')));
  // «除了» (lane grants-unify): with a Task Group or All agents picked, the folded exception row leaves members OUT of
  // this grain's access (they read nothing here through that row — their own row elsewhere still counts)
  const exPick = rowToPick({ to: [], except: st.except || [] }, pickRows(), { everyoneKey: EVERYONE_KEY, notRunning: t('not live now'), ...goneGroupWords(app) });
  const read = { rows: rows.map((r) => ({ ...r })), selected: rows.map((r) => r.key), except: exPick.except, only: [...onlyWas], rule: ruleNow }, seen = over ? seenAgain(over.read, [over.sent], over.mine, read) : null, at = (l, k) => (l.find((r) => r.key === k) || {}).authority;
  if (seen) { rows.splice(0, rows.length, ...seen.selected.map((k) => { const m = at(over.mine.rows, k), n = at(read.rows, k); return { key: k, authority: (m && (!n || [over.read, over.sent].some((p) => at(p.rows, k) !== m)) ? m : n) === 'send' && !refusesSend() ? 'send' : 'draft' }; })); allFirst(); }
  const exExtra = [...exPick.extra, ...(seen ? rowsAtRest(over.mine.known, seen, [...exPick.extra, ...pickRows()], t('not live now')) : [])];
  picker = principalPicker({
    items: pickRows, app, multi: true, selected: rows.map((r) => r.key), autofocus: true,
    except: { selected: seen ? seen.except : exPick.except, held: exPick.except, extra: exExtra }, only: { keys: seen ? seen.only : [...onlyWas] },   // the chain's cure (C): the «仅本组» switch
    placeholder: t('Add an agent or group…'), label: t('Add an agent or group'),
    // ALL AGENTS (lane everyone-principal): the first row — every conversation may see and act here, now and later
    everyone: { key: EVERYONE_KEY },
    onChange: (keys) => {
      for (let i = rows.length - 1; i >= 0; i--) if (!keys.includes(rows[i].key)) rows.splice(i, 1);
      for (const k of keys) if (!rows.some((r) => r.key === k)) { if (k === EVERYONE_KEY) rows.unshift({ key: k, authority: 'draft' }); else rows.push({ key: k, authority: 'draft' }); }
      draw();
    },
  });
  picker.el.classList.add('chan-access-pick');
  const other = seen ? rows.filter((r) => at(read.rows, r.key) && at(read.rows, r.key) !== r.authority).map((r) => r.key) : [];   // whose tier the form before this one had changed
  if (seen && (seen.beside || other.length)) body.appendChild(nowLine(whoNow(read, (k) => { const n = k === EVERYONE_KEY ? t('All agents') : picker.nameOf(k); return other.includes(k) ? `${n} (${at(read.rows, k) === 'send' ? t('May reply directly') : t('May draft replies (you approve)')})` : n; })));
  body.appendChild(picker.el);
  // lane held-except-doors: the stored 除了 (`held`) rides while its row is not offered; each one this Save takes away is SAID
  // here and NAMED on the wire (`removeExcept` — the ONE writer refuses an unnamed drop)
  const exRowOf = (k) => [...picker.knownRows(), ...pickRows(), ...exExtra].find((x) => String(x.key) === String(k));
  const exceptPicks = () => picker.except({ held: exPick.except });
  const unexcept = noteEl('', true);
  unexcept.classList.add('chan-access-unexcept');
  body.appendChild(unexcept);
  const syncUnexcept = () => { const gone = exceptRemoved(exPick.except, exceptPicks()); unexcept.textContent = gone.map((k) => t('{name} will no longer be excluded', { name: (exRowOf(k) || {}).name || picker.nameOf(k) })).join(' · '); unexcept.style.display = gone.length ? '' : 'none'; };
  const list = el('div', 'chan-access-list');
  body.appendChild(list);
  const watchedNote = noteEl('', true);
  body.appendChild(watchedNote);
  // verify r1 T2 ⑥: authority is the MAX over every row naming the agent — a draft-only row beside an All row that
  // may send is MOOT, and the owner who added it wanting LESS must be told so (never a silent widening)
  const mootNote = noteEl('', true);
  body.appendChild(mootNote);
  const syncMoot = () => {
    const all = rows.find((r) => r.key === EVERYONE_KEY);
    const names = all && all.authority === 'send' ? rows.filter((r) => r.key !== EVERYONE_KEY && r.authority === 'draft').map((r) => picker.nameOf(r.key)) : [];
    mootNote.textContent = names.length ? t('All agents may reply directly here, so a draft-only row beside it changes nothing: {names} may reply directly too (set All agents to draft, or remove it, to narrow).', { names: names.join(', ') }) : '';
    mootNote.style.display = names.length ? '' : 'none';
  };
  // a refusal that names a value names WHERE to change it (lane account-policy-door): the policy's own door
  // lane ui-needs-a-button (channels-policy-7 / -1): a review policy's refusal — INSIDE Reach & policy (`policyAbove`) it names
  // the Sending policy row above it (the row is there: no door); anywhere else the door that opens where it is set
  const capNote = el('div', 'chan-flow-note chan-cap-note');
  body.appendChild(capNote);
  const itself = target.kind === 'conversation' ? `conversation:${target.conv.adapterId}/${target.conv.id}` : target.kind === 'account' ? `account:${target.adapter.id}` : target.id ? `rule:${target.id}` : null;
  const teams = teamPlaces([{ door: 'channel-reach', resource: itself }], { live, on: () => sayNone() }); body.appendChild(teams.node);
  let none = null; const sayNone = () => { if (none) none.textContent = teams.any() ? t('Nobody is on this list — saving takes the access of everyone who was (and their notifications).') : t('Nobody has access — saving removes everyone\'s access (and their notifications).'); };
  const syncCap = () => {
    capNote.textContent = '';
    if (cap) {
      const words = cap.code === 'audience-unknown' ? capWords(cap) : t('Direct send is not offered here: {why}', { why: capWords(cap) });   // r11359 (b): offered, kept, said
      if (cap.code === 'policy-review' && policyAbove) capNote.textContent = `${words} — ${t('to allow it, change the Sending policy above.')}`;
      else if (cap.code === 'policy-review') {
        const pd = P.policyDoorOf({ grain: st.kind === 'conversation' ? 'conversation' : 'account', source: st.kind === 'conversation' && st.conv && st.conv.policy ? st.conv.policy.source : 'account' }, t);
        const run = () => leave(() => import('./channel-reach-editor.js').then((m) => (pd.grain === 'conversation' && st.conv ? m.showReachDialog(app, st.conv) : m.showAccountReachDialog(app, st.adapter || (target && target.adapter) || (st.conv ? { id: st.conv.adapterId } : null)))));
        capNote.appendChild(needLine({ words, tone: 'off', doors: [{ label: pd.label, kind: 'secondary', door: 'policy', run }] }));
      } else capNote.textContent = words;
    }
    capNote.style.display = cap ? '' : 'none';
  };
  syncCap();
  for (const r of st.access) if (r.authorityClamped) body.appendChild(noteEl(`${principalText(r.principal)}: ${t('The stored authority is "send" but it reads as draft: {why}', { why: r.authorityWhyCap ? capWords(r.authorityWhyCap) : r.authorityWhy })}`, true));
  const draw = () => {
    list.textContent = '';
    none = rows.length ? null : noteEl(''); sayNone(); if (none) list.appendChild(none);
    rows.forEach((r, i) => {
      const row = el('div', 'chan-access-row');
      row.dataset.principal = r.key;
      const who = el('span', 'chan-access-who', picker.nameOf(r.key));
      who.title = picker.nameOf(r.key);
      // the AUTHORITY as two plain answers (the wire's draft | send); where direct sending is not offered
      // only the first is drawn — the note under the rows says why, once
      const auth = el('div', 'chan-access-auth');
      auth.setAttribute('role', 'radiogroup');
      auth.setAttribute('aria-label', t('Authority'));
      const opts = refusesSend() ? [['draft', t('May draft replies (you approve)')]] : [['draft', t('May draft replies (you approve)')], ['send', t('May reply directly')]];
      // lane ui-needs-a-button (channels-policy-7): ONE possible answer is said, not offered — no lone radio
      if (opts.length === 1) auth.appendChild(el('span', 'chan-radio-words chan-auth-only', t('Can only draft (you approve)')));
      else for (const [value, words] of opts) {
        const lab = el('label', 'dialog-check-row chan-radio-row');
        const inp = document.createElement('input');
        inp.type = 'radio'; inp.name = `chan-auth-${i}-${r.key}`; inp.value = value; inp.checked = r.authority === value;
        inp.onchange = () => { if (inp.checked) { r.authority = value; syncMoot(); } };
        lab.append(inp, el('span', 'chan-radio-words', words));
        auth.appendChild(lab);
      }
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'icon-btn chan-af-rm'; rm.title = t('Remove'); rm.setAttribute('aria-label', t('Remove'));
      rm.appendChild(icon('close', 12));
      rm.onclick = () => { rows.splice(i, 1); picker.setSelected(rows.map((x) => x.key)); draw(); };
      row.append(who, auth, rm);
      list.appendChild(row);
    });
    // row B-88b4: whom this Save takes the notification from, by the hub's own rule for it (F.eligibleFor over the rows as picked and those above): one let in from above, or by the group it came by, keeps it.
    // One that no row told here lets in is let in by one this page is not told of, and that one stays
    const lets = (own) => { const keys = F.eligibleKeys({ access: own, inherited: st.above }); return (w) => F.eligibleFor(keys, w.principal, w); }, wasLetIn = lets(st.access), nowLetIn = lets(rows.map((r) => r.key));
    const gone = st.watchers.filter((w) => wasLetIn(w) && !nowLetIn(w));
    watchedNote.textContent = gone.length ? t('Removing access also removes the notification of: {list}', { list: gone.map((w) => principalText(w.principal)).join(', ') }) : '';
    watchedNote.style.display = gone.length ? '' : 'none';
    syncMoot();
    syncUnexcept();
  };
  draw();
  const asItIs = () => ({ known: picker.knownRows(), rows: rows.map((r) => ({ ...r })), selected: rows.map((r) => r.key), except: exceptPicks(), only: (picker && picker.onlyKeys && picker.onlyKeys()) || [], rule: st.kind === 'pattern' ? JSON.stringify(st.pattern) : '' });
  const sig = (p) => JSON.stringify([p.rows.map((r) => [r.key, r.authority]), p.rule, p.except, p.only.slice().sort()]), drawn = () => sig(asItIs());
  let base = over ? sig(read) : drawn();
  const actions = el('div', 'chan-flow-actions');
  if (st.kind === 'pattern' && st.id) {
    const rmRule = btn(t('Remove the rule'), async () => { rmRule.disabled = true; const r = await put(`/api/channels/adapters/${encodeURIComponent(st.adapter.id)}/patterns/${encodeURIComponent(st.id)}`, {}, 'DELETE'); rmRule.disabled = false; if (r) { showToast(t('The rule is removed — its access and notifications with it')); close(); } });
    actions.append(rmRule, el('span', 'chan-sp'));
  }
  if (notify && st.access.length && (st.kind !== 'pattern' || st.id)) {
    const nb = btn(t('Notify…'), () => leave(() => showNotifyDialog(app, target)));
    actions.append(nb, el('span', 'chan-sp'));
  }
  actions.appendChild(btn(t('Cancel'), close));
  const save = btn(t('Save'), null, 'mounts-btn-primary');
  // THE LIST IN FLIGHT IS THE LIST SAVED (verify round 4, r3's LOW): a chip removed while the write is in flight was
  // lost silently (the dialog closed on the earlier payload) — the picker and every row stop taking input until the
  // write answers, so what the person sees IS what was written
  const held = async (act) => {
    save.disabled = true;
    picker.setBusy(true);
    const rowBtns = [...list.querySelectorAll('button, input')];
    for (const b of rowBtns) b.disabled = true;
    try { return await act(); } finally { save.disabled = false; picker.setBusy(false); for (const b of rowBtns) b.disabled = false; refocus(save); }
  };
  const anew = reopens(target, live, (now, half, sent) => { const o = half ? { read, sent, mine: asItIs() } : null; leave(null); close(); if (reopen) reopen(o, now); else showGrantAccessDialog(app, target, { over: o, stands: now }); }, (sent) => picker.keep(sent.except));
  const doSave = oneSave(async () => {
    if (anew.owed()) return held(() => anew.look());   // row B-3bb4: the lists moved and could not be read: read first
    // the payload's principals come from the SAME choices as before (kind, id, name) — the wire is unchanged;
    // re-read at the click (a session that went live after the dialog opened is in it)
    const choices = principalChoices(app, stored);
    const swA = picker && typeof picker.onlyKeys === 'function' ? picker.onlyKeys() : null;   // the chain's cure (C): true, or false for one stored on and switched off — a switch it cannot read says nothing (kept)
    const onlyNow = new Set(Array.isArray(swA) ? swA : []);
    const whoIs = (k) => choices.find((x) => x.value === k) || picker.knownRows().filter((x) => x.key === k).map(byRow)[0];   // (one that has ended since it was picked is no choice any more: it is named by the row it was picked from)
    const access = rows.map((r) => { const c = whoIs(r.key); return c ? { principal: { kind: c.kind, id: c.id, name: c.name, ...(c.kind === 'group' && Array.isArray(swA) ? (onlyNow.has(r.key) ? { only: true } : onlyWas.has(r.key) ? { only: false } : {}) : {}) }, authority: r.authority } : null; }).filter(Boolean);
    // «除了»: the members left out, in the grant model's spelling (a conversation by its id, a Task Group by its id)
    const except = exceptPicks().map((k) => principalOfRow(exRowOf(k))).filter(Boolean);
    const removeExcept = exceptRemoved(exPick.except, exceptPicks()).map((k) => principalOfRow(exRowOf(k))).filter(Boolean).map(pkOfPrincipal);   // lane held-except-doors
    const rx = removeExcept.length ? { removeExcept } : {};
    const v = F.validateAccess(access, st.caps);
    if (!v.ok) { showToast(routeErrorText({ code: v.code, error: v.error, why: v.why, principal: v.principal }), { type: 'error' }); return; }
    if (st.kind === 'pattern') { const pv = F.validatePattern(st.pattern); if (!pv.ok) { showToast(t('The rule is incomplete: {why}', { why: F.filterProblemText(pv, { t, ruleLabel: (k) => PATTERN_LABELS()[k] || k }) }), { type: 'error' }); return; } }
    if (st.kind === 'pattern' && !access.length) { showToast(t('A rule needs at least one agent or group with access'), { type: 'error' }); return; }
    return held(async () => {
      const sent = asItIs();
      // the STAMP of the lists this dialog drew rides with the whole list (mirror-193): a grain that moved since is
      // refused by name and the dialog re-opens on it — never written over
      const r = st.kind === 'pattern'
        ? (st.id ? await put(st.accessUrl, { access, except, ...rx, pattern: st.pattern, base: st.stamp }, 'PUT', anew, sent) : await put(st.accessUrl, { pattern: st.pattern, access, except }, 'POST'))
        : await put(st.accessUrl, { access, except, ...rx, base: st.stamp }, 'PUT', anew, sent);
      if (!r) return;
      const names = access.map((a) => principalText(a.principal)).join(', ');
      const woke = r.wakes && Array.isArray(r.wakes.reactivated) ? r.wakes.reactivated.length : 0;   // r9 (DEFECT 2 — the acceptance: a re-grant that re-activated 2 wakes toasted «nobody is woken»): the write's own answer, read
      showToast(!access.length ? t('Access removed') : woke ? t('Access saved: {list} — this re-activated {n} wake(s) (a billed turn each time one fires)', { list: names, n: woke }) : t('Access saved: {list} — nobody is woken unless you add a notification (Notify…)', { list: names }));
      base = drawn();
      close();
      return true;
    });
  }, besides(actions));
  save.onclick = onePress(() => { doSave(); });
  actions.appendChild(save);
  body.appendChild(actions);
  const setCaps = (caps) => {
    st.caps = caps;
    cap = F.authorityCapCode(caps);
    const clean = drawn() === base;   // a policy the person just SAVED in section ① re-reads the rows — not their change
    if (refusesSend()) for (const r of rows) r.authority = 'draft';
    syncCap();
    draw();
    if (clean) base = drawn();
  };
  return { picker, teams, setCaps, isDirty: () => drawn() !== base || !!anew.owed()?.half, save: doSave };
}

/** One WATCHER row of the Notify dialog — the pre-R4 form's fields for ONE
 *  principal the grain already gave access to. */
let cardSeq = 0;
/** One NOTIFICATION as THREE PLAIN QUESTIONS (channel-polish, 2026-09-27 — the owner: "那个通知配置项目本身就有
 *  点 confusing"): ① Who gets woken? (the principal picker, over the principals that hold access here) ② On
 *  which messages? (Every message / Only messages matching a rule… — the filter editor folded under it / Only
 *  when … is mentioned) ③ How often at most? (Right away, every time / A digest every N minutes — and, its OWN
 *  line under both, At most N times a day), the clamps said under the field, the live estimate, and ONE preview
 *  sentence at the bottom that says the whole thing back (PURE `notifySentence`). The WIRE is the watcher's
 *  unchanged shape {principal, mode, notify, digestMinutes, dailyWakeCap, receiptWake, filter?}, and the
 *  answers map onto it ONE TO ONE (PURE `notifyAnswers` / `watcherOfAnswers`, channel-words.js — verify round 2:
 *  the cap was a third exclusive answer, so a digest's cap sat in a disabled field). The per-notification
 *  receipt switch is gone from the dialog and NO control sets `receiptWake` today (lane channel-withdraw
 *  retires the field; the engine still honours a stored `true`); a stored value rides through untouched. */
// ── THE DECISION RULE'S ROW (lane decision-rule, D3 of docs/design-decision-api.zh.md §2.5) ─────────────────────────
// The condition in plain words, yes/no or one of a list (an option may ROUTE to a Task Group / an agent that holds
// access here), the threshold, the rule's own hour cap, and THE COST LINE — the records a day this grain would have
// judged (the server's estimate) × D1's token ceiling for the use × the price, against the plugin's daily budget (the
// hit rate is unknown until it runs, and said so). The plugin off / no key / its switch off is SAID on the row with a
// way to the Plugins card — never a greyed control with a hint.
let decisionPlugin = { at: 0, row: null, pending: null };
function decisionPluginRow() {
  if (decisionPlugin.row && Date.now() - decisionPlugin.at < 10e3) return Promise.resolve(decisionPlugin.row);
  if (!decisionPlugin.pending) decisionPlugin.pending = fetchJson('/api/plugins').then((r) => { decisionPlugin = { at: Date.now(), row: (((r && r.plugins) || []).find((p) => Array.isArray(p.provides) && p.provides.includes('decision'))) || { missing: true }, pending: null }; return decisionPlugin.row; }, () => { decisionPlugin.pending = null; return { missing: true }; });
  return decisionPlugin.pending;
}
const usdText = (v) => `$${v > 0 && v < 0.01 ? v.toFixed(4) : v.toFixed(2)}`;
const valueSlug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'option';
/** Why this rule judges nothing right now (null = it will judge): the plugin row's own facts. */
function decisionOffWhy(row, route) {
  if (!row) return null;
  if (row.missing) return t('The LLM plugin is not available on this server — this rule never matches.');
  if (!row.enabled) return t('The LLM plugin is off — this rule judges nothing (and never matches) until you turn it on.');
  if (!row.configured) return t('The LLM plugin has no key yet — this rule judges nothing until you add one on the Language model card (Integrations & keys).');
  const f = (row.decision && row.decision.features) || {};
  if (route && f.routing !== true) return t('The LLM plugin\'s switch “Hand messages to a task group or agent by what they say” is off — this rule hands nothing out until you turn it on.');
  if (!route && f.rules !== true) return t('The LLM plugin\'s switch “Notification rules can use a sentence as the condition” is off — this rule checks nothing until you turn it on.');
  return null;
}
// lane judged-watch-state (B-f42e): THE ROAD'S CHIP beside each judged row — THE verdict (DM.judgedRoadState, the PURE
// one the engine's gate reads) over the plugin row's own facts: the switch, the key, what is left today against one
// judgment at the use's ceiling. live · paused: budget spent · off: … (the rule's own hour is the server's to count —
// `vibespace-channels watch --show` says it)
function judgedRoadOf(row, use) {
  if (!row) return null;
  if (row.missing) return { live: false, why: 'plugin-off' };
  const d = row.decision || {};
  const today = d.today || {};
  if (today.unknown) return { live: false, why: 'spend-unknown' };   // B-f276 family (r4121): the day's spend not known ⇒ every judgment refused by name
  const cap = (Number.isFinite(Number(d.dailyBudgetCents)) ? Number(d.dailyBudgetCents) : DM.DAILY_BUDGET_CENTS_DEFAULT) / 100;
  const spent = (Number(today.total && today.total.usd) || 0) + (Number(today.reserved) || 0);
  const provider = DM.PROVIDERS.includes(d.provider) ? d.provider : DM.PROVIDERS[0];
  return DM.judgedRoadState({ pluginOn: !!row.enabled, rulesOn: ((d.features || {})[use === 'routing' ? 'routing' : 'rules']) === true, keyPresent: !!row.configured,
    budgetLeft: cap - spent, estUsd: (DM.inputPlan(use).ceiling * DM.PRICE_PER_MTOK_USD[provider]) / 1e6, budgetUsd: cap, route: use === 'routing' });
}
function roadChipWords(st) {
  if (st.live) return t('judged: live');
  return ({ 'plugin-off': t('off: LLM plugin'), 'rules-off': t('off: rules switch'), 'routing-off': t('off: routing switch'), 'no-key': t('off: no key'), 'budget-spent': t('paused: budget spent'), 'spend-unknown': t('paused: spend not known'), 'hour-cap': t('paused: hourly limit') })[st.why] || t('off: LLM plugin');
}
function paintRoadChip(chip, st) {
  chip.hidden = !st;
  if (!st) return;
  chip.textContent = roadChipWords(st);
  chip.dataset.road = st.live ? 'live' : st.why;
  chip.classList.toggle('chan-chip-live', !!st.live);
  const paused = st.why === 'budget-spent' || st.why === 'hour-cap' || st.why === 'spend-unknown';
  chip.classList.toggle('chan-road-paused', !st.live && paused);
  chip.classList.toggle('chan-chip-off', !st.live && !paused);
}
function decisionBlock(rule, { principals, changed }) {
  const box = el('div', 'chan-af-decision');
  const chip = el('span', 'chan-chip chan-road-chip'); chip.hidden = true;   // lane judged-watch-state: the road's state, beside the row
  box.appendChild(chip);
  const cond = document.createElement('textarea');
  cond.className = 'chan-opt-input chan-dec-cond'; cond.rows = 3; cond.maxLength = F.DECISION.conditionMax; cond.value = rule.condition || '';
  cond.placeholder = t('In plain words — e.g. the sender asks me to pay or approve something');
  cond.oninput = () => { rule.condition = cond.value; changed(); };
  box.appendChild(field(t('Condition (judged for each message)'), cond));
  const qSel = selectBox([{ value: 'predicate', label: t('Yes or no — a hit when it is likely enough') }, { value: 'choice', label: t('One of a list — or route to a group or agent') }], rule.question === 'choice' ? 'choice' : 'predicate');
  qSel.classList.add('chan-dec-q');
  const opts = el('div', 'chan-dec-opts');
  const routeTo = [{ value: '', label: t('not routed') }, ...principals.filter((p) => p.kind === 'agent' || p.kind === 'group').map((p) => ({ value: p.value, label: p.label }))];
  function drawOpts() {
    opts.textContent = '';
    if (rule.question !== 'choice') return;
    (rule.choices || []).forEach((o, i) => {
      const r = el('div', 'chan-dec-opt');
      const v = textInput(o.value, t('a word, e.g. billing')); v.classList.add('chan-dec-val');
      v.oninput = () => { o.value = v.value.trim(); changed(); };
      const d = textInput(o.description, t('what it means (optional)')); d.maxLength = F.DECISION.choiceChars; d.classList.add('chan-dec-desc');
      d.oninput = () => { o.description = d.value; changed(); };
      const to = selectBox(routeTo, o.to ? `${o.to.kind}:${o.to.id}` : ''); to.title = t('Route to'); to.classList.add('chan-dec-to');
      to.onchange = () => {
        const p = principals.find((x) => x.value === to.value);
        if (p) { o.to = { kind: p.kind, id: p.id, name: p.name || null }; if (!o.value) { o.value = valueSlug(p.name || p.id); v.value = o.value; } } else delete o.to;
        changed(); refresh();
      };
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'icon-btn chan-af-rm'; rm.title = t('Remove'); rm.setAttribute('aria-label', t('Remove'));
      rm.appendChild(icon('close', 12));
      rm.onclick = () => { rule.choices.splice(i, 1); drawOpts(); changed(); refresh(); };
      r.append(v, d, to, rm);
      opts.appendChild(r);
    });
    if ((rule.choices || []).length < F.DECISION.choicesMax) {
      const add = btn(t('Add option'), null, 'chan-af-add chan-dec-add'); add.prepend(icon('plus', 11));
      add.onclick = () => { rule.choices = [...(rule.choices || []), { value: '', description: '' }]; drawOpts(); changed(); };
      opts.appendChild(add);
    }
    opts.appendChild(noteEl(t('"none" is always an answer and notifies nobody. A message routed to a group or agent reaches it through its own notification row here — give that row this same rule (the judge is asked once per message).')));
  }
  qSel.onchange = () => {
    rule.question = qSel.value;
    if (rule.question === 'choice' && !(rule.choices || []).length) rule.choices = [{ value: '', description: '' }];
    if (rule.question !== 'choice') delete rule.choices;
    drawOpts(); changed(); refresh();
  };
  box.append(field(t('Answer'), qSel), opts);
  const th = document.createElement('input');
  th.type = 'range'; th.className = 'chan-dec-th'; th.min = String(F.DECISION.threshold.min); th.max = String(F.DECISION.threshold.max); th.step = '0.05';
  th.value = String(F.decisionThreshold(rule));
  th.setAttribute('aria-label', t('Hit when the judge is at least this sure'));
  const thv = el('span', 'chan-dec-thv', Number(th.value).toFixed(2));
  th.oninput = () => { rule.threshold = Math.round(Number(th.value) * 100) / 100; thv.textContent = rule.threshold.toFixed(2); changed(); };
  const thWrap = el('span', 'chan-dec-thwrap');
  thWrap.append(th, thv);
  const ph = numberInput(F.decisionPerHour(rule), { min: F.DECISION.perHour.min, max: F.DECISION.perHour.max, step: 1 });
  ph.classList.add('chan-dec-ph');
  ph.oninput = () => { rule.perHour = ph.value === '' ? undefined : Number(ph.value); changed(); refresh(); };
  const grid = el('div', 'chan-af-grid');
  grid.append(field(t('Hit when the judge is at least this sure'), thWrap), field(t('Judgments per hour, at most'), ph));
  box.appendChild(grid);
  const cost = noteEl(t('Cost: estimating…'));
  cost.classList.add('chan-dec-cost');
  const off = el('div', 'chan-dec-plugin');
  box.append(off, cost);   // 主开发 r10036 (3): the door's line BEFORE the cost line — a cost sentence that lands and wraps moves nothing above the door
  let row = null, est = null;
  function refresh() {
    const route = F.isRouteRule(rule);
    paintRoadChip(chip, judgedRoadOf(row, route ? 'routing' : 'rule'));
    // 主开发 r10034 (2): PATCH IN PLACE — this refresh runs at every estimate landing, and a person's press on the Open Plugins door
    // must not be lost to a door rebuilt under it: the off line (and its door) is built again only when its words change
    const why = decisionOffWhy(row, route), offKey = why ? why + (row && row.missing ? '' : '\n+door') : '';
    if (off.dataset.offKey !== offKey) {
      off.dataset.offKey = offKey;
      off.textContent = '';
      if (why) {
        const line = noteEl(why, true);
        line.classList.add('chan-dec-off');
        if (!(row && row.missing)) {
          const open = btn(t('Open Plugins'), null, 'chan-dec-open');
          open.onclick = () => { const a = globalThis.app; if (a && typeof a.openPluginsDialog === 'function') a.openPluginsDialog(); };
          line.append(' ', open);
        }
        off.appendChild(line);
      }
    }
    const perDay = est ? (est.decision ? est.decision.judgedPerDay : est.totalPerDay) : null;
    if (perDay === null || perDay === undefined) { cost.textContent = t('Cost: estimating…'); cost.classList.remove('chan-warn'); return; }
    const d = (row && row.decision) || {};
    const provider = DM.PROVIDERS.includes(d.provider) ? d.provider : DM.PROVIDERS[0];
    const budgetCents = Number.isFinite(Number(d.dailyBudgetCents)) ? Number(d.dailyBudgetCents) : DM.DAILY_BUDGET_CENTS_DEFAULT;
    const c = F.decisionCost({ recordsPerDay: perDay, perHour: F.decisionPerHour(rule), tokensPerCall: DM.inputPlan(route ? 'routing' : 'rule').ceiling, pricePerMtok: DM.PRICE_PER_MTOK_USD[provider], budgetCents });
    const p = { n: c.judgmentsPerDay, usd: usdText(c.usdPerDay), budget: usdText(c.budgetUsd) };
    cost.textContent = [c.within ? t('≈ {n} judgments/day ≈ {usd} at the current price — within your {budget} daily budget.', p) : t('≈ {n} judgments/day ≈ {usd} at the current price — over your {budget} daily budget: judging stops for the day when it is spent.', p),
      c.capped ? t('(the hourly limit holds it there)') : '', t('How often it hits is known only once it runs.')].filter(Boolean).join(' ');
    cost.classList.toggle('chan-warn', !c.within);
  }
  decisionPluginRow().then((r) => { row = r; refresh(); });
  drawOpts();
  return { el: box, onEstimate(e) { est = e || null; refresh(); } };
}

// lane dm-reply-infers (B-6b4b, owner 2026-10-20): THE REPLY RULE'S JUDGED ROAD — opt-in per rule (default off, `infer`): a
// plain message after this agent's own (no quote, no thread), inside the reply-judging window (Settings › Channels), is
// judged ONCE by the LLM plugin; a yes notifies like a quote does. The plugin off / no key / its Rules switch off is SAID on
// the row with the way to the Plugins card (the decision row's rule) — the marker road works either way.
function inferOffWhy(row) {
  if (!row) return null;
  if (row.missing) return t('The LLM plugin is not available on this server — plain replies are not judged (quotes and thread replies still notify).');
  if (!row.enabled) return t('The LLM plugin is off — plain replies are not judged until you turn it on (quotes and thread replies still notify).');
  if (!row.configured) return t('The LLM plugin has no key yet — plain replies are not judged until you add one on the Language model card (Integrations & keys).');
  if (((row.decision && row.decision.features) || {}).rules !== true) return t('The LLM plugin\'s switch “Notification rules can use a sentence as the condition” is off — plain replies are not judged until you turn it on.');
  return null;
}
function inferBlock(rule, { changed }) {
  const box = el('div', 'chan-af-infer');
  const lab = el('label', 'dialog-check-row chan-af-infer-on');   // the dialog's checkbox row (out-ranks `.dialog-body label`'s column)
  const tick = el('input'); tick.type = 'checkbox'; tick.checked = rule.infer === true; tick.className = 'chan-af-infer-tick';
  lab.append(tick, el('span', '', t('Also judge plain replies (LLM plugin)')));
  // lane ui-needs-a-button pick 5: «how long after» is ONE row of Settings — its door on the line (the editor holds no app: the page's)
  const note = needLine({ words: t('A message with no quote and no thread that arrives after this agent\'s own message is judged once: is it an answer to it? A yes notifies like a quote does; each judgment is one call within the plugin\'s daily budget.'), tone: 'info', cls: 'chan-flow-note',
    doors: [settingsDoor(typeof window !== 'undefined' ? window.app : null, 'channels.replyInferHours', { label: t('How long after…'), kind: 'secondary' })] });
  note.classList.add('chan-af-infer-note');
  const off = el('div', 'chan-dec-plugin');
  const chip = el('span', 'chan-chip chan-road-chip'); chip.hidden = true;   // lane judged-watch-state: the road's state while ticked
  box.append(lab, chip, note, off);
  let row = null;
  function refresh() {
    note.hidden = !tick.checked;
    paintRoadChip(chip, tick.checked ? judgedRoadOf(row, 'reply-infer') : null);
    off.textContent = '';
    const why = tick.checked ? inferOffWhy(row) : null;
    if (!why) return;
    const line = noteEl(why, true);
    line.classList.add('chan-dec-off');
    if (!row.missing) {
      const open = btn(t('Open Plugins'), null, 'chan-dec-open');
      open.onclick = () => { const a = globalThis.app; if (a && typeof a.openPluginsDialog === 'function') a.openPluginsDialog(); };
      line.append(' ', open);
    }
    off.appendChild(line);
  }
  tick.onchange = () => { if (tick.checked) rule.infer = true; else delete rule.infer; changed(); refresh(); };
  decisionPluginRow().then((r) => { row = r; refresh(); });
  refresh();
  return { el: box };
}

function watcherRow(host, { w = null, f = null, st, principals, onAnyChange, onRemove }) {
  const seq = ++cardSeq;
  const box = el('div', 'chan-watch-row');
  const q = (text) => el('div', 'chan-q', text);
  // ── ① WHO ──
  const head = el('div', 'chan-watch-head');
  let key = w ? pkOf(w.principal) : '';
  let usedNow = new Set();
  // ALL AGENTS here is a principal that HOLDS ACCESS (a notification needs it): the roster carries its row — drawn first,
  // its hint the money sentence (every running conversation gets a billed turn on each hit)
  // row B-88d0: the one a stored row names is drawn BY ITS NAME where it is no principal here now either (its Task Group covers it no more, or it does not run); a Save keeps it as it came (row B-88b4)
  const itsOwn = w && w.principal && !principals.some((p) => p.value === key) ? { value: key, label: principalText(w.principal), kind: w.principal.kind, id: w.principal.id, name: w.principal.name || null, authority: null } : null;
  const whoOf = (k) => principals.find((x) => x.value === k) || (itsOwn && itsOwn.value === k ? itsOwn : undefined);
  const whoItems = () => [...principals, ...(itsOwn ? [itsOwn] : [])].filter((p) => !(usedNow.has(p.value) && p.value !== key)).map((p) => (p.kind === 'everyone'
    ? { key: p.value, kind: 'everyone', id: '*', name: t('All agents'), groupIds: [], groupNames: [], hint: t('every running conversation gets a billed turn on each hit') }
    : { key: p.value, kind: p.kind === 'group' ? 'group' : 'agent', id: p.id, name: p.name || p.label, groupIds: [], groupNames: [], hint: p === itsOwn ? '' : accessAuthorityText(p.authority) }));
  const whoOnlyWas = !!(w && w.principal && w.principal.kind === 'group' && w.principal.only === true);   // the chain's cure (C): the watcher's «仅本组»
  const whoPick = principalPicker({ items: whoItems, compact: true, selected: key ? [key] : [], only: { keys: whoOnlyWas ? [key] : [] }, placeholder: t('Who gets woken?'), label: t('Who gets woken?'), everyone: 'roster', onChange: (keys) => { key = keys[0] || ''; authLine(); changed(); } });
  whoPick.el.classList.add('chan-watch-who');
  const rm = document.createElement('button');
  rm.type = 'button'; rm.className = 'icon-btn chan-af-rm'; rm.title = t('Remove this notification'); rm.setAttribute('aria-label', t('Remove this notification'));
  rm.appendChild(icon('close', 12));
  rm.onclick = () => onRemove();
  head.append(whoPick.el, rm);
  // row B-88d0: listed, and no wake reaches it — the Task Group it came by does not cover it now (the server's word, `viaGone`); row B-88b4: or the access itself leaves it out (`leftOut`)
  const goneNote = w && w.viaGone ? noteEl(w.leftOut ? t('Not woken now — it is left out of the access here (Grant access…).') : t('Not woken now — it was added through a Task Group that no longer covers it.'), true) : null;
  box.append(q(t('Who gets woken?')), head, ...(goneNote ? [goneNote] : []));
  const authNote = noteEl('');
  const notWoken = () => !!goneNote && key === pkOf(w.principal);
  const authLine = () => { const p = whoOf(key); authNote.textContent = p && p !== itsOwn ? t('Authority comes from its access: {authority}', { authority: accessAuthorityText(p.authority) }) : ''; if (goneNote) goneNote.style.display = notWoken() ? '' : 'none'; };
  let whoSig = null;
  const setWho = (usedByOthers) => {
    // re-read the picker's rows only when what they offer changed (the picker patches its rows in place —
    // an estimate landing never closes the list the person has open)
    const sig = `${key}|${[...usedByOthers].sort().join(',')}`;
    if (sig === whoSig) return;
    whoSig = sig;
    usedNow = usedByOthers;
    if (!key) { const free = principals.find((p) => !usedByOthers.has(p.value)); if (free) key = free.value; }
    whoPick.setSelected(key ? [key] : []);
    whoPick.refresh();
    authLine();
    syncShape();   // the preview names who was just chosen (setWho runs after the card is built)
  };
  /** A radio row: `label.dialog-check-row` (the house row — box · words · an inline field) */
  const radio = (group, value, words, checked, extra = null) => {
    const lab = el('label', 'dialog-check-row chan-radio-row');
    const inp = document.createElement('input');
    inp.type = 'radio'; inp.name = `${group}-${seq}`; inp.value = value; inp.checked = !!checked;
    lab.append(inp, el('span', 'chan-radio-words', words));
    if (extra) lab.appendChild(extra);
    return { lab, inp };
  };
  /** A radio row whose words hold a FIELD where the sentence has its placeholder — ONE key per language, the
   *  field set where that language puts the number (en "A digest every [30] minutes", zh "每 [30] 分钟一份摘要") */
  const radioWith = (group, value, words, checked, field) => {
    const [before, after] = String(words('\u0000')).split('\u0000');
    const r = radio(group, value, (before || '').trim(), checked);
    if (!(before || '').trim()) r.lab.querySelector('.chan-radio-words').remove();
    r.lab.appendChild(field);
    if ((after || '').trim()) r.lab.appendChild(el('span', 'chan-radio-words', after.trim()));
    return r;
  };
  // ── ② ON WHICH MESSAGES ──
  const selfName = st.selfName || '';
  // the stored watcher AS ANSWERS (PURE — the same function the round-trip gate walks)
  const a0 = notifyAnswers(w ? { ...w, filter: f } : null);
  const mention0 = a0.mention || null;
  const what0 = a0.what;
  // a filtered watcher whose rule the store no longer holds (a damaged store — the engine wakes nobody on it, fail
  // closed): SAID, not blamed on the person's input (verify round 3)
  const lostRule = !!(w && w.mode === 'filtered' && w.filterId && !f);
  const mentionInp = textInput(mention0 || selfName, t('name'));
  mentionInp.classList.add('chan-radio-field');
  const wAll = radio('what', 'all', t('Every message'), what0 === 'all');
  const wRule = radio('what', 'rule', t('Only messages matching a rule…'), what0 === 'rule');
  const wMen = radioWith('what', 'mention', (x) => t('Only when {name} is mentioned', { name: x }), what0 === 'mention', mentionInp);
  box.append(q(t('On which messages?')));
  if (lostRule) box.appendChild(noteEl(t('This notification\'s rule is missing from the store — nobody is woken by it until you pick the messages again.'), true));
  box.append(wAll.lab, wRule.lab);
  // THE FILTER (folded under "Only messages matching a rule…")
  const rulesBox = el('div', 'chan-af-rules');
  const matchRow = el('div', 'chan-af-row');
  matchRow.appendChild(el('span', 'chan-af-inline', t('Match')));
  const matchSel = selectBox([{ value: 'any', label: t('any rule') }, { value: 'every', label: t('every rule') }], (f && f.match) || 'any');
  matchRow.appendChild(matchSel);
  rulesBox.appendChild(matchRow);
  const rulesList = el('div', 'chan-af-list');
  rulesBox.appendChild(rulesList);
  const addRule = btn(t('Add rule'), null, 'chan-af-add');
  addRule.prepend(icon('plus', 11));
  rulesBox.appendChild(addRule);
  box.append(rulesBox, wMen.lab);
  const rules = (what0 === 'rule' && f && Array.isArray(f.rules) ? f.rules : []).map((r) => ({ ...r, ...(Array.isArray(r.choices) ? { choices: r.choices.map((o) => ({ ...o })) } : {}) }));
  const decisionRows = new Set();   // lane decision-rule: each decision row's cost line follows the live estimate
  let decisionEst = null;
  const problemWords = (v) => F.filterProblemText(v, { t, ruleLabel: (k) => RULE_LABELS()[k] || PATTERN_LABELS()[k] || k });
  function ruleRow(rule, idx) {
    const row = el('div', 'chan-af-rule');
    const kindSel = selectBox(F.RULE_KINDS.map((k) => ({ value: k, label: RULE_LABELS()[k] || k })), rule.kind);
    kindSel.title = t('Rule kind');
    kindSel.onchange = () => { rules[idx] = freshRule(kindSel.value); drawRules(); changed(); };
    row.appendChild(kindSel);
    const fields = el('span', 'chan-af-fields');
    const bind = (inp, k, transform = (v) => v) => { inp.oninput = () => { rule[k] = transform(inp.value); changed(); }; fields.appendChild(inp); };
    switch (rule.kind) {
      case 'mention': bind(textInput(rule.value, t('name or id')), 'value'); break;
      case 'keyword': case 'not-contains': case 'subject': case 'from-address': bind(textInput(rule.value, t('text')), 'value'); break;
      case 'regex': bind(textInput(rule.value, t('regular expression, e.g. invoice\\s*#?\\d+')), 'value'); break;
      case 'sender-in-group': bind(textInput(Array.isArray(rule.members) ? rule.members.join(', ') : (rule.value || ''), t('ids or names, comma-separated')), 'members', (v) => v.split(',').map((x) => x.trim()).filter(Boolean)); break;
      case 'has-attachment': case 'reply-to-mine': case 'in-thread-with-me': break;
      case 'reply-to-sent': fields.appendChild(noteEl(t('Set this on a group to cover each of its agents for their own sends — a reply notifies only the agent whose message it answers.'))); row._extra = inferBlock(rule, { changed }).el; break;   // + the judged road (lane dm-reply-infers)
      case 'time-window': {   // r5409: both minutes inside; the same time twice is the whole day — said in words under the two times
        const words = noteEl(F.windowWords(rule, t));
        const say = () => { words.textContent = F.windowWords(rule, t); words.hidden = !words.textContent; };
        const tw = (inp, k) => { inp.oninput = () => { rule[k] = inp.value; say(); changed(); }; fields.appendChild(inp); };
        tw(textInput(rule.from || '09:00', 'HH:MM'), 'from'); tw(textInput(rule.to || '18:00', 'HH:MM'), 'to');
        say(); fields.appendChild(words);
        break;
      }
      case 'fact': bind(textInput(rule.key, t('key, e.g. event')), 'key', (v) => v.trim()); bind(textInput(rule.value, t('value, e.g. deploy.failed')), 'value'); break;
      case 'decision': { const d = decisionBlock(rule, { principals, changed }); row._extra = d.el; decisionRows.add(d); if (decisionEst) d.onEstimate(decisionEst); break; }   // lane decision-rule
      default: break;
    }
    if (fields.childNodes.length) row.appendChild(fields); else row.classList.add('chan-af-rule-nofield');
    const rmR = document.createElement('button');
    rmR.type = 'button'; rmR.className = 'icon-btn chan-af-rm'; rmR.title = t('Remove'); rmR.setAttribute('aria-label', t('Remove'));
    rmR.appendChild(icon('close', 12));
    rmR.onclick = () => { rules.splice(idx, 1); drawRules(); changed(); };
    row.appendChild(rmR);
    // lane notify-rules-r2: a keyword / regex rule previews the newest ≤ 10 stored messages it matches, as it is typed
    if ((rule.kind === 'keyword' || rule.kind === 'regex') && typeof st.preview === 'function') row._preview = rulePreview(st, rule, row);
    return row;
  }
  function drawRules() {
    rulesList.textContent = '';
    decisionRows.clear();
    if (!rules.length) rulesList.appendChild(noteEl(t('No rules yet — add one below. With no rule nothing matches (a wake is money, so the filter fails closed).')));
    rules.forEach((r, i) => { const row = ruleRow(r, i); rulesList.appendChild(row); if (row._extra) rulesList.appendChild(row._extra); if (row._preview) rulesList.appendChild(row._preview.el); });
  }
  addRule.onclick = () => { rules.push(freshRule('keyword')); drawRules(); changed(); const last = [...rulesList.querySelectorAll('.chan-af-rule')].pop(); const inp = last && last.querySelector('input'); if (inp) inp.focus(); };
  drawRules();
  const whatNow = () => (wRule.inp.checked ? 'rule' : wMen.inp.checked ? 'mention' : 'all');
  // ── ② b WHEN (lane channel-agent-watch W5, the owner 2026-10-01: "notify配置的时候也不能调整是下一回合还是立刻唤醒") ──
  // next turn = free (the news rides the agent's next turn); wake now = a billed turn under the cap below. A row saved
  // before the choice existed reads (and is shown as) wake — what it always did; a NEW row starts at next turn.
  const when0 = w ? F.deliveryModeOf(w) : 'next-turn';
  const wNext = radio('when', 'next-turn', t('On its next turn (free)'), when0 === 'next-turn');
  const wWake = radio('when', 'wake', t('Wake it now (a billed turn)'), when0 === 'wake');
  if (w && F.watchOriginOf(w) === 'agent') box.appendChild(noteEl(t('Set by the agent — it asked to be told about this. Remove it here if you do not want that.')));
  box.append(q(t('When is it told?')), wNext.lab, wWake.lab);
  const whenNow = () => (wWake.inp.checked ? 'wake' : 'next-turn');
  // ── ③ HOW OFTEN AT MOST ──
  const cap0 = a0.cap;
  // lane webhook-l2-ui (design-webhook §6): on a conversation with a wake budget a NEW notification starts as a digest —
  // a wake every time is chosen on purpose, with the budget line in sight
  const how0 = !w && st.wakeBudget ? 'digest' : a0.how;
  const digestMin = numberInput(how0 === 'digest' ? a0.digestMinutes : F.DEFAULT_DIGEST_MINUTES, { min: F.MIN_DIGEST_MINUTES, max: F.MAX_DIGEST_MINUTES, step: 5 });
  digestMin.classList.add('chan-radio-field');
  const capInp = numberInput(cap0, { min: 0, max: F.MAX_DAILY_WAKE_CAP, step: 1 });
  capInp.classList.add('chan-radio-field');
  const hNow = radio('how', 'now', t('Right away, every time'), how0 === 'now');
  const hDig = radioWith('how', 'digest', (x) => t('A digest every {n} minutes', { n: x }), how0 === 'digest', digestMin);
  // THE CAP IS ITS OWN LINE under both answers (it bounds a digest as it bounds a wake) — the same words, the
  // field where the language puts the number, ALWAYS editable
  const capRow = el('label', 'dialog-check-row chan-radio-row chan-cap-row');
  {
    const [before, after] = String(st.kind === 'conversation' ? t('At most {n} times a day', { n: '\u0000' }) : t('At most {n} times a day, for all of them together', { n: '\u0000' })).split('\u0000');
    if ((before || '').trim()) capRow.appendChild(el('span', 'chan-radio-words', before.trim()));
    capRow.appendChild(capInp);
    if ((after || '').trim()) capRow.appendChild(el('span', 'chan-radio-words', after.trim()));
  }
  const digestClamp = noteEl('', true);
  digestClamp.dataset.clamp = 'digest';
  const capClamp = noteEl('', true);
  capClamp.dataset.clamp = 'cap';
  box.append(q(t('How often at most?')), hNow.lab, hDig.lab, digestClamp, capRow, capClamp);
  if (st.wakeBudget) {
    const bl = noteEl(`${budgetText(st.conv.id, st.wakeBudget)} — ${t('a digest by default here; every wake is a billed turn and the path holds the rest until the next hour')}`, !!st.wakeBudget.spent);
    bl.dataset.whBudgetRow = '1';
    box.appendChild(bl);
  }
  if (st.kind !== 'conversation') box.appendChild(noteEl(t('One digest per window for ALL the conversations this covers — never one per conversation.')));
  const howNow = () => (hDig.inp.checked ? 'digest' : 'now');
  // ── ESTIMATE (live) + the authority its access carries ──
  const est = el('div', 'chan-af-stat chan-flow-status', t('Estimating…'));
  const estHint = el('div', 'chan-af-stat-hint', '');
  box.append(est, estHint, authNote);
  // ── THE PREVIEW: the whole notification said back ──
  const preview = el('div', 'chan-notify-preview');
  preview.setAttribute('aria-live', 'polite');
  box.appendChild(preview);
  const state = { lastEstimate: null, expected: 0 };
  let estTimer = null;
  // CLAMPED VISIBLY (the hotfix's finding: 9999 silently read as 1440)
  const clampOf = (inp, min, max) => { const n = Number(inp.value); if (!Number.isFinite(n) || inp.value === '') return { value: null, note: '' }; if (n > max) return { value: max, note: clampNoteText(max, 'max') }; if (n < min) return { value: min, note: clampNoteText(min, 'min') }; return { value: Math.round(n), note: '' }; };
  const currentFilter = () => {
    const wn = whatNow();
    // the stored filter's NAME rides through (verify round 3: every save wrote `name: null` over it)
    if (wn === 'rule') return { ...(f && f.name ? { name: f.name } : {}), match: matchSel.value, rules: rules.map((r) => ({ ...r })) };
    if (wn === 'mention') return { match: 'any', rules: [{ kind: 'mention', value: mentionInp.value.trim() }] };
    return null;
  };
  /** The watcher as the dialog holds it right now (the wire's shape). */
  const current = () => {
    const p = whoOf(key);
    const d = clampOf(digestMin, F.MIN_DIGEST_MINUTES, F.MAX_DIGEST_MINUTES);
    const c = clampOf(capInp, 0, F.MAX_DAILY_WAKE_CAP);
    const wn = whatNow();
    // the answers → the watcher through the ONE PURE mapping (the clamped numbers; an empty field = the default)
    return watcherOfAnswers(
      { what: wn, mention: mentionInp.value, how: howNow(), digestMinutes: d.value, cap: c.value },
      { principal: p ? { kind: p.kind, id: p.id, name: p.name || (p.label || null) } : null, ruleFilter: wn === 'rule' ? currentFilter() : null, stored: w },
    );
  };
  const syncShape = () => {
    rulesBox.style.display = whatNow() === 'rule' ? '' : 'none';
    mentionInp.disabled = whatNow() !== 'mention';
    digestMin.disabled = howNow() !== 'digest';
    const d = clampOf(digestMin, F.MIN_DIGEST_MINUTES, F.MAX_DIGEST_MINUTES);
    digestClamp.textContent = howNow() === 'digest' ? d.note : '';
    digestClamp.style.display = digestClamp.textContent ? '' : 'none';
    const c = clampOf(capInp, 0, F.MAX_DAILY_WAKE_CAP);
    capClamp.textContent = c.note;
    capClamp.style.display = capClamp.textContent ? '' : 'none';
    preview.textContent = notifySentence(current(), t, { scope: st.kind });
    for (const n of [preview, est, estHint]) n.style.display = notWoken() ? 'none' : '';   // «… will be woken», and how often, is not said of one no wake reaches
  };
  function changed() { syncShape(); onAnyChange(); reestimate(); }
  function reestimate() {
    if (estTimer) clearTimeout(estTimer);
    estTimer = setTimeout(async () => {
      estTimer = null;
      const filter = currentFilter();
      if (filter) { const v = F.validateFilter(filter); if (!v.ok) { est.className = 'chan-af-stat chan-flow-status chan-warn'; est.textContent = t('Filter is incomplete: {why}', { why: problemWords(v) }); estHint.textContent = ''; state.lastEstimate = null; onAnyChange(); return; } }
      const cur = current();
      const r = await st.estimate(filter, { notify: cur.notify, digestMinutes: cur.digestMinutes, dailyWakeCap: cur.dailyWakeCap }, cur.principal ? { kind: cur.principal.kind, id: cur.principal.id } : null);
      if (!r || r.error) { est.className = 'chan-af-stat chan-flow-status chan-warn'; est.textContent = (r && r.error) || t('Estimate failed'); estHint.textContent = ''; state.lastEstimate = null; onAnyChange(); return; }
      state.lastEstimate = r.estimate;
      decisionEst = r.estimate;
      for (const d of decisionRows) d.onEstimate(r.estimate);
      est.className = 'chan-af-stat chan-flow-status';
      est.textContent = r.stat;
      estHint.textContent = r.hint || '';
      onAnyChange();
    }, 250);
  }
  for (const r of [wAll, wRule, wMen, hNow, hDig]) r.inp.onchange = () => changed();
  matchSel.onchange = () => changed();
  mentionInp.oninput = () => changed();
  digestMin.oninput = () => changed();
  capInp.oninput = () => changed();
  host.appendChild(box);
  syncShape();
  reestimate();
  return {
    box,
    key: () => key,
    // lane dialog-unsaved-guard: the notification as the dialog holds it (no estimate, nothing clamped back) — Notify…
    // compares it with what it drew
    sig: () => JSON.stringify({ key, when: whenNow(), cur: current() }),
    setWho,
    expected() {
      if (notWoken()) return null;   // no part of the day's total
      const e = state.lastEstimate;
      const cur = current();
      return { notify: cur.notify, digestMinutes: cur.digestMinutes, matchedPerDay: e ? e.matchedPerDay : 0, dailyWakeCap: cur.dailyWakeCap, principal: cur.principal || null };
    },
    read() {
      const p = whoOf(key);
      if (!p) return { error: t('Pick who gets woken.') };
      // THE WIRE IS THE PURE MAPPING'S ANSWER (`current()` = watcherOfAnswers) — its filter too
      const cur = current();
      const filter = cur.filter || null;
      if (filter) { const v = F.validateFilter(filter); if (!v.ok) return { error: t('Filter is incomplete: {why}', { why: problemWords(v) }) }; }
      const d = clampOf(digestMin, F.MIN_DIGEST_MINUTES, F.MAX_DIGEST_MINUTES);
      const c = clampOf(capInp, 0, F.MAX_DAILY_WAKE_CAP);
      if (d.value !== null) digestMin.value = String(d.value);
      if (c.value !== null) capInp.value = String(c.value);
      const swW = typeof whoPick.onlyKeys === 'function' ? whoPick.onlyKeys() : null;   // a switch it cannot read says nothing (kept)
      const wOnly = p.kind === 'group' && Array.isArray(swW) ? (swW.includes(key) ? { only: true } : whoOnlyWas && w && pkOf(w.principal) === key ? { only: false } : {}) : {};   // the chain's cure (C)
      return { watcher: { principal: { kind: p.kind, id: p.id, name: p.name, ...wOnly }, delivery: whenNow(), ...(w && F.watchOriginOf(w) === 'agent' ? { origin: 'agent' } : {}), mode: cur.mode, notify: cur.notify, digestMinutes: cur.digestMinutes, dailyWakeCap: cur.dailyWakeCap, receiptWake: cur.receiptWake, ...(filter ? { filter } : {}), estimateAtSet: state.lastEstimate }, clamped: !!((howNow() === 'digest' && d.note) || c.note) };
    },
  };
}

/**
 * NOTIFY… — the SECOND operation. Its picker offers ONLY the principals that
 * hold access at this grain; with none it says so and points at Grant
 * access…. One row per watcher; Add / Remove; the total sums each row's own
 * ceiling (every watcher has its own cap). Save writes the grain's whole
 * watchers list — nobody listed = nobody is woken.
 */
/**
 * THE RULE PREVIEW under one keyword / regex rule row (lane notify-rules-r2): judged here first (a refused regex says
 * why under the box and asks nothing), then — 300 ms after the last keystroke, one request in flight, the last one
 * wins — the grain's preview route lists the newest ≤ 10 stored messages it matches: sender · time · the line with
 * the match marked (textContent + a <mark>, never markup from a message) and "showing n of N".
 */
function rulePreview(st, rule, row) {
  const box = el('div', 'chan-rule-preview');
  let timer = null, seq = 0;
  const say = (text, warn = false) => { box.textContent = ''; if (text) box.appendChild(noteEl(text, warn)); };
  const run = async () => {
    const my = ++seq;
    const v = F.validateRule(rule);
    if (!v.ok) { say(rule.value ? F.filterProblemText(v, { t, ruleLabel: (k) => RULE_LABELS()[k] || k }) : '', !!rule.value); box.dataset.state = rule.value ? 'refused' : 'empty'; return; }
    box.dataset.state = 'loading';
    const r = await st.preview(v.rule);
    if (my !== seq) return;
    if (!r || r.error) { say(r && r.why ? F.filterProblemText({ ok: false, code: r.why, error: r.error, piece: r.piece, max: r.max, kind: r.rule }, { t, ruleLabel: (k) => RULE_LABELS()[k] || k }) : routeErrorText(r || { error: t('Preview failed') }), true); box.dataset.state = 'refused'; return; }
    box.textContent = '';
    box.dataset.state = 'ready';
    box.dataset.shown = String(r.shown);
    box.dataset.matched = String(r.matched);
    if (!r.hits.length) { say(t('No stored message matches yet.')); box.dataset.state = 'ready'; return; }
    box.appendChild(el('div', 'chan-rule-preview-head', t('Matching messages stored here, newest first — showing {n} of {total}', { n: r.shown, total: r.matched })));
    const list = el('ul', 'chan-rule-preview-list');
    for (const h of r.hits) {
      const li = el('li', 'chan-rule-preview-hit');
      const who = [h.author, st.kind === 'conversation' ? null : h.title, h.at ? when(h.at) : null].filter(Boolean).join(' · ');
      li.appendChild(el('div', 'chan-rule-preview-who', who));
      const line = el('div', 'chan-rule-preview-line');
      const mark = document.createElement('mark');
      mark.textContent = h.match;
      line.append(document.createTextNode(h.before), mark, document.createTextNode(h.after));
      li.appendChild(line);
      list.appendChild(li);
    }
    box.appendChild(list);
  };
  const kick = () => { clearTimeout(timer); timer = setTimeout(() => { run().catch(() => say(t('Preview failed'), true)); }, 300); };
  const inp = row.querySelector('input');
  if (inp) inp.addEventListener('input', kick);
  if (rule.value) kick();
  return { el: box };
}

/** `over` (B-574d): the form after whose Save a half stands: { own: [{key, w}] = the notifications it had changed or added, gone: [keys it had removed], read, sent, mine = whom it left out, as it had read it, as that Save sent it and as it held it }. They are kept, over what stands now */
export async function showNotifyDialog(app, target, { over = null, stands: fresh = null } = {}) {   // fresh: the grain as it was just read (row B-3bb4)
  const st = fresh || await grainState(target);
  if (!st) return;
  // lane dialog-unsaved-guard (B-bc31 — the owner ticked «Also judge plain replies» and closed with ✕: the tick vanished
  // without a word): ✕ / Esc / the backdrop with a notification changed asks Save / Discard / Keep editing
  let dirtyNow = () => false;
  let saveNow = async () => true;
  // not the subject: over — the form before this one, of the same grain, a Save of which a half stands: it is closed by then, and what was changed in it is laid over what stands
  // not the subject: fresh — the same grain as the form before this one read it: with it nothing is awaited between that form's close and this one
  const { body, close, leave, raised, live } = createModalShell({ id: 'chan-notify-dialog', key: grainKeyOf(target), title: grainTitle(st, 'notify'), dialogClass: 'chan-dialog chan-assign chan-notify', escapeToClose: true,
    unsaved: { isDirty: () => dirtyNow(), save: () => saveNow() }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  const principals = st.access.map((r) => ({ value: pkOf(r.principal), label: principalText(r.principal), kind: r.principal.kind, id: r.principal.id, name: r.principal.name || null, authority: r.authority }));
  for (const r of st.eligibleAbove || []) if (r && r.principal && !principals.some((x) => x.value === pkOf(r.principal))) principals.push({ value: pkOf(r.principal), label: `${principalText(r.principal)} ${r.via === 'pattern' ? t('(rule)') : r.via === 'grant' ? t('(approved request)') : t('(account)')}`, kind: r.principal.kind, id: r.principal.id, name: r.principal.name || null, authority: null });
  // lane notify-rules-r2 (owner inc-muxt96t5-pk42): a group that holds access reaches its MEMBER SESSIONS — each is
  // offered as itself (its own row, cap and ledger); the server re-judges the membership at save and on every wake
  // B-1e96: a member session is offered when the SAVE would admit it — F.memberVia over the same keys, rows and «除了» the
  // save's validateWatchers reads (its own group's row, or a parent's row that is not «仅本组», each row's «除了» applied), with
  // the facts the server hands it (membersNow: own groups + their ancestors — read from the sidebar's copy, whose `ancestors`
  // is the store's own walk, never a second one)
  const memberOf = new Map();
  const groupsCopy = (app && app.sidebar && Array.isArray(app.sidebar._tasks)) ? app.sidebar._tasks : [];
  const groupById = new Map(groupsCopy.filter((x) => x && x.id).map((x) => [String(x.id), x]));
  const ancestorsOfGroup = (id) => { const x = groupById.get(String(id)); return x && Array.isArray(x.ancestors) ? x.ancestors.map(String) : []; };
  const titleOf = (id) => { const x = groupById.get(String(id)); return (x && (x.title || x.name)) || String(id); };
  // B-fbd6 item 5: the offer is F.memberOffer's — the ONE function its leg holds to what the save admits
  const offered = F.memberOffer({ access: st.access, eligibleAbove: st.eligibleAbove || [], except: st.except || [], roster: rosterFromApp(app, { groups: false }), ancestorsOf: ancestorsOfGroup, taken: principals.map((x) => x.value) });
  for (const o of offered) {
    const g = principals.find((x) => x.kind === 'group' && String(x.id) === o.via) || { name: null, authority: null };
    const gName = g.name || titleOf(o.via);
    const label = o.child ? t('Agent · {name} (in {group}, under {parent})', { name: o.name, group: titleOf(o.child), parent: gName }) : t('Agent · {name} (in {group})', { name: o.name, group: gName });
    principals.push({ value: o.key, label, kind: 'agent', id: o.id, name: o.name, authority: g.authority, via: o.via, groupIds: o.groups, inherited: o.inherited });
    memberOf.set(o.via, gName);
  }
  if (!principals.length) {
    const empty = el('div', 'chan-notify-empty');
    empty.appendChild(noteEl(t('Grant access first — use "Grant access…". Only an agent or group with access here can be notified.')));
    const go = btn(t('Grant access…'), () => { close(); showGrantAccessDialog(app, target); }, 'mounts-btn-primary');
    go.dataset.grantAccess = '1';
    empty.appendChild(go);
    body.appendChild(empty);
    const actions = el('div', 'chan-flow-actions');
    actions.appendChild(btn(t('Cancel'), close));
    body.appendChild(actions);
    return;
  }
  body.appendChild(noteEl(t('Who is woken when new messages arrive here, and on what. Only the agents and groups with access are listed; nobody listed = nobody is woken.')));
  if (st.kind === 'conversation' && st.inherited.length) body.appendChild(noteEl(t('Also notified here through the account or a rule: {list}. A notification saved here replaces that agent\'s own for this conversation only.', { list: st.inherited.map(notifiedName).join(', ') })));
  if (st.latencyNote) body.appendChild(noteEl(st.latencyNote));
  if (principals.some((p) => p.kind === 'group')) body.appendChild(noteEl(t('A group wakes one of its live sessions in turn (round-robin).')));
  if (memberOf.size) body.appendChild(noteEl(t('Sessions of {groups} inherit its access — pick one to wake it as itself, under its own daily cap.', { groups: [...memberOf.values()].join(', ') })));
  if (principals.some((p) => p.kind === 'everyone')) body.appendChild(noteEl(t('All agents wakes every running conversation — a billed turn for each, each under its own daily cap.'), true));
  const lw = st.stats && st.stats.lastWake;
  if (lw) body.appendChild(noteEl(lw.ok
    ? (lw.whys ? t('Last wake: {n} message(s) delivered via {lane} — {why}', { n: lw.n, lane: chanCaps.deliveryLaneText(lw.lane || 'message', { t }), why: lw.whys.map((w) => wakeWhyText(w)).join(', ') }) : t('Last wake: {n} message(s) delivered via {lane}', { n: lw.n, lane: chanCaps.deliveryLaneText(lw.lane || 'message', { t }) }))   // no rule to name: it is told of every message, or by a digest
    : lw.waits ? t('Last wake waits and goes by itself: {why}', { why: chanCaps.wakeRefusalText(lw.refused, { t }) || lw.why || '' })
    : t('Last wake was held or stashed: {why}', { why: chanCaps.wakeRefusalText(lw.refused, { t }) || lw.why || '' }), !lw.ok && !lw.waits));
  if (st.stats && st.stats.pending) body.appendChild(noteEl(t('{n} matched message(s) are waiting for the next window or turn', { n: st.stats.pending })));
  const list = el('div', 'chan-watch-list');
  body.appendChild(list);
  const rows = [];
  // «除了» (lane grants-unify): with a Task Group or All agents notified, ONE folded exception row leaves members OUT of
  // this grain's notifications — never woken (never billed) through that row; THE picker's own row over the notified
  // principals (its main list hidden — the rows above pick them)
  const exPick = rowToPick({ to: [], except: st.watchExcept || [] }, rosterFromApp(app), { everyoneKey: EVERYONE_KEY, notRunning: t('not live now'), ...goneGroupWords(app) });
  const outNow = { selected: st.watchers.map((w) => pkOf(w.principal)), except: exPick.except, only: [] }, outs = over ? seenAgain(over.read, [over.sent], over.mine, outNow) : null;
  const exExtra = [...exPick.extra, ...(outs ? rowsAtRest(over.mine.known, { selected: [], except: outs.except }, [...exPick.extra, ...rosterFromApp(app)], t('not live now')) : [])];
  const exPicker = principalPicker({ items: () => rosterFromApp(app), app, multi: true, selected: [], cls: 'pp-except-only', label: t('Who gets woken?'), everyone: { key: EVERYONE_KEY },
    except: { selected: outs ? outs.except : exPick.except, held: exPick.except, extra: exExtra }, onChange: () => syncUnexcept() });
  exPicker.el.classList.add('chan-watch-except');
  // lane held-except-doors: the stored 除了 (`held`) rides while no Task Group / All agents is notified; each one this Save
  // takes away is SAID (this line) and NAMED on the wire (`removeExcept`)
  const exRowOf = (k) => [...exPicker.knownRows(), ...rosterFromApp(app), ...exExtra].find((x) => String(x.key) === String(k));
  const exceptPicks = () => exPicker.except({ held: exPick.except });
  const unexcept = noteEl('', true);
  unexcept.classList.add('chan-watch-unexcept');
  function syncUnexcept() { const gone = exceptRemoved(exPick.except, exceptPicks()); unexcept.textContent = gone.map((k) => t('{name} will no longer be excluded', { name: (exRowOf(k) || {}).name || exPicker.nameOf(k) })).join(' · '); unexcept.style.display = gone.length ? '' : 'none'; }
  const total = el('div', 'chan-af-stat chan-watch-total', '');
  const addB = btn(t('Add a notification'), null, 'chan-af-add');
  addB.prepend(icon('plus', 11));
  let laying = !!over;   // the rows that stand are drawn first, to be read, then the person's in their place: «除了» hears of the person's alone (one who stands by a row of its own and is left out by the person is not picked here)
  const syncAll = () => {
    const used = new Set(rows.map((r) => r.key()));
    for (const r of rows) r.setWho(used);
    if (!laying) exPicker.setSelected([...used].filter(Boolean));   // «除了» is offered while a Task Group / All agents is notified
    syncUnexcept();
    addB.style.display = principals.some((p) => !rows.some((r) => r.key() === p.value)) ? '' : 'none';
    // ALL AGENTS is one cap PER RUNNING CONVERSATION — counted that way (the roster's agent conversations now), and
    // the MULTIPLIER is said (verify r1 T2 ①: the owner must see "N conversations now × the cap", not one product)
    const running = ((app.sidebar && app.sidebar._webuiSessions) || []).filter((s) => s && (s.backendSessionId || s.claudeSessionId)).length;
    const expected = rows.map((r) => r.expected());
    const allRow = expected.find((e) => e && e.principal && e.principal.kind === 'everyone');
    total.textContent = !rows.length ? t('Nobody is notified — saving wakes nobody (access stays).')
      : allRow ? t('In all: about {n} wakes a day — {running} conversation(s) running now, All agents is at most {cap} a day for EACH of them (a conversation started later gets its own); every notification has its own cap', { n: F.expectedWakesTotal(expected, { running }), running, cap: F.digestCap(allRow) })
        : t('In all: about {n} wakes a day — each notification has its own cap', { n: F.expectedWakesTotal(expected, { running }) });
  };
  const addRow = (w) => {
    const filter = w && w.filter ? w.filter : null;
    const r = watcherRow(list, { w, f: filter, st, principals, onAnyChange: () => syncAll(), onRemove: () => { const i = rows.indexOf(r); if (i >= 0) rows.splice(i, 1); r.box.remove(); syncAll(); } });
    rows.push(r);
    syncAll();
    return r;
  };
  for (const w of st.watchers) addRow(w);
  if (!st.watchers.length && !over) addRow(null);   // (after a Save that left nobody here, a row filled by itself would be one nobody asked for)
  const sigs = () => rows.map((r) => r.sig()), drawn = () => JSON.stringify([sigs(), exceptPicks()]), readSig = new Map(st.watchers.map((w, i) => [pkOf(w.principal), rows[i].sig()]));
  let base = over ? JSON.stringify([sigs(), exPick.except]) : drawn();
  if (over) {
    const mine = new Map(over.own.map((x) => [x.key, x.w])), stands = new Set(outNow.selected), out = outs.except.filter((k) => !exPick.except.includes(k)), nowSays = notifiedListText(st.watchers) || t('Nobody');
    const laid = [...st.watchers.filter((w) => ![...over.gone, ...out].includes(pkOf(w.principal))).map((w) => (mine.has(pkOf(w.principal)) ? { ...mine.get(pkOf(w.principal)), viaGone: w.viaGone, leftOut: w.leftOut } : w)), ...over.own.filter((x) => !stands.has(x.key)).map((x) => x.w)];   // (whether it is woken is the hub's word, whatever the person changed of it: row B-88b4)
    for (const r of rows.splice(0)) r.box.remove();   // (`out`: left out by the person; a notification another device gave one of them meanwhile is not laid over that)
    laying = false; for (const w of laid) addRow(w);
    if (!laid.length) syncAll();
    if (drawn() !== base) list.before(nowLine(exPick.except.length ? t('{who} — except {except}', { who: nowSays, except: exPick.except.map((k) => exPicker.nameOf(k)).join(', ') }) : nowSays));
  }
  dirtyNow = () => drawn() !== base || !!anew.owed()?.half;
  addB.onclick = () => { addRow(null); };
  body.append(addB, exPicker.el, unexcept, total, needLine({ words: t('This is only a rate limit — spending is capped by the account budget.'), tone: 'info', cls: 'chan-flow-note', doors: [settingsDoor(app, 'spend.unattendedPerIdentityDay', { label: t('Set the budget…'), kind: 'secondary', section: true })] }));
  const actions = el('div', 'chan-flow-actions');
  const grant = btn(t('Grant access…'), () => leave(() => showGrantAccessDialog(app, target)));
  actions.append(grant, el('span', 'chan-sp'));
  actions.appendChild(btn(t('Cancel'), close));
  const save = btn(t('Save'), null, 'mounts-btn-primary');
  const asItIs = () => { const each = rows.map((r) => ({ key: r.key(), w: r.read().watcher, sig: r.sig() })).filter((x) => x.w); return { known: exPicker.knownRows(), each, selected: each.map((x) => x.key), except: exceptPicks(), only: [] }; };
  const anew = reopens(target, live, (now, half, sent) => {   // by who, not by place; a notification is the person's where it is another than it was read, or than that Save sent it (one removed by it and made again)
    const mine = asItIs(), was = new Map(sent.each.map((x) => [x.key, x.sig]));
    const o = half ? { own: mine.each.filter((x) => readSig.get(x.key) !== x.sig || was.get(x.key) !== x.sig), gone: [...readSig.keys(), ...was.keys()].filter((k) => !mine.selected.includes(k)), read: outNow, sent, mine } : null;
    leave(null); close(); showNotifyDialog(app, target, { over: o, stands: now });
  }, (sent) => exPicker.keep(sent.except));
  const held = async (act) => { save.disabled = true; try { return await act(); } finally { save.disabled = false; refocus(save); } };
  saveNow = oneSave(async () => {
    const watchers = [];
    let clamped = false;
    for (const r of rows) { const v = r.read(); if (v.error) { showToast(v.error, { type: 'error' }); return; } watchers.push(v.watcher); clamped = clamped || v.clamped; }
    if (anew.owed()) return held(() => anew.look());   // row B-3bb4: the lists moved and could not be read: read first
    const members = principals.filter((p) => p.via).map((p) => ({ cid: p.id, groups: p.groupIds || [p.via], inherited: p.inherited || [] }));   // B-1e96: the server's membersNow shape (own groups + their ancestors)
    for (const s of rosterFromApp(app, { groups: false })) if (!members.some((m) => String(m.cid) === String(s.id))) members.push({ cid: s.id, groups: s.groupIds || [], inherited: [...new Set((s.groupIds || []).flatMap(ancestorsOfGroup))] });   // row B-88d0: those no group lets in run too («no access» is said of them, «is not running» of the others)
    const vw = F.validateWatchers(watchers.map((w) => ({ ...w, ...(w.filter ? { filterId: 'inline' } : {}) })), st.access, { inherited: st.eligibleAbove || st.watchers, members, except: st.except || [], was: st.watchers });   // the chain's cure (D): + the access list's «除了»; row B-88b4: + what stood when it was read (of an account or a rule the page is not told the access above: whom the hub lists there is no question of the page's)
    if (!vw.ok) { showToast(routeErrorText({ code: vw.code, error: vw.error, why: vw.why, principal: vw.principal }), { type: 'error' }); return; }
    return held(async () => {
      if (!st.watchersUrl) { showToast(t('Save the rule\'s access first'), { type: 'error' }); return; }
      const except = exceptPicks().map((k) => principalOfRow(exRowOf(k))).filter(Boolean);   // «除了» (lane held-except-doors: the stored ones kept unless shown as removed)
      const removeExcept = exceptRemoved(exPick.except, exceptPicks()).map((k) => principalOfRow(exRowOf(k))).filter(Boolean).map(pkOfPrincipal);
      const r = await put(st.watchersUrl, { watchers, except, ...(removeExcept.length ? { removeExcept } : {}), base: st.stamp }, 'PUT', anew, asItIs());
      if (!r) return;
      showToast(watchers.length ? t('Notifications saved: {list}', { list: notifiedListText(Array.isArray(r.watchers) ? r.watchers : watchers) }) + (clamped ? ' · ' + t('numbers past their bounds were kept at the bound') : '') : t('Nobody is notified here any more'));
      base = drawn();
      close();
      return true;
    });
  }, besides(actions));
  save.onclick = onePress(() => { saveNow(); });
  actions.appendChild(save);
  body.appendChild(actions);
}

/** The two operations as a small menu at a point (a grain line's click, a
 *  row chip) — access first. */
export function showGrainMenu(app, target, x, y) {
  const items = [
    { label: t('Grant access…'), action: () => showGrantAccessDialog(app, target) },
    { label: t('Notify…'), action: () => showNotifyDialog(app, target) },
  ];
  if (target.kind === 'pattern' && target.id) {
    items.push({ separator: true });
    items.push({ label: t('Remove the rule'), action: async () => { const r = await put(`/api/channels/adapters/${encodeURIComponent(target.adapter.id)}/patterns/${encodeURIComponent(target.id)}`, {}, 'DELETE'); if (r) showToast(t('The rule is removed — its access and notifications with it')); } });
  }
  showContextMenu(x, y, items);
}

/** The conversation window's chip (and any caller holding a row): the
 *  conversation's OWN access exists ⇒ Notify…, else ⇒ Grant access… (each
 *  dialog links to the other). */
export async function showAssignFilterDialog(app, conv) {
  const own = conv && conv.own ? conv.own : null;
  const hasOwn = own ? own.access.length > 0 : ((conv && conv.access) || []).some((a) => a.source === 'conversation');
  return hasOwn ? showNotifyDialog(app, { kind: 'conversation', conv }) : showGrantAccessDialog(app, { kind: 'conversation', conv });
}
/** The pre-R4 entry for the account / rule grains ⇒ Grant access…. */
export function showScopeAssignDialog(app, adapter, scope = { kind: 'account' }) {
  return showGrantAccessDialog(app, scope.kind === 'pattern' ? { kind: 'pattern', adapter, id: scope.id || null } : { kind: 'account', adapter });
}

/** The one-line summary the panel row and the window chip draw — WHO HAS
 *  ACCESS and WHO IS NOTIFIED, each principal once (its finest grain); an
 *  inherited one says where from ("(account)" / "(rule)"). */
export function assignmentSummary(conv) {
  if (!conv) return '';
  const access = Array.isArray(conv.access) ? conv.access : [];
  const watchers = Array.isArray(conv.watchers) ? conv.watchers : [];
  if (!access.length && !watchers.length) return '';
  const a = conv.assignment;
  const from = a && a.source === 'account' ? t('(account)') : a && a.source === 'pattern' ? t('(rule)') : '';
  return [grainSummaryText({ access, watchers }), from].filter(Boolean).join(' ');
}
