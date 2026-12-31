// THE POOL'S MANUAL PRIORITY, AS A PURE MODEL (2026-09-28, owner: "手动切换整个池其实
// 比较confusing，我建议移除这个功能，或者做成'手动优先级'这样的概念"). DOM-free, `t`
// injected; imports only the PURE pool module (the verdict that says what "out of
// quota" means — the pool's own hard bars, never a second copy of them). The
// Members… dialog (src/lib/manage-agents.js) is the DOM half: it draws these rows,
// sends PATCH {members, priority} where the person touched either (B-6f71) and the one act, "Move every conversation here
// now" (POST …/gather).
// Laws: a member's state is said in WORDS (usable / out of quota until <time> /
// login expired / not signed in) and never greys the row; a row's menu offers only
// what applies (no "Move up" on #1 — absent, never disabled) and the #1 row's
// "Move every conversation here now" is there even when #1 already IS the default
// (addendum 4: the one "everything now" act must never be unreachable); turning
// Manual priority ON seeds the order with the member the pool sits on at the top,
// so the default does not move by the switch itself; turning it OFF clears the list.
import { wallWords } from './account-wall-words.js'; // PURE (lane account-reset-door)
import { quotaVerdict, unplaceableSaid } from '../account-pool-auto.js';

const i18nKey = (s) => s;

/** A member's state in words: {code, key, params}. `usage` = the member's passive
 *  usage row, judged ONLY through the pool's own quotaVerdict; `loginState` = the roster's
 *  login reader answer; `serve` = the account's serve record (a LAPSED subscription, 2026-10-08);
 *  `refused` = the vendor refused its sign-in in a turn (row B-8764): the account's row's own words.
 *  Order: not signed in › login expired › sign-in refused › subscription inactive › out of quota › usable
 *  (a quota reading about a member that cannot serve is beside the point). */
export function memberState({ loggedIn = true, loginState = null, usage = null, serve = null, refused = false, nowSec = Date.now() / 1000 } = {}) {
  // NO TYPE YET (lane oat-add-door, acceptance r1 MUST 1): a pasted token the CLI cannot be handed for want of its subscription
  // type never signed in — the guided door's words before any login word (`oatChoose`: way ② offered on this hub)
  if (loginState && typeof loginState === 'object' && loginState.oatNoType && !loginState.oatFile) return { code: 'oat-no-type', key: loginState.oatChoose === false ? i18nKey('no subscription type yet — sign in once') : i18nKey('no subscription type yet — sign in once, or choose the type'), params: {} };
  if (!loggedIn) return { code: 'signed-out', key: i18nKey('not signed in'), params: {} };
  const st = loginState && typeof loginState === 'object' ? loginState.state : null;
  // 'oat-only' is the ROW's verdict (its own sessions run on the long-lived token); a POOLED
  // session reads the member's credential file and can never be handed the token ⇒ dead here —
  // UNLESS the token sits IN that file (`oatFile`, lane pool-oat-materialize): then the slot serves
  if (st === 'expired' || st === 'logged-out' || (st === 'oat-only' && !loginState.oatFile)) return { code: 'login-expired', key: i18nKey('login expired'), params: {} };
  if (refused) return { code: 'signin-refused', key: unplaceableSaid({ code: 'signin-refused' }).key, params: {} };
  if (serve && typeof serve === 'object' && serve.state === 'lapsed') return { code: 'lapsed', key: i18nKey('skipped — subscription inactive'), params: {} };
  let v = null;
  try { v = usage ? quotaVerdict(usage, nowSec, { tier: 'hard' }) : null; } catch { v = null; }
  if (v && v.usable === false) {
    const at = v.until && v.until.resetsAt ? v.until.resetsAt * 1000 : 0;
    return at ? { code: 'out', key: i18nKey('out of quota until {time}'), params: { atMs: at } } : { code: 'out', key: i18nKey('out of quota'), params: {} };
  }
  if (v && v.usable === true) return { code: 'usable', key: i18nKey('usable'), params: {} };
  return { code: 'unknown', key: i18nKey('no reading yet'), params: {} };
}

/** B-4373 unit C (主开发 r7362): a MEMBER-BOUND pool's member in «Members & placement…» — signed in or not, in words. Its readings
 *  are per model group (the roster's rows draw them), so no one «usable / out» verdict is said here — and never «no reading yet»
 *  for an account the roster shows readings of. */
