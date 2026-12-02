// A SERVER NOTICE IN THIS DEVICE's WORDS, and THE NOTICE OF THIS PAGE's OWN PRESS (B-2083 unit B, lane lg-recovery — 主开发 r5539).
//   noticeWords(msg, t) — a `server-notice` frame worded by THIS device's t(): its {key, params} (a param may be WORDS, `{key, params}`,
//     said in this language before the sentence fills — lane setting-doors pick 2), then each sentence of `then` (one, or a list: the
//     pool press's parts — only the parts that hold a conversation), each worded the same way; a frame with no key says its English.
//   markOwnNotice(key) / takeOwnNotice(key) — a press made ON THIS PAGE whose notice goes to every page is said HERE by the press's own
//     reply (its words say more); the pool's notice of it is for every OTHER page. The page knows its own press by the press's OWN MARK:
//     the id it sends with the press, which the hub makes the notice's key — marked BEFORE the press is sent (a notice can arrive before
//     the reply), read once (taken), never a timer. At most 64 marks are kept (a press whose notice never comes leaves its mark behind).
// PURE apart from the one Set of marks; imports nothing.
const OWN = new Set();
const OWN_MAX = 64;

export function markOwnNotice(key) {
  if (typeof key !== 'string' || !key) return false;
  OWN.add(key);
  while (OWN.size > OWN_MAX) OWN.delete(OWN.values().next().value);
  return true;
}

/** true (and the mark gone) when `key` is the notice of a press made on this page */
export function takeOwnNotice(key) { return typeof key === 'string' && OWN.delete(key); }

/** a fresh mark for a press this page is about to send (letters, digits, - and _: the hub takes 6–40 of them) */
export function newPressMark(prefix = 'p') {
  return String(prefix).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 8) + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function noticeWords(msg, t) {
  const m = msg || {};
  const said = (ps) => Object.fromEntries(Object.entries(ps || {}).map(([k, v]) => [k, v && typeof v === 'object' && typeof v.key === 'string' ? t(v.key, v.params || undefined) : v]));
  if (!(m.i18n && typeof m.i18n.key === 'string' && m.i18n.key)) return m.text;
  const then = [].concat(m.i18n.then || []).filter((x) => x && typeof x.key === 'string' && x.key);
  return [t(m.i18n.key, said(m.i18n.params)), ...then.map((x) => t(x.key, said(x.params)))].join(' ');
}

/** THE COMMAND SANDBOX CARD in the reader's language (lane lg-providers, 主开发 r5751 / r6248 / r6378 / r6384): the card an
 *  Antigravity conversation shows when a command dies in the CLI's own sandbox, worded from the wrapper's structured record
 *  (`sandbox`: the CLI's failing words, the machine check's fact) — the SAME sentences, in English, as data/bin/agy-wrapper.js
 *  writes into the record's text (a suite holds the two equal). Only what is known, each with where it comes from: the CLI's
 *  Settings page's own sentence; the coordinator's measured runs on a machine of the report's kind (CLI 1.5.20, docs/kb-features.md):
 *  the default mode failed the first command and the agent's own second ask ran; «Never ask» ran it at once, with its plain cost;
 *  another harness; and, for whoever runs the machine, the check's answer. Never a mode offered as a cure, never a default.
 *  → one line. PURE: `t` is the page's own. */
export function sandboxCardWords(sandbox, t) {
  const s = sandbox || {}, f = s.fact && typeof s.fact === 'object' ? s.fact : null, why = String((f && f.why) || '').slice(0, 300);
  const check = !f || !f.state ? t('The machine check has no answer yet.')
    : f.state === 'refused' ? t('The machine check: a user namespace is granted here, but a nested process namespace cannot mount its own /proc ({why}).', { why })
      : f.state === 'userns-closed' ? t('The machine check\'s first step was refused: {why}; its nested /proc step was not tried.', { why })
        : f.state === 'ok' ? t('The machine check: a nested process namespace mounts its own /proc here, so this failure is not the one it checks.')
          : f.state === 'n/a' ? t('The machine check does not apply here ({why}).', { why })
            : f.state === 'no-check' ? t('No machine check is possible on this machine: {why}.', { why })
              : t('The machine check could not tell ({why}).', { why });
  return [
    t('Antigravity could not run that command: its command sandbox failed on this machine («{words}»).', { words: String(s.words || '').slice(0, 200) }),
    t('What is known: the CLI\'s Settings page says its automatic mode «runs terminal commands inside the terminal sandbox by default», and does not say what its other modes do.'),
    t('In a measured run on a machine like this one, the CLI\'s default mode failed the first command, and the agent\'s own second ask ran.'),
    t('In a measured run on such a machine, the mode «Never ask» ran the command at once — every tool is then approved without asking, with this account\'s rights.'),
    t('Another harness can do the command work here.'),
    t('For whoever runs this machine:'),
    check,
  ].join(' ');
}

/** B-882d (主开发 r7552): an Antigravity conversation that STOPPED after the vendor's error ended its turn — its words in the reader's
 *  language; `afterError.error` is the vendor's own words (another party's text: shown, never obeyed). */
export function afterErrorWords(afterError, t) {
  const e = String((afterError && afterError.error) || '').slice(0, 300);
  // r7701 (3): no promise of a start here — the wrapper cannot know the record's count; the stopped row and the resume bar say what
  // happens next, from the record (src/lib/stopped-why.js)
  return t('Antigravity stopped after the vendor\'s error: «{error}». Resume it to continue.', { error: e });
}
