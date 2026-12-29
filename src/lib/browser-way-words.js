// WHICH WAY A BROWSER PROFILE GOES OUT, IN WORDS (row B-1c15; 主开发 r18555) — PURE (node-imported by scripts/test-exit-keeper.mjs). This server, a proxy (src/lib/browser-proxy-model.js), or a paired computer: its browser stays here, its requests
// leave by that computer, and never another way. LAW, as the proxy's: every sentence a person reads is the PAGE's, chosen by the answer's CODE; the server's own English is an agent's.

/** Why such a browser does not start or does not go out (src/exit-reach.js PROFILE_EXIT_WHY, src/browser-profiles.js exitViaFits, src/server/browser-keeper.js), and what a save is refused by. */
export const WAY_REFUSALS = Object.freeze(['exit_asleep', 'exit_unpaired', 'exit_old_agent', 'exit_unsure', 'exit_failed', 'exit_not_open', 'exit_opening', 'exit_taken', 'exit_not_allowed', 'exit_forbidden', 'exit_unread', 'exit_and_proxy', 'exit_unusable', 'exit_off_machine', 'exit_cloud_browser', 'exit_external_browser', 'exit_by_computer']);
/** → the page's sentence, or '' for a code that is not of this list. */
export function wayWords(code, t) {
  switch (code) {
    case 'exit_asleep': return t('The paired computer that this browser goes out by is not connected. It never goes out another way, so nothing opens until that computer is back.');
    case 'exit_unpaired': return t('The computer that this browser went out by is not paired any more. Choose another way out for this profile.');
    case 'exit_old_agent': return t('The VibeSpace agent on that computer is too old to lend its network to a browser. Update that agent first.');
    case 'exit_unsure': return t('That computer could not say which addresses are its own, so it lends its network to no browser now. Try again later.');
    case 'exit_failed':
    case 'exit_not_open': return t('The way out through that computer could not be opened. Try again in a moment.');
    case 'exit_opening': return t('The way out through that computer is being opened. Try again in a moment.');
    case 'exit_taken':
    case 'exit_not_allowed': return t('That computer does not lend its network to this conversation.');
    case 'exit_forbidden': return t('That computer is set not to lend its network. Only somebody at that computer can change that.');
    case 'exit_unread': return t('This server cannot read its list of paired computers now. Try again in a moment.');
    case 'exit_unchosen': return t('Choose the computer that this browser goes out by.');
    case 'exit_and_proxy': return t('A profile goes out by a proxy or by a paired computer. Choose one of the two.');
    case 'exit_unusable': return t('Which computer this profile goes out by could not be read. Choose it again.');
    case 'exit_by_computer': return t('This profile goes out by a paired computer, which this VibeSpace cannot do for it. Choose another way out.');
    case 'exit_off_machine': return t('Only a browser that runs on this server can go out by a paired computer.');
    case 'exit_cloud_browser': return t('A cloud browser runs at its vendor and goes out from there. It cannot go out by a paired computer.');
    case 'exit_external_browser': return t('This profile attaches to a browser that VibeSpace does not start. That browser goes out by its own settings.');
    default: return '';
  }
}