export function boundMemberState(o = {}) {
  const s = memberState({ ...o, usage: null });
  return s.code === 'unknown' ? { code: 'signed-in', key: i18nKey('logged in'), params: {} } : s;
}

/** Turning Manual priority ON: the member the pool sits on first, then the others in
 *  the member list's order — the default stays where it is. */
export function seedPriority({ current = null, memberIds = [] } = {}) {
  const ids = (memberIds || []).filter((x, i, a) => typeof x === 'string' && a.indexOf(x) === i);
  return current && ids.includes(current) ? [current, ...ids.filter((x) => x !== current)] : ids;
}

/** Move one member within the order: 'up' | 'down' | 'top'. A move off the end is a no-op. */
export function movePriority(list, id, how) {
  const out = (list || []).slice();
  const i = out.indexOf(id);
  if (i < 0) return out;
  const j = how === 'top' ? 0 : how === 'up' ? i - 1 : how === 'down' ? i + 1 : i;
  if (j < 0 || j >= out.length || j === i) return out;
  out.splice(i, 1);
  out.splice(j, 0, id);
  return out;
}

/** The dialog's rows. `members` = the pool's candidate subscriptions in list order
 *  [{id, name, email, loggedIn, loginState}]; `checked` = the member ids the save will
 *  keep; `order` = the priority (only in 'priority' mode); `current` = the pool's
 *  default; `stateOf(id)` → memberState. Priority mode lists the ordered members
 *  first (#1…), then the unchecked ones. Every row: {id, name, sub, checked, place,
 *  state, isDefault, actions:[{act, key}]} — `actions` never carries a disabled one. */
export function priorityRows({ members = [], checked = null, order = [], mode = 'automatic', current = null, stateOf = () => null, pinnedHere = () => 0 } = {}) {
  const on = (id) => (checked == null ? true : checked.includes(id));
  const byId = new Map(members.map((m) => [m.id, m]));
  const ranked = mode === 'priority' ? (order || []).filter((id) => byId.has(id) && on(id)) : [];
  const rest = members.filter((m) => !ranked.includes(m.id)).map((m) => m.id);
  const rows = [];
  for (const id of [...ranked, ...rest]) {
    const m = byId.get(id);
    const place = ranked.indexOf(id);
    const actions = [];
    if (place >= 0) {
      if (place > 0) actions.push({ act: 'top', key: i18nKey('Move to top') }, { act: 'up', key: i18nKey('Move up') });
      if (place < ranked.length - 1) actions.push({ act: 'down', key: i18nKey('Move down') });
      if (place === 0) actions.push({ act: 'gather', key: i18nKey('Move every conversation here now') });
    }
    // B-2083 unit B (lane lg-recovery, 主开发 r5166 / r5177): THE ONE PRESS of a member of the pool, in the row's own action place (no
    // new button): every conversation of the pool pinned here; «Back to automatic» only while a conversation is pinned here
    if (on(id)) {
      actions.push({ act: 'pin-all', key: i18nKey('Move every conversation of this pool here now') });
      const n = Number(pinnedHere(id)) || 0;
      if (n > 0) actions.push({ act: 'pin-clear', key: i18nKey('Back to automatic ({n} pinned here)'), params: { n } });
    }
    rows.push({ id, name: m.name || id, sub: m.email || '', checked: on(id), place: place >= 0 ? place + 1 : null, state: stateOf(id), isDefault: id === current, actions });
  }
  return rows;
}

/** The words a row prints: "#1 · UCI Max · usable · (new conversations start here)". */
export function rowWords(row, t, { fmtTime = (ms) => new Date(ms).toISOString() } = {}) {
  const st = row.state ? t(row.state.key, row.state.params && typeof row.state.params.atMs === 'number' ? { time: fmtTime(row.state.params.atMs) } : (row.state.params || {})) : '';
  return {
    place: row.place ? '#' + row.place : '',
    name: row.name,
    state: st,
    note: row.isDefault ? t(i18nKey('new conversations start here')) : '',
  };
}

/** The placement caption (the pool menu / the dialog head). */
export function placementWords(mode, t) {
  return mode === 'priority' ? t(i18nKey('Placement: Manual priority')) : t(i18nKey('Placement: Automatic'));
}

/** WHICH RULE placed a pooled conversation, in words, for the chip's tooltip and
 *  Session Properties: "priority #1" / "automatic" (the pin's "pinned" joins it).
 *  `auth` = server.js sessionAuth's pooled object. '' when it says nothing. */
