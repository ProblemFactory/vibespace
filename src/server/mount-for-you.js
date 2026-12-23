'use strict';
/**
 * B-5ce7 — THE MOUNTS' FOR-YOU ITEMS (ORCH): a parked mount with its door, a killed hung daemon, stranded files moved aside.
 * A PARKED MOUNT IS SAID, WITH ITS DOOR. The verdict that parks is src/mount-liveness.js's (`park` — a wedge:
 * the listing hung sweeps in a row while the provider answered each time); the state is src/mounts.js's persisted
 * `m.parked`. The owner's OneDrive (10-23/24) was torn down, reconnected two minutes later and wedged again within 10–30
 * minutes, three times a night, 20+ hub stalls between — a reconnect cannot cure a wedge, so nothing automatic reconnects a
 * parked mount. The person learns it HERE: ONE For-you item per parked mount (origin `server` — «This machine», beside the
 * mount-health notices), naming the mount, the cause and the count, with its door — action `mount-reconnect` (the For-you
 * window's Reconnect: POST /api/mounts/:id/reconnect, declared by its src/foryou-actions.js row). The item resolves itself
 * when the park ends — a Reconnect, any connect by the person, an Unmount, the record removed (src/mounts.js _unpark).
 */
const i18nKey = (s) => s;   // a DECLARED human-visible string (scripts/i18n-extract.mjs): zh + ja beside the mount-health entries
const ITEM_KEY = 'mounts';
const TYPE = 'mount-reconnect';
// B-edbe (主开发 r7240 / r7243, the owner's word): a parked mount is TRIED AGAIN BY ITSELF — the ONE item says its next try ({at}, this
// machine's clock) and the try's number; a try updates it in place (the itemKey merges: no new filing, no toast); a try that met a
// refusal says the sign-in words
const TEXT = i18nKey('Storage {name} is disconnected: its listing hung {n} times in a row while {provider} answered — VibeSpace tries again by itself at {at} (try {t})');
// no provider label known: a WHOLE sentence of its own (translated as one) — never a protocol value or an English filler in a zh / ja one
const TEXT_NOPROV = i18nKey('Storage {name} is disconnected: its listing hung {n} times in a row while its provider answered — VibeSpace tries again by itself at {at} (try {t})');
const TEXT_TRYING = i18nKey('Storage {name} is disconnected: VibeSpace is trying to reconnect it now (try {t}) — its folder stays closed until it answers');
const TEXT_REFUSED = i18nKey('Storage {name} is disconnected: its provider refused the sign-in when VibeSpace tried again — sign in again to reconnect it');
const DETAIL = i18nKey('A reconnect often hangs it again, so VibeSpace waits longer between its own tries: {first} minutes at first, at most {cap} minutes. Anything written into its folder meanwhile stays on this machine and is moved aside at the next connect. Press Reconnect to try now.');
const SINCE = i18nKey('Its listing has hung {k} times in a row since {since}.');
const EVIDENCE = i18nKey('What the mount said of itself while it hung is kept on this machine in {path}.');
// the merged B-f230 (the mount's STARTING state too): what the person must KNOW, said once and kept until it is over —
//   KILLED: the mount's own process stopped answering and was stopped to keep VibeSpace responsive (it reconnects by itself;
//           the notice resolves itself at the mount's next answer, a park, an Unmount, the record removed, a later start nobody repeats by itself: r16266);
//   STRANDED: files written into the bare mount point while the storage was down were moved aside (never deleted) — the
//           person's to look at; dismissed by the person.
const KILLED = i18nKey('Storage {name} stopped answering and was disconnected to keep VibeSpace responsive — it reconnects by itself');
const STRANDED = i18nKey('Files written into {path} while storage {name} was disconnected were moved to {dest} — nothing was deleted');
// B-323e (lane bl-machines-b): the move got NO ANSWER — the files may sit in {mp} or in {dest}; the person looks (never «moved» on a guess)
const STRANDED_MAYBE = i18nKey('Files written into {path} while storage {name} was disconnected may have been moved to {dest} — VibeSpace got no answer; nothing was deleted');
// B-e40d's remainder — A REPLACED CLIENT IS SAID (B-166e part 2's shape, the rule shared: src/client-swap-step.js). A Drive /
// Gmail mount keeps the OAuth client its token was minted under when another client is put under its preset's key (B-e40d);
// the admin must re-authorize each before deleting the old client. ONE item per preset key, naming every mount still on the
// old client, its door the Re-authorize of the first (action `mount-reauth` — its src/foryou-actions.js row declares the door);
// it follows who is left and resolves itself when none is.
const SWAP_TYPE = 'mount-reauth';
const SWAP = i18nKey('Storage: the preset «{preset}» signs in with another OAuth client now — {n} mount(s) still on the old one; re-authorize each');
const SWAP_L1 = i18nKey('These mounts keep refreshing with the client they signed in with until it is deleted: {names}.');
// a preset with MANY mounts: whole names only, then the count of the rest (the store keeps a param's first 600 characters — a
// list cut there would end mid-name), as ONE sentence of its own
const SWAP_L1_MORE = i18nKey('These mounts keep refreshing with the client they signed in with until it is deleted: {names} and {more} more.');
const SWAP_NAMES_MAX = 560;
/** The names the item shows: whole names, in order, while the list fits its room (at least one) → {names, more}. */
const namesOf = (need) => {
  const out = []; let len = 0;
  for (const r of need) { const n = String(r.name); const add = (out.length ? 2 : 0) + n.length; if (out.length && len + add > SWAP_NAMES_MAX) break; out.push(n); len += add; }
  return { names: out.join(', '), more: need.length - out.length };
};
const SWAP_L2 = i18nKey('Re-authorize opens the first; this item resolves when none is left.');
const { clientSwapStep } = require('../client-swap-step.js');
const LIVENESS = require('../mount-liveness.js');   // B-edbe: the ladder's ONE place (its numbers in the item's words) and its clock words