/** ONE COMPUTER'S LINE under its name in the field (GET /api/browser/exit-computers' row) → { text, pick, old }: may it be chosen, and does its agent have to be updated first? One that is away may be chosen: it will be back. */
export function computerLine(row, t) {
  const s = row && row.state, zone = row && row.place && row.place.timezone;
  if (s === 'old') return { text: t('Its VibeSpace agent is too old to lend its network to a browser. Update that agent first.'), pick: false, old: true };
  if (s === 'away') return { text: t('Not connected now. While it is away this browser opens nothing, and it never goes out another way.'), pick: true, old: false };
  if (s === 'ready') return { text: zone ? t('Connected. Time zone {zone}, as that computer says.', { zone: String(zone) }) : t('Connected. It does not say its time zone.'), pick: true, old: false };
  if (s === 'here') return { text: t('Connected. Whether it can do this shows when the browser starts.'), pick: true, old: false };
  return { text: t('Reached over SSH and not connected now. Whether it can do this shows when the browser starts.'), pick: true, old: false };
}
/** WHO MAY DRIVE a browser that goes out by it, beside the profile's own list: that computer's «who can use it» holds as well. */
export function computerWho(row, t) {
  const u = (row && row.use) || {};
  if (u.mode === 'everyone') return t('Every conversation may use its network.');
  if (u.mode === 'only' && u.team === true) return u.n > 0 ? t('Only what its own list names, and whoever has it through a team, may use its network. Any other conversation is refused this browser.') : t('Only whoever has it through a team may use its network. Any other conversation is refused this browser.');   // (row B-5418: who that is stands under that list)
  if (u.mode === 'only' && u.n > 0) return u.n === 1 ? t('Only what its own list names may use its network: 1 entry. Any other conversation is refused this browser.') : t('Only what its own list names may use its network: {n} entries. Any other conversation is refused this browser.', { n: u.n });
  return t('No conversation may use its network yet, so only you can drive this browser.');
}
/** WHOM IT LEAVES OUT, as it is chosen (POST /api/browser/exit-computers/left-out: { n, names }) → the sentence, or '' where it is nobody: the ones that may use the profile and not that computer's network, by name up to a few and then by number. The same that each of them
 *  reads at its first command. */
export function leftOutWords(r, computer, t) {
  const names = ((r && Array.isArray(r.names) && r.names) || []).map((x) => `«${String(x)}»`), n = (r && Number(r.n)) || 0, more = n - names.length, v = { names: names.join(', '), computer: String(computer || ''), n: more }; if (!names.length) return '';
  if (more > 0) return t('{names} and {n} more may use this profile and not the network of {computer}, by which it goes out. The first browser command of each is refused.', v);
  return n === 1 ? t('{names} may use this profile and not the network of {computer}, by which it goes out. Its first browser command is refused.', v) : t('{names} may use this profile and not the network of {computer}, by which it goes out. The first browser command of each is refused.', v);
}
/** THE CARD'S CHIP for a profile that goes out by a paired computer, or whose running browser still does (the keeper's row: `exitVia`, `exitName`, `exitLive`) → { text, title, warn } or null */
export function viaChip(r, t) {
  const via = r && r.exitVia, live = r && r.exitLive, name = String((r && r.exitName) || (live && live.name) || ''), by = name ? t('goes out by {computer}', { computer: name }) : t('goes out by a paired computer');
  if (!via && !live) return null;
  if (!via) return { text: t('another way out from its next start'), title: t('The running browser still goes out by {computer}.', { computer: String(live.name || '') }), warn: false };
  if (live === null || (live && (live.host !== via.host || live.reach !== via.reach))) return { text: t('{way} from its next start', { way: by }), title: t('The running browser still goes out as it did when it was started.'), warn: false };
  const how = via.reach === 'network' ? t('Its own network is open to this browser too.') : t('Public sites only.');
  if (!live) return { text: by, title: how, warn: false };
  if (live.state !== 'open') return { text: by, title: wayLine(live, t), warn: live.state !== 'exit_opening' };
  if (live.timezone && live.from && live.from.timezone === 'value') return { text: `${by} · ${live.timezone}`, title: `${t('Time zone in use: {zone}, set by you for this profile.', { zone: live.timezone })} ${how}`, warn: false };
  return { text: live.timezone ? `${by} · ${live.timezone}` : by, title: `${live.timezone ? t('Time zone in use: {zone}, as that computer said when the browser started.', { zone: live.timezone }) : t('That computer did not say its time zone, or you set this profile\'s own.')} ${how}`, warn: false };
}
/** THE LIVE VIEW'S LINE while nothing goes out, or '' */
export function wayLine(live, t) {
  if (!live || typeof live !== 'object' || live.state === 'open') return '';
  if (live.state === 'exit_asleep' && live.name) return t('{computer} is not connected. This browser goes out only by it, so nothing opens until it is back.', { computer: live.name });
  if (live.state === 'exit_taken' && live.name) return t('{computer} does not lend its network to whoever drives this browser now, so nothing opens.', { computer: live.name });
  return wayWords(live.state, t) || t('The way out of this browser is not open ({code}).', { code: String(live.state || '') });
}