export function placementNote(auth, t) {
  if (!auth || auth.source !== 'pooled') return '';
  // the note stands beside the member the conversation RUNS ON ("全部 → UCI Max (…)"): "pinned"
  // alone is true only when that member IS the pin. While the pin cannot serve (or applies at the
  // next restart) the conversation runs elsewhere, and the note names the pin (verify r1: it read
  // "→ UCI Max (pinned)" for a conversation pinned to Fish Max)
  if (auth.pinned) return auth.pinnedId && auth.poolTargetId && auth.pinnedId !== auth.poolTargetId ? t(i18nKey('pinned to {name}, running here for now'), { name: auth.pinned }) : t(i18nKey('pinned'));
  if (auth.placement === 'priority') return auth.priorityRank ? t(i18nKey('priority #{n}'), { n: auth.priorityRank }) : t(i18nKey('outside the priority order'));
  if (auth.placement === 'automatic') return t(i18nKey('automatic'));
  return '';
}

/** THE ONE RE-RENDER KEY OF A BILLING IDENTITY (2026-09-30, lane billing-chip — the owner's
 *  conversations kept the member they started on, on the phone, after the pool moved them).
 *  `auth` = server.js sessionAuth(s). Every KEYED renderer of it — the title-bar chip
 *  (window.js setAuthBadge) and the phone's status-bar chip (chat-status-bar.js setBilling) —
 *  skips a repaint while this key is unchanged, so the key is a CENSUS of what those chips print:
 *  the source (the chip's kind), the account / pool name, the member the conversation RUNS ON
 *  (name + id: two members may share a name), the machine, the "estimated" mark, an API key's
 *  tail / detail, and the placement note (pinned / priority #n / automatic — it derives from
 *  pinned, pinnedId, placement, priorityRank). The phone chip's old key was the pool's name
 *  alone, so a per-session switch, a pin or a gather never reached it. A JSON array: no two
 *  identities spell the same key whatever their names contain. '' = no identity. */
export function billingAuthKey(auth, t) {
  if (!auth) return '';
  return JSON.stringify([auth.source || '', auth.name || '', auth.poolTarget || '', auth.poolTargetId || '',
    auth.hostName || '', auth.guessed ? 1 : 0, auth.accountId || auth.tail || '', auth.detail || '', placementNote(auth, t), auth.pool || '']);   // auth.pool: B-4373 unit C — a member-bound pool's mark (set or cleared) repaints the chips   // B-ba7d: the account id, never a key tail (the badge carries none; two unnamed keys are two ids)
}

/** A MEMBER LEFT THE POOL — what the act's own answer says about the conversations that could
 *  NOT leave it (verify r1): `evicted` = the members route's `{removed, moved, restarted, stayed}`.
 *  The ones that moved are told one by one (the pool's notices); the ones that STAY keep billing
 *  the member that was just taken out, so the act says it itself, as a warning. '' = nothing to say. */
export function evictedWords(evicted, t) {
  // the owner's 全B (2026-09-28): nothing keeps running on the member you removed — a conversation nobody can take
  // over stops after its current turn and waits (`held`); `stayed` is only one that could not be parked at all
  const h = evicted && Number(evicted.held) > 0 ? Number(evicted.held) : 0;
  const n = evicted && Number(evicted.stayed) > 0 ? Number(evicted.stayed) : 0;
  const parts = [];
  if (h) parts.push(t(i18nKey('{n} conversation(s) stop after their current turn and wait — no other member can take them right now. They continue when one can.'), { n: h }));
  if (n) parts.push(t(i18nKey('{n} conversation(s) could not be parked — no member of the pool is signed in.'), { n }));
  return parts.join(' ');
}

/** "MOVE EVERY CONVERSATION HERE NOW" — WHAT THE ACT WILL TOUCH, counted from the live list before
 *  it is asked (verify r1): `sessions` = the active-sessions rows ({accountId, host, poolPin}).
 *  A conversation with its own pin is not the pool's to move. → {move, pinned} */
export function gatherCount(sessions, poolId) {
  const mine = (sessions || []).filter((x) => x && x.accountId === poolId && !x.host);
  const pinned = mine.filter((x) => x.poolPin && x.poolPin.memberId).length;
  return { move: mine.length - pinned, pinned };
}

