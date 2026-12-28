// THIS SERVER'S OWN EXIT, IN WORDS (row B-1c15; the owner 2026-12-28 «D», 主开发 r18630) — PURE (node-imported by scripts/test-server-exit.mjs). The settings row «This server\'s exit: find it by itself» and its dialog say what is known,
// since when and by whom, and why nothing is known. LAW, as the exit check's: every sentence a person reads is the PAGE's, chosen by the answer's CODE; what a far side said rides after it as data. The refusals that name a profile's
// proxy (src/lib/browser-exit-words.js) have their own sentence here: this check goes by no proxy.
import { exitWords, exitKindWords, exitAgeText, joinSentences } from './browser-exit-words.js';

/** Who is asked, by its public name (the ids are src/browser-exit.js SERVICES'; `own` = the owner's check address). */
export const serviceName = (id, t) => (id === 'geojs' ? 'GeoJS' : id === 'ipwhois' ? 'ipwho.is' : t('your own exit check address'));

/** → { text, data, known } of one refusal of the check or the save. */
export function serverExitWords(code, t, { kind = '', status = 0, detail = '' } = {}) {
  const row = (text, data = '') => ({ text, data: String(data || ''), known: true });
  switch (code) {
    case 'exit_road_not_direct': return row(t('Browsers without a proxy of their own go out through a proxy here: this server\'s environment or your own browser configuration names one. A check from this server would name a place they do not go out from. Type it instead.'));
    case 'exit_url_unset': return row(t('Your own exit check address is empty, so there is nobody to ask. Type the place by hand.'));
    case 'exit_url_invalid': return row(t('Your own exit check address cannot be used. It must be a public https address with no user name or password in it.'));
    case 'exit_check_timeout':
    case 'exit_proxy_timeout': return row(t('The service did not answer in time. Try again later, or type the place by hand.'));
    case 'exit_check_refused':
    case 'exit_proxy_hung_up':
    case 'exit_check_failed': return row(t('The service could not be reached from this server. Try again later, or type the place by hand.'), detail);
    case 'exit_check_too_big': return row(t('The service answered more than this check reads (64 KiB).'));
    case 'exit_answer_unreadable': return row(joinSentences(exitKindWords(kind, t), t('Try again later, or type the place by hand.')), kind === 'status' && status ? String(status) : '');
    case 'exit_empty': return row(t('Give a time zone, a country, or both.'));
    case 'store_unread':
    case 'store_in_use': return row(t('VibeSpace\'s browser records cannot be read right now. Nothing was kept. Try again once they can be read.'));
    case 'agent_forbidden': return row(t('Only a person sets this server\'s exit. An agent\'s token cannot.'));
    case 'unavailable': return row(t('This server cannot check its exit.'));
    default: return exitWords(code, t, { kind, status, detail });   // the settings held, a time zone, a country code, a page out of date: the same sentences
  }
}
export function serverExitSay(code, t, extra = {}) { const w = serverExitWords(code, t, extra); return w.data ? `${w.text} (${w.data})` : w.text; }

/** «Japan · Asia/Tokyo» — the country by its name in the page's language (its code where the runtime has none). */
export function placeText(kept, lang = 'en') {
  if (!kept || kept.none) return '';
  let c = kept.country || ''; try { if (c) c = new Intl.DisplayNames([lang], { type: 'region' }).of(c) || c; } catch { /* the code */ }
  return [c, kept.timezone].filter(Boolean).join(' · ');
}

/** THE ROW'S LINE → { text, found } from the server's view ({ kept, auto, service, last, spent, direct, own }): what is known, how old it is and whose word it is; or what browsers show meanwhile and when VibeSpace asks. */
export function serverExitLine(v, t, { now = Date.now(), lang = 'en' } = {}) {
  if (!v || typeof v !== 'object' || v.unread) return { text: t('This server\'s exit could not be read.'), found: false };
  const k = v.kept, place = placeText(k, lang), age = (at) => exitAgeText(now - Number(at), t), clock = (v.own && v.own.timezone) || 'UTC';
  if (k && k.none) return { text: t('Cleared by you, {age}. Browsers show this server\'s own clock ({zone}), and VibeSpace does not look by itself.', { age: age(k.at), zone: clock }), found: false };
  const rests = k && !k.none && k.how === 'service' && v.direct === false;   // (src/browser-exit.js inForce)
  if (rests) return { text: joinSentences(t('{place}. Found {age}, and not used now: browsers without a proxy of their own go out through one here, which this server\'s environment or your own browser configuration names.', { place, age: age(k.at) }), t('They show this server\'s own clock ({zone}). If you know where that proxy goes out, type it.', { zone: clock })), found: false };
  if (k && k.by === 'itself') return { text: t('{place}. VibeSpace found this by itself: it asked {service}, {age}.', { place, service: serviceName(k.service, t), age: age(k.at) }), found: true };
  if (k && k.how === 'service') return { text: t('{place}. Kept by you after a check with {service}, {age}.', { place, service: serviceName(k.service, t), age: age(k.at) }), found: true };
  if (k && k.how === 'page') return { text: t('{place}. Taken by you from the computer you were at, {age}.', { place, age: age(k.at) }), found: true };
  if (k) return { text: t('{place}. Typed by you, {age}.', { place, age: age(k.at) }), found: true };
  const until = t('Until it is known, browsers show this server\'s own clock ({zone}).', { zone: clock }), say = (first) => ({ text: joinSentences(first, until), found: false });
  if (v.direct === false) return say(t('Not asked by itself: browsers here go out through a proxy that this server\'s environment or your own browser configuration names.'));
  if (v.auto !== true) return say(t('Not known, and VibeSpace does not look by itself.'));
  if (v.service && v.service.code) return say(t('Not asked: your own exit check address is empty or cannot be used.'));
  if (v.last) return say(t('{service} gave no answer, {age}. VibeSpace asks again after its own next start, a day later at the earliest.', { service: serviceName(v.last.service, t), age: age(v.last.at) }));
  if (v.spent === true) return say(t('Not known yet. VibeSpace asks again after its own next start, a day after its last ask at the earliest.'));   // (an ask that nobody answered yet, or that a stop of VibeSpace cut short)
  return say(t('Not known yet. VibeSpace asks once, after the next browser without a proxy has started.'));
}

/** WHAT «KEEP» SENDS → the route's body, or null: nothing to send, for it is a person's word already and stays the one it was. `now`: both fields · `kept`: the row in force · `read`: a check's answer read here
 *  { timezone, country, service } · `how`: where the fields come from. A place VibeSpace found, kept as it stands, is that service's answer confirmed by a person: from then on nothing writes over it by itself. */
export function keepOf({ now, kept = null, read = null, how = 'typed' }) {
  const same = (a, b) => !!a && !!b && (a.timezone || '') === (b.timezone || '') && (a.country || '') === (b.country || ''), k = kept && !kept.none && same(now, kept) ? kept : null;
  if (k && k.by === 'person') return null;
  const service = how === 'service' && same(now, read) ? read.service : k && k.how === 'service' ? k.service : null;
  return { timezone: now.timezone, country: now.country, how: service ? 'service' : how === 'page' ? 'page' : 'typed', ...(service ? { service } : {}) };
}
/** …and «Let VibeSpace find it» is offered over a person's word, and only where it would ask then: the switch on, the road this server's own, a service there to be asked */
export const offersOwnAsk = (view) => !!(view && view.kept && view.kept.by === 'person' && view.auto === true && view.direct === true && !(view.service && view.service.code));
