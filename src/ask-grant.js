'use strict';
/**
 * PURE (CJS so the agent route, the For-you bundle and the suites share ONE spelling) — AN ASK THAT
 * NAMES A GRANT (lane controls-that-lie, naive study round 4 on 2.369.344, R1).
 *
 * Measured: an agent that could not reach a browser profile asked `vibespace-ask "Share 'Lark (company login)' with me"
 * --options "Granted access|Send it myself"`; the tray drew «Granted access» as a button, and pressing it only TYPED
 * those two words into the chat — no grant changed, the profile stayed invisible to the conversation. The law: what you
 * approve is what runs — a button named for an action performs it or does not exist. So:
 *
 *   · `vibespace-ask "…" --grant browser:<label|id>` files an item whose action is the grant ITSELF
 *     (`{type:'browser-grant', profileId, label}` — built by the agent route from the keeper's own list, never from the
 *     agent's words); the tray draws «Let this conversation use <label>», whose press names the window that asked
 *     (PATCH /api/browser/profiles/:id {asked}: the keeper's `letAsker` puts that conversation, or its place in its team,
 *     on «Who can use it», and refuses by name whom that would not let in) and THEN answers the agent (the reply road,
 *     `grantReplyText`) with the door it now has (`vibespace-browser use <id>`);
 *   · a family whose grant has another typed road is refused BY NAME with that road (nothing filed): a channel
 *     conversation (`vibespace-channels request`, whose card's Approve grants it), a machine (the owner's «Who can use
 *     it» on the machine row — no agent-side ask exists, so the agent asks in words);
 *   · a plain `--options` label is a REPLY and reads as one («Reply: <label>», src/lib/user-todos-row.js) — it never
 *     wears an action verb.
 */

const GRANT_FAMILIES = Object.freeze(['browser', 'channel', 'machine']);
// a family the hub does not grant from an ask: the road that does, named in the refusal (nothing is filed)
const OTHER_ROADS = Object.freeze({
  channel: 'a channel conversation is asked for with `vibespace-channels request <conv> "why"` — its card in the user\'s For you has an Approve that grants it',
  machine: 'a machine is opened to a conversation only by the user (Remote tab → the machine row\'s «Exit: network — … · commands — …» line → «Who can use it») — ask in words, and say which machine and why',
});
const REF_MAX = 120;

/** `--grant <family>:<what>` → {ok, family, ref} | {ok:false, code:'bad-grant', error} (the words an agent reads). */
function parseGrantSpec(raw) {
  const s = typeof raw === 'string' ? raw.trim() : '';
  const m = /^([a-z]+):(.+)$/s.exec(s);
  if (!m) return { ok: false, code: 'bad-grant', error: `--grant takes <family>:<what> (browser:<profile label or id>) — got "${s.slice(0, 60)}"; nothing was filed` };
  const family = m[1], ref = m[2].trim();
  if (!GRANT_FAMILIES.includes(family)) return { ok: false, code: 'bad-grant', error: `--grant ${family}: unknown family (one of ${GRANT_FAMILIES.join(' / ')}); nothing was filed` };
  if (OTHER_ROADS[family]) return { ok: false, code: 'bad-grant', error: `--grant ${family}: is not granted from an ask — ${OTHER_ROADS[family]}; nothing was filed` };
  if (!ref || ref.length > REF_MAX) return { ok: false, code: 'bad-grant', error: `--grant ${family}: names no ${family === 'browser' ? 'profile' : 'target'} (1–${REF_MAX} characters); nothing was filed` };
  return { ok: true, family, ref };
}

/** The profile an ask names, from the keeper's list (`profiles` = [{id, label, ephemeral?}…]): its id exactly, else its
 *  label (case-insensitive) → {ok, profile:{id, label}} | {ok:false, code, error}. A conversation's own temporary
 *  browser has no «Who can use it» — refused by name. */