/** The confirm a pool that RESTARTS to move shows first: it names HOW MANY conversations restart
 *  (and how many stay on their pin). null = nothing would restart — no confirm to show. */
export function gatherConfirmWords({ move = 0, pinned = 0 } = {}, t, { memberName = '' } = {}) {
  if (!(move > 0)) return null;
  return {
    title: t(i18nKey('Move {n} conversation(s) to “{name}”?'), { n: move, name: memberName }),
    message: t(i18nKey('This pool cannot switch a running conversation in place, so each one restarts and continues via resume.'))
      + (pinned > 0 ? ' ' + t(i18nKey('{n} pinned conversation(s) stay on their pin.'), { n: pinned }) : ''),
    confirmText: t(i18nKey('Move & restart')),
  };
}

/** THE WORDS OF THE ACT'S ANSWER (POST …/gather): what moved, what was left alone and why — never
 *  "every conversation" when some stayed; a refusal by its code, in the device's language.
 *  → {text, type: 'error'|undefined} */
export function gatherWords(r, t, { poolName = '', memberName = '', fmtTime = (ms) => new Date(ms).toISOString() } = {}) {
  if (!r || !r.success) {
    // THE PICK SAYS WHY (lane account-reset-door, the owner: «我甚至试图这么切换也不行» — nothing happened, nothing said why): a member the
    // pool lists but cannot place is said in the person's words with what ends it (the pool's own cause), and its door
    if (r && r.code === 'not_placeable' && r.wall) {
      const w = wallWords(r.wall, { t, name: r.member || memberName });
      return { type: 'error', text: t(i18nKey('{why} — nothing was moved.'), { why: w.text }), door: w.door };
    }
    if (r && r.code === 'target_cannot_serve') {
      const why = r.why === 'pin-login-dead' ? t(i18nKey('cannot sign in'))
        : r.why === 'pin-lapsed' ? t(i18nKey('subscription inactive'))
        : r.why === 'pin-exhausted' ? (r.until ? t(i18nKey('out of quota until {time}'), { time: fmtTime(r.until) }) : t(i18nKey('out of quota')))
        : t(i18nKey('not usable in the pool right now'));
      return { type: 'error', text: t(i18nKey('{member}: {why} — nothing was moved. The pool brings its conversations back to it when it can serve again.'), { member: r.member || memberName, why }) };
    }
    return { type: 'error', text: (r && r.error) || t(i18nKey('Switch failed')) };
  }
  const sk = r.skipped || {};
  const pinned = Number(sk.pinned) || 0;
  const cannot = Array.isArray(sk.cannotServe) ? sk.cannotServe.length : 0;
  const moved = typeof r.moved === 'number' ? r.moved : null;
  const parts = [];
  if (!pinned && !cannot) parts.push(t(i18nKey('Every conversation of “{name}” now uses {target}'), { name: poolName, target: memberName }));
  else parts.push(t(i18nKey('{n} conversation(s) of “{name}” now use {target}'), { n: moved == null ? '?' : moved, name: poolName, target: memberName }));
  if (pinned) parts.push(t(i18nKey('{n} pinned conversation(s) stay on their pin.'), { n: pinned }).replace(/[.。]$/, ''));
  if (cannot) parts.push(t(i18nKey('{n} stay where they are ({target} cannot serve them)'), { n: cannot, target: memberName }));
  const restarts = Array.isArray(r.affected) ? r.affected.length : 0;
  if (restarts) parts.push(t(i18nKey('restarting {n} conversation(s)…'), { n: restarts }));
  return { type: undefined, text: parts.join(' — ') };
}

/** B-2083 unit B (lane lg-recovery, 主开发 r5166 / r5177): THE WORDS OF THE MEMBER ROW's ONE PRESS — plain words a person reads once,
 *  never a verdict's code name. `why` = the pin verdict's own name, said as the person's words. */
const pinWaitWhy = (why, t) => (why === 'pin-exhausted' ? t(i18nKey('out of quota'))
  : why === 'pin-recovering' ? t(i18nKey('its quota is not back yet'))
  : why === 'pin-login-dead' ? t(i18nKey('cannot sign in'))
  : why === 'pin-lapsed' ? t(i18nKey('subscription inactive'))
  : why === 'pin-member-excluded' ? t(i18nKey('it refused them a moment ago'))
  : why === 'pin-model-not-served' ? t(i18nKey('it does not serve their model'))
  : t(i18nKey('not usable in the pool right now')));