/** The item's words (PURE): {text, detail, i18n} — the record's own name, the provider's label, the strikes. */
function itemOf(m, info = {}) {
  const provider = String(info.provider || '');
  const key = info.stopped ? TEXT_REFUSED : info.trying ? TEXT_TRYING : provider ? TEXT : TEXT_NOPROV;
  // the cure (主开发 r7301 M1): the item's times are INSTANTS ({at}: the page words them in the READER's zone, as the row does) — a time
  // string made here would be the hub's zone, unnamed; the English fill below renders an instant with the table's clock
  const params = { name: String((m && (m.name || m.id)) || ''), n: String(Number(info.strikes) || 2), t: String(Number(info.n) || 1), at: Number(info.nextAt) > 0 ? { at: Number(info.nextAt) } : '', ...(provider ? { provider } : {}) };
  const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => (p[k] != null ? (typeof p[k] === 'object' && Number(p[k].at) > 0 ? LIVENESS.clockOf(p[k].at, 'en') : p[k]) : ''));
  // the detail's lines: the ladder (its numbers read from the ONE place), the count after sayAfter wedges, the evidence's path
  const R = LIVENESS.PARK_RETRY, dp = { first: String(Math.round(R.stepsMs[0] / 60e3)), cap: String(Math.round(R.stepsMs[R.stepsMs.length - 1] / 60e3)) };
  const lines = [{ key: DETAIL, params: dp }];
  if ((Number(info.n) || 1) > R.sayAfter) lines.push({ key: SINCE, params: { k: String(Number(info.n) || 1), since: Number(info.firstAt) > 0 ? { at: Number(info.firstAt) } : '' } });   // the For-you module's own clock words, never a sliced ISO time
  if (info.evidence) lines.push({ key: EVIDENCE, params: { path: String(info.evidence) } });
  return { text: fill(key, params), detail: lines.map((l) => fill(l.key, l.params || {})).join(' '), i18n: { text: { key, params }, detail: lines } };
}

