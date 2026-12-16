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
const DF = require('../dial-facts.js'); // pairingDoorOf: the door the machine's ROW draws (PURE; r5822)
const { OPEN_CAP, codeOf } = require('./device-alerts.js');   // B-a824 follow (主开发 r12972): an URGENT item of the hub's own is never held by the agents' limit; a refusal said by its code
const RESOLVED_BY = 'system';
const i18nKey = (s) => s;
const nameOf = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 80) || 'a machine';
const TEXT = i18nKey('{machine}: an agent holding its pairing command, but not its key, tried to pair as it — VibeSpace refused it');
// r5822 (THE MUST): a machine upgraded from ssh to dial-out never showed a pairing command (this hub ran the install) — its item
// names ITS row's door (Dial-out, Host key…), never «Pairing command…»
const TEXT_D = i18nKey('{machine}: an agent holding its dial-out pairing, but not its key, tried to connect as it — VibeSpace refused it');
const D1K = i18nKey("{machine}'s pairing command was used once already: it paired {machine}, and VibeSpace pinned the key that agent proved. An agent holding the same command answered with another key ({fp}), so VibeSpace refused it.");
// r5822 (2): THE BROKEN KEY FILE IS A CAUSE TOO — an answer with no proof may be the machine's OWN agent with an empty or unreadable key file
const D1N = i18nKey("{machine}'s pairing command was used once already: it paired {machine}, and VibeSpace pinned the key that agent proved. An agent holding the same command answered without proving that key, so VibeSpace refused it. If that agent is {machine}'s own, its key file (state/identity.pem in its agent's folder) may be empty or unreadable.");
const D2 = i18nKey('If you ran that command on another machine, make a new pairing command for that machine. If you did not, someone may have a copy of the command: make a new one for {machine} (Remote → {machine} → Pairing command…), which stops the old one.');
const D3 = i18nKey('If you reinstalled {machine} itself, or its key file is empty or unreadable, forget its key (Remote → {machine} → Host key…): its old command then pairs once more, and VibeSpace tells you which key it pinned.');
const D1K_D = i18nKey('This hub set {machine} up to dial out and pinned the key its agent proved. An agent holding that dial-out pairing answered with another key ({fp}), so VibeSpace refused it.');
const D1N_D = i18nKey("This hub set {machine} up to dial out and pinned the key its agent proved. An agent holding that dial-out pairing answered without proving that key, so VibeSpace refused it. If that agent is {machine}'s own, its key file (state/identity.pem in its agent's folder) may be empty or unreadable.");
const D2_D = i18nKey('If you reinstalled its agent, or its key file is empty or unreadable, forget its key (Remote → {machine} → Host key…): the next agent that proves a key is pinned, and VibeSpace tells you which. If not, someone may have a copy of its pairing: make it dial out again (Remote → {machine} → Dial-out → Remove dial-out, then Upgrade to dial-out), which stops the old one.');
const TEXTS = new Set([TEXT, TEXT_D]);

/** The item's words — the English text + the same sentences as STRUCTURE (the client words them per device). `fp` = the key the
 *  refused agent showed (none: it proved none); `door` = the door its ROW draws (DF.pairingDoorOf: 'pairing' | 'dial-out'). */
function itemOf({ machine, fp, door = 'pairing' }) {
  const p = { machine: nameOf(machine), fp: String(fp || '').slice(0, 80) || '?' };
  const fill = (x) => x.replace(/\{(\w+)\}/g, (m, k) => (k in p ? p[k] : m));
  const dial = door === 'dial-out';
  const T = dial ? TEXT_D : TEXT;
  const ds = dial ? [fp ? D1K_D : D1N_D, D2_D] : [fp ? D1K : D1N, D2, D3];
  return { text: fill(T), detail: ds.map(fill).join('\n'), i18n: { text: { key: T, params: p }, detail: ds.map((key) => ({ key, params: p })) } };
}

function create({ userTodos = null, hosts = null, log = () => {}, bcast = () => {} } = {}) {
  // the For-you items ARE the ledger: an OPEN item of ours (its words' key) for this machine (the record's id in its params — a
  // rename never strands it; not drawn by any template)
  const ours = (hostId) => (!userTodos || !userTodos._state || !Array.isArray(userTodos._state.items)) ? []
    : userTodos._state.items.filter((it) => it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.i18n && it.i18n.text && TEXTS.has(it.i18n.text.key) && it.i18n.text.params && it.i18n.text.params.id === String(hostId));
  const retract = (it) => { try { userTodos.setStatus(it.id, 'done', RESOLVED_BY); } catch (e) { log(`[pairing-word] could not clear the For-you item: ${e.message}`); } };
  /** An agent dialed with `h`'s spent pairing word and did not prove its pinned key (`facts.fp` = the key it showed). → true
   *  when an item was filed. r5822 (1): ONE OPEN ITEM A MACHINE — while one is open, another refusal files nothing (a copied
   *  command baked into an image that starts many times, a new key each start, is ONE item); its key is said in the journal. */
  function spent(h, facts = {}) {
    if (!h || !h.id || !userTodos) return false;
    const machine = nameOf(h.name), fp = (facts && facts.fp) || null;
    if (ours(h.id).length) { log(`[pairing-word] ${machine}: another agent holding its spent pairing word was refused (key ${fp || 'none proved'}) — its open For-you item already says it`); return false; }
    const w = itemOf({ machine, fp, door: DF.pairingDoorOf(h) });
    w.i18n.text.params.id = String(h.id);
    try { userTodos.add(INBOX_KEY, { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: 'urgent', by: 'agent', sessionName: 'Machines', openCap: OPEN_CAP }); }   // B-a824 follow (r12972): never held by the agents' limit
    catch (e) { log(`[pairing-word] ${String(h.id)}: the For-you item was not filed (${codeOf(e)})`); return false; }   // the machine by its key, the error by its code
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

module.exports = { create, itemOf, TEXT, TEXT_D, INBOX_KEY };