const pinCountParts = (r, t) => {
  const parts = [];
  if (r.now > 0) parts.push(t(i18nKey('{n} move there now.'), { n: r.now }));
  if (r.moving > 0) parts.push(t(i18nKey('{n} are still on their way there.'), { n: r.moving }));   // B-f8f8: the press saw no end of their moves
  if (r.restart > 0) parts.push(t(i18nKey('{n} move at their next restart (this pool cannot switch a running conversation in place).'), { n: r.restart }));
  for (const [why, n] of Object.entries(r.waits || {})) if (n > 0) parts.push(t(i18nKey('{n} wait until it can serve them: {why}.'), { n, why: pinWaitWhy(why, t) }));
  if (r.elsewhere > 0) parts.push(t(i18nKey('{n} of them were pinned to another member — «Back to automatic» will not bring that pin back.'), { n: r.elsewhere }));
  if (r.here > 0) parts.push(t(i18nKey('{n} already pinned here.'), { n: r.here }));
  if (r.provider > 0) parts.push(t(i18nKey('{n} stay: they run on another provider — pin each of those by itself.'), { n: r.provider }));
  if (r.remote > 0) parts.push(t(i18nKey('{n} stay: they run on another machine.'), { n: r.remote }));
  if (r.unread > 0) parts.push(t(i18nKey('{n} stay: their member could not be read — pin each by itself.'), { n: r.unread }));
  return parts;
};
/** r5294 MUST 1 — THE MONEY, ONE PLAIN SENTENCE BEFORE THE ACT: the plan's `pays` (the target's paying facts) → the sentence | null */
const pinPaysWords = (pays, t, name) => (pays === 'overage' ? t(i18nKey('{name} is billing paid overage now — these conversations will be billed there.'), { name })
  : pays === 'credits' ? t(i18nKey('{name} can bill usage credits past its quota — these conversations will be billed there once its quota is spent.'), { name })
  : pays === 'unknown' ? t(i18nKey('It is not known yet whether {name} bills past its quota — these conversations may be billed there.'), { name })
  : null);
/** a refusal of the press in plain words (never its code) */
const pinRefusedWhy = (code, t) => (code === 'pin_not_saved' ? t(i18nKey('its record could not be saved')) : t(i18nKey('it was refused')));
/** conversations that ended (or left the pool) while the press ran: said apart, never «try again» (r5333) */
const pinEndedWords = (r, t) => (Number(r && r.ended) > 0 ? [t(i18nKey('{n} ended or left the pool meanwhile — nothing was changed for them.'), { n: Number(r.ended) })] : []);
const pinBusy = (r, t) => (r && r.code === 'press_running' ? t(i18nKey('A press on this pool is still running — its answer comes when every conversation is done.')) : null);
const pinWaitTotal = (r) => Object.values((r && r.waits) || {}).reduce((x, y) => x + (Number(y) || 0), 0);
/** The confirm the press shows FIRST, from the hub's plan (POST …/pin-all/read): {ask:true, title, message, confirmText} — or {ask:false,
 *  text} when no conversation would be pinned (nothing to confirm; the sentence says why) */
