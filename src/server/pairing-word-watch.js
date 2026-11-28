'use strict';
/**
 * A SPENT PAIRING WORD IS SAID (lane lg-remote-hardening, row B-7f0b — 主开发 r5687 / r5704: the pairing word as a ONE-TIME
 * BOOTSTRAP). A machine's pairing command carries its dial token (`vsdt_`, src/pairing-token.js). The first agent that dials with
 * it and proves a device key PINS that key on the machine's record (src/hosts.js noteDeviceKey 'learned'), and from then on the
 * word is SPENT on the dial road: an agent that dials with it and does not prove that key is refused by name, `pairing-word-spent`
 * (src/agentd/client.js, the hub's caller of src/mutual-auth.js hubVerdict; no device-bundle input changes). The spent state is
 * the record's pinned `deviceKey` itself (its one writer, HostManager): «Forget the key» re-opens the word for exactly ONE more
 * first pairing, spent again at that pin (r5704 (B)); a new pairing command is a new word, not spent.
 * This module is the refusal's consequence for the person: ONE For-you item per (machine, pairing, agent key shown) — the For-you
 * items are the ledger (a restart reads them) — in words the hub can know, never «its key changed»: the machine the command paired
 * is not the agent refused. A forget, a new pairing command, a removal of the machine or an import decides it (retracted, `system`:
 * hosts.onHostKeyPinned with `notice`). Created and fed by src/server/host-key-watch.js (server.js takes no line).
 */
const INBOX_KEY = 'machines';
const RESOLVED_BY = 'system';
const i18nKey = (s) => s;
const nameOf = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 80) || 'a machine';
const TEXT = i18nKey('{machine}: an agent holding its pairing command, but not its key, tried to pair as it — VibeSpace refused it');
const D1K = i18nKey("{machine}'s pairing command was used once already: it paired {machine}, and VibeSpace pinned the key that agent proved. An agent holding the same command answered with another key ({fp}), so VibeSpace refused it.");
const D1N = i18nKey("{machine}'s pairing command was used once already: it paired {machine}, and VibeSpace pinned the key that agent proved. An agent holding the same command answered without proving that key, so VibeSpace refused it.");
const D2 = i18nKey('If you ran that command on another machine, make a new pairing command for that machine. If you did not, someone may have a copy of the command: make a new one for {machine} (Remote → {machine} → Pairing command…), which stops the old one.');
const D3 = i18nKey('If you reinstalled {machine} itself, forget its key (Remote → {machine} → Host key…): its old command then pairs once more, and VibeSpace tells you which key it pinned.');

/** The item's words — the English text + the same sentences as STRUCTURE (the client words them per device). `fp` = the key the
 *  refused agent showed (none: it proved none). */
function itemOf({ machine, fp }) {
  const p = { machine: nameOf(machine), fp: String(fp || '').slice(0, 80) || '?' };
  const fill = (x) => x.replace(/\{(\w+)\}/g, (m, k) => (k in p ? p[k] : m));
  const ds = [fp ? D1K : D1N, D2, D3];
  return { text: fill(TEXT), detail: ds.map(fill).join('\n'), i18n: { text: { key: TEXT, params: p }, detail: ds.map((key) => ({ key, params: p })) } };
}

function create({ userTodos = null, hosts = null, log = () => {}, bcast = () => {} } = {}) {
  // the For-you items ARE the ledger: an OPEN item of ours (its words' key) for this machine (the record's id in its params — a
  // rename never strands it; not drawn by any template)
  const ours = (hostId) => (!userTodos || !userTodos._state || !Array.isArray(userTodos._state.items)) ? []
    : userTodos._state.items.filter((it) => it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.i18n && it.i18n.text && it.i18n.text.key === TEXT && it.i18n.text.params && it.i18n.text.params.id === String(hostId));
  const retract = (it) => { try { userTodos.setStatus(it.id, 'done', RESOLVED_BY); } catch (e) { log(`[pairing-word] could not clear the For-you item: ${e.message}`); } };
  /** An agent dialed with `h`'s spent pairing word and did not prove its pinned key (`facts.fp` = the key it showed). → true
   *  when an item was filed: ONE a pairing and a source (the agent's key) — its repeats, and a restart, file nothing. */
  function spent(h, facts = {}) {
    if (!h || !h.id || !userTodos) return false;
    const machine = nameOf(h.name), fp = (facts && facts.fp) || null;
    if (ours(h.id).some((it) => String(it.i18n.text.params.fp || '?') === String(fp || '?'))) return false;
    const w = itemOf({ machine, fp });
    w.i18n.text.params.id = String(h.id);
    try { userTodos.add(INBOX_KEY, { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: 'urgent', by: 'agent', sessionName: 'Machines' }); }
    catch (e) { log(`[pairing-word] For-you item not filed for ${machine}: ${e.message}`); return false; }
    log(`[pairing-word] ${machine}: an agent holding its spent pairing command was refused (key ${fp || 'none proved'}) — told the user (For you, urgent)`);
    try { bcast(); } catch { }
    return true;
  }
  /** a forget, a new pairing command, a removal or an import (`notice`): the episode is the person's — our items of it go */
  function decided(h, kind = 'ssh', { notice = false } = {}) {
    if (!h || !h.id || !userTodos || kind !== 'device' || !notice) return false;
    const name = nameOf(h.name), items = ours(h.id);
    for (const it of items) retract(it);
    if (items.length) log(`[pairing-word] ${name}: decided by the person — the For-you item is resolved`);
    return items.length > 0;
  }
  if (hosts) {
    const prev = hosts.onHostKeyPinned;   // src/server/host-key-watch.js's, set before this watch is made
    hosts.onHostKeyPinned = (h, kind, o) => { try { decided(h, kind, o || {}); } catch { } return typeof prev === 'function' ? prev(h, kind, o) : undefined; };
  }
  return { spent, decided, itemOf };
}

module.exports = { create, itemOf, TEXT, INBOX_KEY };