function browserGrantTarget(profiles, ref) {
  const rows = Array.isArray(profiles) ? profiles.filter((p) => p && typeof p.id === 'string') : [];
  const want = String(ref || '').trim();
  let hits = rows.filter((p) => p.id === want);
  if (!hits.length) hits = rows.filter((p) => String(p.label || '').trim().toLowerCase() === want.toLowerCase());
  if (!hits.length) return { ok: false, code: 'grant-not-found', error: `--grant browser:${want}: no browser profile has that label or id — \`vibespace-browser profiles\` lists them; nothing was filed` };
  if (hits.length > 1) return { ok: false, code: 'grant-ambiguous', error: `--grant browser:${want}: ${hits.length} profiles carry that label (${hits.map((p) => p.id).join(', ')}) — name one by its id; nothing was filed` };
  const p = hits[0];
  if (p.ephemeral) return { ok: false, code: 'grant-not-editable', error: `--grant browser:${want}: ${p.id} is a conversation's own temporary browser — it has no «Who can use it»; nothing was filed` };
  return { ok: true, profile: { id: p.id, label: String(p.label || p.id).slice(0, 120) } };
}

/** The item's fields for a resolved target: its action (the store's `normalizeAction` shape: flat strings) — the GRANT
 *  the button performs (test-approval-census row `browser-grant`). */
function grantItemFields(profile) {
  return { action: { type: 'browser-grant', profileId: String(profile.id), label: String(profile.label || profile.id).slice(0, 120) } };
}

/** 主开发 r7853 (5): a press REFUSED because the list still keeps a linked VibeSpace's row (a press never drops a grant by itself)
 *  whose link no longer stands — the store refuses that entry (`bad_principal`), and its sentence names the link (主开发 r7996 (3):
 *  told apart by ITS OWN REASON, never by another entry's). The press adds whoever asked and nothing else, so the link it names is
 *  one the list has. → true: the page sends the person to the dialog to untick it. */
const keptLinkRefused = (r) => !!r && r.code === 'bad_principal' && /the linked VibeSpace pl-[0-9a-f]{8} is not linked now/.test(String(r.error || ''));

/** AN ASK THAT IS NOT FILED, for its yes could give nothing: `no` = what the next command would hear with this conversation on the list (browser-keeper onListRefuses) → why, for the agent, or null: file it. The paired computer
 *  is not named: only whoever may go out by it is told which it is (row B-1c15) */
function firstElsewhere(ref, no) {
  const why = no && no.code === 'exit_not_allowed' && no.oldWay ? 'the browser of this profile that runs now still goes out by a paired computer of the user\'s that does not lend its network to this conversation; from its next start it goes out as the profile says — ask in words (`vibespace-ask` without --grant): the user stops that browser in the Agent browser panel first'
    : no && no.code === 'exit_not_allowed' ? 'this browser profile goes out by a paired computer of the user\'s, and that computer does not lend its network to this conversation, so the profile alone would not let you browse with it — ask in words (`vibespace-ask` without --grant): the user opens it under «Who can use it?» on that computer first'
    : no && no.code === 'excepted' && no.group ? `this conversation is in ${no.under ? 'a Task Group under' : 'the Task Group'} "${no.group}", which the user left out of this browser profile, and a yes to one conversation does not lift that — ask in words (\`vibespace-ask\` without --grant): the user takes the group out of the profile's Except list first` : null;
  return why && `--grant browser:${ref}: ${why}; nothing was filed`;
}

/** THE ANSWER the agent reads (agent-facing, English — the reply road quotes the item above it): the grant that ran
 *  (or that it was already open), and the door it now has. */
function grantReplyText({ label, profileId, already = false } = {}) {
  const l = String(label || profileId || ''), id = String(profileId || '');
  return (already
    ? `Already allowed — the browser profile «${l}» (${id}) was open to this conversation before you asked (\`vibespace-browser profiles\` lists what you may use).`
    : `Granted — this conversation may now use the browser profile «${l}» (${id}).`)
    + ` Attach it with \`vibespace-browser use ${id}\`.`;
}

module.exports = { GRANT_FAMILIES, OTHER_ROADS, parseGrantSpec, browserGrantTarget, grantItemFields, grantReplyText, keptLinkRefused, firstElsewhere };