export function pinAllConfirmWords(plan, t, { poolName = '', memberName = '' } = {}) {
  const p = plan || {};
  const pins = (Number(p.now) || 0) + (Number(p.restart) || 0) + pinWaitTotal(p);
  const parts = pinCountParts(p, t);
  if (!(pins > 0)) return { ask: false, text: [t(i18nKey('No conversation of “{pool}” to move to “{name}”.'), { pool: poolName, name: memberName }), ...parts].join(' ') };
  const money = pinPaysWords(p.pays, t, memberName);   // FIRST: what it may cost is said before the counts
  // (the menu says «move», so the question, its button and the answer do too; and that it lasts is said before the press: two readers of two could not tell whether the pool may still change their account later)
  return { ask: true, title: t(i18nKey('Move every conversation of “{pool}” to “{name}”?'), { pool: poolName, name: memberName }), message: [money, ...parts, t(i18nKey('From then on they stay with it; another account steps in only while it is used up.'))].filter(Boolean).join(' '), confirmText: t(i18nKey('Move them')) };
}
/** The answer of the press (POST …/pin-all), in the same plain counts → {text, type} */
export function pinAllWords(r, t, { poolName = '', memberName = '' } = {}) {
  if (!r || r.ok === false || r.error) return { type: 'error', text: pinBusy(r, t) || (r && r.error) || t(i18nKey('Nothing was pinned — try again.')) };
  const pinned = (Number(r.now) || 0) + (Number(r.moving) || 0) + (Number(r.restart) || 0) + pinWaitTotal(r);
  const all = pinned > 0 && Number(r.now) === pinned;   // (each of them is there: one sentence, never «done» and «now» in one breath)
  const head = t(all ? i18nKey('{n} conversation(s) of “{pool}” moved to “{name}”.') : i18nKey('{n} conversation(s) of “{pool}” pinned to {name}.'), { n: pinned, pool: poolName, name: memberName });
  const refused = Object.values(r.refused || {}).reduce((x, y) => x + (Number(y) || 0), 0);
  const tail = Object.entries(r.refused || {}).filter(([, n]) => Number(n) > 0).map(([code, n]) => t(i18nKey('{n} could not be pinned: {why} — try again.'), { n, why: pinRefusedWhy(code, t) }));
  return { type: refused > 0 ? 'error' : undefined, text: [head, ...pinCountParts({ ...r, ...(all ? { now: 0 } : {}), here: 0, provider: 0, remote: 0 }, t), ...pinEndedWords(r, t), ...tail].join(' ') };
}
/** The answer of «Back to automatic» (POST …/pin-all {clear:true}) → {text, type} */
export function pinClearWords(r, t, { poolName = '', memberName = '' } = {}) {
  if (!r || r.ok === false || r.error) return { type: 'error', text: pinBusy(r, t) || (r && r.error) || t(i18nKey('Nothing was changed — try again.')) };
  const n = Number(r.cleared) || 0;
  const refused = Object.values(r.refused || {}).reduce((x, y) => x + (Number(y) || 0), 0);
  const head = n > 0 ? t(i18nKey('{n} conversation(s) of “{pool}” are placed automatically again.'), { n, pool: poolName })
    : t(i18nKey('No conversation of “{pool}” was pinned to {name}.'), { pool: poolName, name: memberName });
  const tail = Object.entries(r.refused || {}).filter(([, n]) => Number(n) > 0).map(([code, k]) => t(i18nKey('{n} could not be changed: {why} — try again.'), { n: k, why: pinRefusedWhy(code, t) }));
  return { type: refused > 0 ? 'error' : undefined, text: [head, ...pinEndedWords(r, t), ...tail].join(' ') };
}

/** THE BILLING SWITCHER'S POOL SUBMENU (2026-09-28, owner: "变成池的子菜单，直接选池本身就是自动切换，
 *  如果在子菜单里选"自动"也是自动切换，但如果选择某个具体账号，那在这个账号耗尽之前就pin在这个账号下").
 *  PURE: the words and marks; session-lifecycle.js draws them through showContextMenu's submenu.
 *  - the PARENT row names THIS CONVERSATION's member (addendum 3: the chip prints sessionAuth's
 *    `poolTarget` = accounts.poolMemberOfSession, so the menu must print the same fact — the
 *    pool DEFAULT appears only in words: the Automatic row's hint and the parent's tooltip);
 *    clicking it = automatic (clears the pin), exactly like the Automatic row.
 *  - "Automatic" first, ✓ when nothing is pinned.
 *  - one row per member: ✓ on the conversation's member, "pinned" in words on the pinned one,
 *    its state in words (an out-of-quota member is NOT greyed — picking it pins, and it says
 *    "out of quota — pins now, switches when it can"), and where a pin cannot re-point the
 *    running conversation, "applies at the next restart" (a stopped one: "applies when it resumes").
 *  → {parent:{name, member, memberId, title:{key, params}}, rows:[{act:'auto'|'pin', id?, name, checked, pinned, state, notes:[{key, params}]}]} */
/** r5608 (2) / r5623: A PERSON's PIN ONTO A MEMBER THAT BILLS SAYS THE MONEY WHERE THE PRESS IS — `paysOf(id)` is the pin's ONE law
 *  (spend-authorizer pinPaysOf over the reading the page holds: the one press's own); the row says its two POSITIVE answers in a few
 *  words — the one-press pin's own words where they fit (pinPaysWords below) — and nothing for 'unknown' or for the refused null: a row is
 *  not a dialog, and the pool itself treats an unknown member as an ordinary one */