function create({ getUserTodos, mountCount = () => 0, log = () => { }, onReopen = null }) {
  const todos = () => { try { return getUserTodos(); } catch { return null; } };
  // the key's open cap SIZED BY ITS DOMAIN (the cure): up to three open items per mount (a park, a stopped process, stranded
  // files) — the store's default 20 refused a park item as 'full' past about seven mounts
  const cap = () => { let n = 0; try { n = Number(mountCount()) || 0; } catch { } return Math.max(20, 3 * n); };
  const openOf = (t, id) => (t.forSession([ITEM_KEY]) || []).filter((i) => i && i.action && i.action.type === TYPE && i.action.mountId === id);
  /** File (or re-file: the registry's identity `mountId` merges a repeat) the parked item. */
  function park(m, info) {
    const t = todos();
    if (!t || !m) return null;
    // the cure (主开发 r7301 S2): a try's update (`info.update`) reaches the item ONLY while it is open — a person who dismissed it is
    // not asked again at every try (hourly at the cap); a change of STATE (a park, the tries stopped) files it again
    if (info && info.update && !openOf(t, m.id).some((i) => i.status === 'open')) return null;
    const it = itemOf(m, info);
    // ONE item per mount: the store merges by text unless an itemKey is given (adversarial r1 #18) — a re-park with another
    // strike count or a renamed mount updates the same item
    const r = t.add(ITEM_KEY, { origin: 'server', kind: 'action', urgency: 'high', by: 'agent', sessionName: 'Storage', text: it.text, detail: it.detail, i18n: it.i18n, action: { type: TYPE, mountId: m.id }, itemKey: `park:${m.id}`, openCap: cap() });
    return (r && (r.id || (r.item && r.item.id))) || null;
  }
  /** Resolve every open parked item of the record (its park ended). → how many. */
  function unpark(m, why) {
    const t = todos();
    if (!t || !m) return 0;
    // B-44f3 (the first read's MUST): For you held unread — its list reads empty, so a resolve now finds nothing and the boot's pass
    // never runs again: it WAITS for the read (the record still not parked then, else its item is right)
    if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (typeof t.whenRead === 'function') t.whenRead(() => { if (!m.parked) unpark(m, why); }, `the parked item of ${m.id}`); return 0; }
    let n = 0;
    for (const i of openOf(t, m.id)) { try { t.setStatus(i.id, 'done', 'mounts'); n++; } catch (e) { log(`[mounts] ${m.id}: the parked item ${i.id} was not resolved: ${e.message}`); } }
    return n;
  }
  const fill = (key, params) => key.replace(/\{(\w+)\}/g, (_, k) => String(params[k]));
  const isSwap = (i) => !!(i && i.i18n && i.i18n.text && i.i18n.text.key === SWAP);
  let reopenHooked = false;
  const fullSaid = new Set();   // keys whose item a FULL tray refused: said once an episode   // a client-swap item, known by its words' key (never by its action's type)
  const memoOf = (x) => (x && typeof x === 'object' && typeof x.to === 'string' && x.to
    ? { to: x.to, named: Array.isArray(x.named) ? x.named.filter((id) => typeof id === 'string') : [], itemId: typeof x.itemId === 'string' && x.itemId ? x.itemId : null, sig: typeof x.sig === 'string' ? x.sig : '' } : null);
  /** The mount's own process was stopped because it stopped answering (the 'dead' teardown) — merged by its text. */
  function killed(m, info = {}) {
    const t = todos();
    if (!t || !m) return null;
    const params = { name: String(m.name || m.id) };
    const r = t.add(ITEM_KEY, { origin: 'server', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Storage', text: fill(KILLED, params), i18n: { text: { key: KILLED, params } }, facts: { mountId: m.id, why: 'killed' }, itemKey: `killed:${m.id}`, openCap: cap() });
    return (r && (r.id || (r.item && r.item.id))) || null;
  }
  /** The mount answers again (or its supervision ended): its killed notice resolves itself. → how many. */
  function answered(m) {
    const t = todos();
    if (!t || !m) return 0;
    if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (typeof t.whenRead === 'function') t.whenRead(() => answered(m), `the killed notice of ${m.id}`); return 0; }   // B-44f3: the held list is empty — settled at the read
    let n = 0;
    for (const i of (t.forSession([ITEM_KEY]) || []).filter((x) => x && x.facts && x.facts.mountId === m.id && x.facts.why === 'killed')) { try { t.setStatus(i.id, 'done', 'mounts'); n++; } catch { } }
    return n;
  }
  /** Stranded files moved aside before a mount (src/mounts.js _ensureMountpointDir's quarantine) — the person's to look at. */
  function stranded(m, info = {}) {
    const t = todos();
    if (!t || !m || !info.dest) return null;
    // ONE stranded notice per mount (adversarial r1 #15: each names a new folder, and the key's open items are capped): its
    // itemKey keeps one item, naming the latest folder; the earlier folders stay named in the journal lines of their quarantine
    const params = { path: String(info.path || ''), name: String(m.name || m.id), dest: String(info.dest) };
    const key = info.maybe ? STRANDED_MAYBE : STRANDED;   // B-323e: a move with no answer says «may have been moved»
    const r = t.add(ITEM_KEY, { origin: 'server', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Storage', text: fill(key, params), i18n: { text: { key, params } }, facts: { mountId: m.id, why: 'stranded' }, itemKey: `stranded:${m.id}`, openCap: cap() });
    return (r && (r.id || (r.item && r.item.id))) || null;
  }
  /** The record is REMOVED: every open item of it resolves (its park, a stopped process, stranded files). → how many. */
  function removed(m) {
    const t = todos();
    if (!t || !m) return 0;
    if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (typeof t.whenRead === 'function') t.whenRead(() => removed(m), `the items of ${m.id}`); return 0; }   // B-44f3: the held list is empty — settled at the read
    let n = 0;
    // (a client-swap item names a mount only as its FIRST door: it follows who is left at the check after the removal, never closed here)
    for (const i of (t.forSession([ITEM_KEY]) || []).filter((x) => x && !isSwap(x) && ((x.facts && x.facts.mountId === m.id) || (x.action && x.action.mountId === m.id)))) { try { t.setStatus(i.id, 'done', 'mounts'); n++; } catch { } }
    return n;
  }
  /** THE CLIENT-SWAP NOTICE (src/mounts.js clientSwapCheck hands the facts and the memos — WHAT WAS SAID per preset key — and
   *  keeps the memos this returns). Per key: the rule (clientSwapStep) says file / redraw / close / none (+ supersede an item
   *  of an older client); the item names every mount still on the old client, its door the first (by name). A withdrawn
   *  preset (no client in force) is left as it stands; a key whose last mount left closes its item and drops its memo; an
   *  open swap item no memo holds (re-opened after its memo left) closes again — known by its words' key. → the memos after. */
  function clientSwaps(groups, memos = {}) {
    const t = todos();
    const next = { ...(memos && typeof memos === 'object' ? memos : {}) };
    if (!t) return next;
    // B-44f3 (the meeting on the stores tip): For you held unread — its list reads empty (a swap item «not open» would be filed or a
    // memo dropped on nothing): judged at the next check after the read, the memos unchanged now
    if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) return next;
    // a REOPENED swap item is judged at once (B-166e's verify-r6 W2): the store says a reopen, the check runs — never stale words
    if (!reopenHooked && typeof onReopen === 'function' && typeof t.onStatus === 'function') { reopenHooked = true; t.onStatus((it, { status } = {}) => { if (status === 'open' && isSwap(it)) { try { onReopen(); } catch { } } }); }
    const own = (it) => !!(it && it.sessionKey === ITEM_KEY && isSwap(it));   // only this producer's swap items (a memo naming another item never closes it)
    const isOpen = (id) => { try { const it = id ? t.get(id) : null; return !!(own(it) && it.status === 'open'); } catch { return false; } };
    const close = (id) => { try { const it = id ? t.get(id) : null; if (own(it) && it.status === 'open') t.setStatus(id, 'done', 'mounts'); } catch { } };
    const keys = new Map((groups || []).map((g) => [g.key, g]));
    for (const k of Object.keys(next)) if (!keys.has(k)) { const m0 = memoOf(next[k]); keys.set(k, { key: k, preset: k, to: m0 ? m0.to : '', need: [], only: true }); }
    for (const [k, g] of keys) {
      // the preset WITHDRAWN: no client to re-authorize under — an open item's door could not do what it says, so it closes and
      // its memo goes (each mount keeps its minted client; the hub's log names it «is gone»); a later client is a new episode
      if (!g.to) { const m0 = memoOf(next[k]); if (m0 && m0.itemId) close(m0.itemId); if (k in next) delete next[k]; fullSaid.delete(k); continue; }
      try {
        const m = memoOf(next[k]);
        const need = [...(g.need || [])].sort((a, b) => String(a.name).localeCompare(String(b.name)) || (a.id < b.id ? -1 : 1));
        const step = clientSwapStep(m ? { to: m.to, named: m.named, open: isOpen(m.itemId) } : null, g.to, need.map((r) => r.id));
        let itemId = step.supersede || !m || m.to !== g.to ? null : m.itemId, sig = m && m.to === g.to ? m.sig : '';
        if (step.act === 'file' || step.act === 'redraw') {
          const params = { preset: String(g.preset || k || 'default'), n: need.length }, shown = namesOf(need);
          const L1 = shown.more ? SWAP_L1_MORE : SWAP_L1, p1 = shown.more ? { names: shown.names, more: shown.more } : { names: shown.names };
          const text = fill(SWAP, params), detail = `${fill(L1, p1)}\n${SWAP_L2}`;
          const i18n = { text: { key: SWAP, params }, detail: [{ key: L1, params: p1 }, { key: SWAP_L2, params: {} }] };
          const action = { type: SWAP_TYPE, mountId: need[0].id };
          const want = JSON.stringify([text, detail, action.mountId]);
          if (step.act === 'file') {
            const r = t.add(ITEM_KEY, { origin: 'server', kind: 'action', urgency: 'normal', by: 'agent', sessionName: 'Storage', text, detail, i18n, action, itemKey: `client-swap:${k}`, openCap: cap() });
            itemId = (r && (r.id || (r.item && r.item.id))) || null; sig = want; fullSaid.delete(k);
            log(`[mounts] the preset «${params.preset}» names another OAuth client — ${params.n} mount(s) to re-authorize, said`);
          } else if (want !== sig && itemId && typeof t.redrawItem === 'function') {
            const r = t.redrawItem((x) => x.id === itemId, { text, detail, i18n, action });
            if (r && r.ok) sig = want;
          }
        }
        if (step.act !== 'file') fullSaid.delete(k);   // nothing to file now: a later full tray is a new episode
        if (step.act === 'file' && !itemId) continue;   // nothing filed: nobody named, the memo stands — the next check says it
        if (!m && step.act === 'none' && !step.memo.named.length) continue;   // nothing said, nothing to remember (no memo per quiet key)
        if (step.supersede && m && m.itemId && m.itemId !== itemId) close(m.itemId);
        if (step.act === 'close') close(itemId);
        if (g.only && !step.memo.open) { delete next[k]; continue; }
        next[k] = { to: step.memo.to, named: step.memo.named, itemId, sig };
      } catch (e) {
        if (e && e.code === 'full') { if (!fullSaid.has(k)) { fullSaid.add(k); log(`[mounts] the For-you tray is full — the client-swap item of the preset «${k || 'default'}» waits (said once, until it is filed or nothing is owed)`); } }
        else log(`[mounts] the client-swap notice of the preset «${k || 'default'}» could not be kept: ${(e && (e.code || e.message)) || e}`);
      }
    }
    try {
      const held = new Set(Object.values(next).map((x) => x && x.itemId).filter(Boolean));
      for (const id of (typeof t.idsWhere === 'function' ? t.idsWhere((i) => i && i.status === 'open' && i.sessionKey === ITEM_KEY && !held.has(i.id) && isSwap(i)) : [])) close(id);
    } catch { }
    return next;
  }
  return { park, unpark, killed, answered, stranded, removed, clientSwaps };
}

module.exports = { create, itemOf, ITEM_KEY, TYPE, TEXT, TEXT_NOPROV, DETAIL, KILLED, STRANDED, STRANDED_MAYBE, SWAP_TYPE, SWAP, SWAP_L1, SWAP_L2 };