const PIN_ROW_PAYS = Object.freeze({ overage: i18nKey('billing paid overage now'), credits: i18nKey('can bill usage credits past its quota') });
/** a row's few words of a pin's money (its key), from the pin's one law's answer: the two positive ones; nothing for 'unknown' or the
 *  refused null — the pool's submenu rows and (r5632 (g)) the switcher's own rows of an account chosen directly → key | null */
export function pinRowWords(pays) { return PIN_ROW_PAYS[pays] || null; }
export function poolSubmenuModel({ pool = {}, auth = null, pinId = null, live = true, applies = 'now', stateOf = () => null, paysOf = () => null } = {}) {
  const convMemberId = (auth && auth.poolTargetId) || null;
  const provKeyOf = (p) => (p && typeof p === 'object' ? (String(p.id || p.kind || '') || null) : null);   // account-pool-auto providerKey's rule
  const convProv = provKeyOf(auth && auth.poolTargetProvider);
  // 主开发 r9360: A FOLLOWER of the default (the chip's poolOwnLink false) is re-pointed by no pin now — the hub answers «applies at the
  // next restart» (setConversationPin's hot road needs an own link): its rows say that, never «restarts»
  const appliesNow = applies === 'now' && !(auth && auth.poolOwnLink === false);
  const convMember = (auth && auth.poolTarget) || null;
  const defName = pool.currentName || (auth && auth.poolDefault) || null;
  const title = convMember
    ? (defName && convMember !== defName
      ? { key: i18nKey('This conversation runs on {member}; new conversations start on {default}.'), params: { member: convMember, default: defName } }
      : { key: i18nKey('This conversation runs on {member}.'), params: { member: convMember } })
    : (defName ? { key: i18nKey('New conversations start on {default}.'), params: { default: defName } } : null);
  const rows = [{ act: 'auto', name: i18nKey('Automatic'), checked: !pinId, pinned: false, state: null,
    notes: defName ? [{ key: i18nKey('new conversations start on {name}'), params: { name: defName } }] : [] }];
  const members = Array.isArray(pool.memberOptions) ? pool.memberOptions.slice() : [];
  if (pinId && !members.some((m) => m.id === pinId)) members.push({ id: pinId, name: pinId }); // a pinned member the pool no longer offers still shows (and says so)
  for (const m of members) {
    const st = stateOf(m.id);
    const notes = [];
    let pays = null; try { pays = paysOf(m.id); } catch { pays = null; }
    const payKey = pinRowWords(pays); if (payKey) notes.push({ key: payKey, params: {}, money: pays });   // r5608 (2): the money FIRST, on the row itself (r5642 G1: through the one row-words door)
    if (m.id === pinId) notes.push({ key: i18nKey('pinned'), params: {} });
    if (st && st.code && st.code !== 'usable' && st.code !== 'unknown') {
      notes.push({ key: st.key, params: st.params || {} });
      if (m.id !== pinId) notes.push({ key: i18nKey('pins now, switches when it can'), params: {} });
    }
    // B-87fd (3), 主开发 r9268 (ii): A PERSON's PRESS THAT MOVES A CONVERSATION SAYS SO FIRST — a pin onto a member of ANOTHER provider
    // than the one this conversation runs on (the chip's poolTargetProvider: the one answer's member, a provider's member included) is a
    // cross move: the hub restarts it there (setConversationPin → applyCrossMove). Said on the row, before the press; a pool that is
    // not hot already says «applies at the next restart» (a pin there moves nothing now)
    const cross = live && appliesNow && !!convMemberId && m.id !== convMemberId && !!convProv && !!provKeyOf(m.provider) && provKeyOf(m.provider) !== convProv;
    if (cross) notes.push({ key: i18nKey('moves to {provider} — the conversation restarts'), params: { provider: (m.provider && (m.provider.label || m.provider.id)) || '?' }, restart: true });
    if (m.id !== convMemberId && m.id !== pinId) {
      if (!live) notes.push({ key: i18nKey('applies when it resumes'), params: {} });
      else if (!appliesNow) notes.push({ key: i18nKey('applies at the next restart'), params: {} });
    }
    rows.push({ act: 'pin', id: m.id, name: m.name || m.id, checked: !!convMemberId && m.id === convMemberId, pinned: m.id === pinId, state: st, notes });
  }
  return { parent: { name: pool.name || '', member: convMember, memberId: convMemberId, title }, rows };
}

/** One row's note line in the device's words ("pinned · out of quota until Tue 14:00 · pins now…"). */
export function submenuNoteWords(row, t, { fmtTime = (ms) => new Date(ms).toISOString() } = {}) {
  return (row.notes || []).map((n) => t(n.key, n.params && typeof n.params.atMs === 'number' ? { time: fmtTime(n.params.atMs) } : (n.params || {}))).join(' · ');
}

/** (B-d578, r3918) THE CONVERSATION's OWN PRESS in its status strip, from its live fact (the hub's fallbackFactOf) → null | {
 *  words, press, request } — the WORDS say where it runs and the bill; the PRESS is a separate button (never the words made
 *  clickable) and is there only when it can act: «Move back to {member}» when a member can take it NOW, «Move to {provider} — billed
 *  there» while the pool asks (Ask me first) to move it; `request` = the one call the press makes, naming THIS conversation. */
export function fallbackStripOf(f, t) {
  if (!f || typeof t !== 'function') return null;
  if (f.on && f.on.provider) {
    const words = t('Runs on {provider} — billed there, on {provider}\'s own bill', { provider: f.on.label || f.on.provider });
    if (!f.on.back || !f.on.back.id) return { words: words + ' · ' + t('no member can take it back yet'), press: null, request: null };
    if (f.on.queued) return { words: words + ' · ' + t('on its way back to {member}', { member: f.on.back.name || f.on.back.id }), press: null, request: null };   // (r4199 (6)) its move back already queued: said, never offered twice
    return { words, press: t('Move back to {member}', { member: f.on.back.name || f.on.back.id }),
      request: { url: '/api/accounts/' + encodeURIComponent(f.on.poolId) + '/fallback/move-back', body: { sids: [f.on.sid] }, kind: 'back' } };
  }
  if (f.can && f.can.askId) {
    return { words: t('Every member of its pool is out'), press: t('Move to {provider} — billed there, on {provider}\'s own bill', { provider: f.can.label || f.can.provider }),
      request: { url: '/api/accounts/pool-cross/asks/' + encodeURIComponent(f.can.askId), body: { answer: 'once', sid: f.can.sid }, kind: 'to', provider: f.can.label || f.can.provider } };
  }
  return null;
}

/** …the presses the hub could not make at that instant (`notMade`: a restart of the conversation was asked before and nothing of it is on its way; its line says that nothing moved): never «queued» (主开发 r16849) */
export function notMadeWords(r, t) {
  const n = Number(r && r.notMade) || 0;
  return !n ? '' : n === 1 ? t('Nothing moved now — press again in a few minutes') : t('{n} conversations were not moved now — press again in a few minutes', { n });
}

/** (r3886 (F), smalls; moved here by r3918 so the conversation's strip says the SAME words) the press's reply in words → [{ text, type }]: QUEUED and how many (an idle one restarts now, a busy one at its
 *  turn's end), those already on their way said apart (pressed twice: never counted again), each reason a conversation stays; «nothing
 *  moved back» only when no other line says why */
export function fallbackPressToasts(r, t) {
  const out = [], n = Number(r && r.queued) || 0, al = Number(r && r.already) || 0;
  if (n) out.push({ text: n === 1 ? t('1 conversation is queued to move back — it restarts there now if it is idle, or when its turn is over') : t('{n} conversations are queued to move back — each restarts there now if it is idle, or when its turn is over', { n }), type: 'success' });
  if (al) out.push({ text: al === 1 ? t('1 conversation is already on its way back') : t('{n} conversations are already on their way back', { n: al }), type: 'info' });
  const none = notMadeWords(r, t); if (none) out.push({ text: none, type: 'info' });
  const nm = Number(r && r.noModel) || 0;
  if (nm) out.push({ text: t('{n} cannot move back by a press — VibeSpace does not know the model they came from; pick a model for each in Session Properties', { n: nm }), type: 'info' });
  for (const [k, w] of [['lapsed', '{n} cannot come back yet: the pool\'s default member has lapsed — renew it, or pick another default in Members & placement'], ['familyUnknown', '{n} cannot come back yet: VibeSpace cannot tell which family their first model belongs to'], ['otherRecord', '{n} could not be moved back: their record names another provider than the one they run on']]) {
    const c = Number(r && r[k]) || 0; if (c) out.push({ text: t(w, { n: c }), type: 'info' });
  }
  if (!out.length) out.push({ text: t('Nothing moved back — no conversation can come back right now'), type: 'info' });
  return out;
}

