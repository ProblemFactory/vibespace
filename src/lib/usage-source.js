// WHERE A QUOTA READING CAME FROM — PURE (no DOM, no imports; `t` is injected
// so the same rules can be pinned in node).
//
// 2026-09-07. Every panel used to say only "Updated 3min ago", which was the
// one sentence the readings-by-slot incident could not survive: a member whose
// login had been WIPED five days earlier showed a freshly-updated panel,
// because a hot-switched session's readings kept being filed under the account
// it was SPAWNED on. The number was real, it just belonged to somebody else.
// So a panel now says WHO produced its latest reading, and a member that
// cannot produce readings at all says so with the age of its last real one.
//
// The `source` values are the ones the writers stamp (rate-limit-capture,
// markLimitBanner, refreshViaCliPanel, data/bin/vibespace-usage, the two codex
// snapshot writers, the wall demotion). An UNKNOWN value is named verbatim
// rather than bucketed — a new producer must be visible, not silently labelled
// "session".
//
// A PRODUCER THAT EXISTS MUST HAVE A NAME (2026-09-07 r3, reproduced): the
// codex writers stamped nothing, so every codex panel said "via unknown — No
// producer recorded this reading" about the only codex producer there is. The
// verbatim-unknown rule is for a producer we have not MET; using it on one we
// ship is the honesty feature lying. The stamp belongs at the write, where the
// channel is known — never inferred here from the shape of the snapshot.

/** @returns {{key:string, label:string, tip:string}} */
export function readingSource(source, { corroborated = undefined, t = (s) => s } = {}) {
  const s = String(source || '') || null;
  switch (s) {
    case 'on-demand':
      return { key: 'panel', label: t('own /usage panel'), tip: t("Read by running Claude's own /usage for this account's credentials — the account names itself.") };
    // B-ff9d: a read made with ANOTHER machine's credentials — for an account that machine holds (hid:aid), or for that machine's
    // own login ('on-demand-remote', said verbatim until here): never «own /usage panel». Each has two roads (src/usage-routes.js):
    // the device agent reads it there, or — when the device does not answer — this hub reads it with the token read from there
    case 'on-demand-held':
      return { key: 'remote-panel', label: t('read through the machine that holds it'), tip: t("Read with the credentials the machine that holds this account keeps for it — by that machine, or by this hub with them when that machine does not answer. The account names itself.") };
    case 'on-demand-remote':
      return { key: 'remote-panel', label: t("that machine's own login"), tip: t("Read with the login that machine signed in with — by that machine, or by this hub with that login's token when the machine does not answer.") };
    case 'control':
      return { key: 'control', label: t('own session'), tip: t("A live session on this account's credentials answered a usage request.") };
    case 'passive':
    case 'statusline': // lane ui-language (the walk's usage-10): the status line's own stamp printed raw («来自 statusline»)
      return { key: 'session', label: t('own session'), tip: t("The status line of a terminal session running on this account's credential slot.") };
    case 'remote-statusline':
      return { key: 'remote', label: t('session on another machine'), tip: t('Harvested from a remote host that ran this account.') };
    case 'rate-limit-event':
      return { key: 'session', label: t('own session'), tip: t("A live session on this account's credential slot reported its own quota.") };
    // The two CODEX producers (2026-09-07 r3). They existed all along and were
    // rendered "via unknown" because nothing stamped them: `normalizeCodexRateLimit`
    // is a pure payload mapper, so the channel has to be named at the write.
    case 'codex-rate-limits':
      return { key: 'session', label: t('own session'), tip: t("A live Codex session on this account's credential slot pushed its own rate limits.") };
    // lane reset-path: the short-lived codex app-server a person's reset credit ran through from the
    // Agents list (no conversation could carry it) — its post-consume read, on the account's own login
    case 'codex-reset-helper':
      return { key: 'helper', label: t('reset-credit helper'), tip: t("Read right after a reset credit was used from the Agents list, by a short-lived Codex helper process on this account's own login.") };
    case 'codex-rollout':
      return { key: 'transcript', label: t('session transcript'), tip: t('Read from a recent Codex session transcript on this machine — as fresh as that session\'s last turn, not as of now.') };
    case 'limit-banner':
    case 'stream': // lane agy-wall-signal: a conversation's own refusal, read as the limit spent until its stated reset
      return { key: 'banner', label: t('own session (limit hit)'), tip: t("A session on this account's credential slot was refused by the limit.") };
    case 'wall':
      return { key: 'wall', label: t('marked spent'), tip: t('Not a reading: this account refused a turn, so the bucket was marked spent until its reset.') };
    case null:
      return { key: 'unknown', label: t('unknown'), tip: t('No producer recorded this reading.') };
    default:
      // a NEW writer must show up, never be absorbed into "own session"
      return { key: 'other', label: s, tip: t('Unrecognised reading source — reported verbatim.') };
  }
}

/** The corroboration suffix, when we have an opinion. NEVER decides anything —
 *  the reading is keyed by the credential slot; this only reports whether the
 *  OTel observation (the identity the CLI cached at SPAWN) agreed. */
export function corroborationNote(corroborated, { t = (s) => s } = {}) {
  if (corroborated === true) return t('corroborated');
  if (corroborated === false) return t('not corroborated');
  return null;
}

/** A member whose credentials are gone/expired cannot produce readings, so its
 *  panel must date the last REAL one instead of implying it is current.
 *  @param login {state, since} from /api/usage `logins`
 *  @returns null when the login is live (nothing to say) */
export function staleSince(login, fetchedAt, { t = (s) => s, now = Date.now() } = {}) {
  if (!login || login.state === 'live' || login.usable) return null;
  const what = login.state === 'wiped' ? t('signed out')
    : login.state === 'expired' ? t('login expired')
      : login.state === 'missing' ? t('no credentials')
        : t('credentials unreadable');
  // `since` is when the login died; `fetchedAt` is the newest reading on file.
  // A reading NEWER than the death is, by construction, not this account's —
  // say so rather than dating it (that is the whole incident in one line).
  const suspect = !!(login.since && fetchedAt && fetchedAt > login.since);
  return { what, since: login.since || null, suspect, fetchedAt: fetchedAt || null };
}

/** Absolute day+time for a "stale since" stamp — a relative "5 days ago" is
 *  the wrong unit for something that will never move again. */
// THE PAGE'S FORMATTER, handed in by app.js at boot (src/lib/page-time.js `when` — lane ui-language: this module imports nothing,
// so the page gives it the ONE formatter instead of each call site choosing a locale). A node suite that sets none keeps the
// injected-locale rendering below.
let PAGE_WHEN = null;
export function setStampFormatter(fn) { PAGE_WHEN = typeof fn === 'function' ? fn : null; }
export function stampText(ts, { locale = undefined } = {}) {
  if (!ts) return '—';
  if (PAGE_WHEN) return PAGE_WHEN(ts);
  // page-time: the injected-locale rendering a node suite pins (the page hands in page-time's `when` above)
  try { return new Date(ts).toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return new Date(ts).toISOString(); }
}

// ── PAID OVERAGE (docs/design-account-hardening.md §1.4 + D3) ────────────────
// `cache.overage` has been captured from the CLI's own rate_limit_event since
// 2.289.0 and was read by NOBODY: the panels showed a donut under 100% while
// every token on that account was billed pay-per-use, and `accountRemaining()`
// therefore ranked it as the member with the MOST headroom. The verdict itself
// is the PURE `overageState` in src/spend-authorizer.js — the same function the
// spend authorizer and the pool's voluntary-target rule ask, so a panel can
// never disagree with the gate. This only picks the words.
// Returns null when there is nothing to say ('no' AND 'unknown' — ignorance is
// not a claim), so a caller can `if (chip)`.
//
// A MONEY ICON, NOT A SENTENCE (2.369.189, the owner on the Agents roster,
// looking at a row that read "正在使用付费溢出额度" beside its next-usable column:
// "这啥玩意啊 不如显示个钱的图标"). Both states draw the SAME compact chip —
// UI_ICONS.money + ONE short word (`label`: Credits / 按量 / 従量) — and the
// whole sentence moves into `tip` (the chip's title AND aria-label, so a screen
// reader and the incident bundle still get the words, never only a colour):
//   kind 'inUse'   — fresh evidence that money is being spent NOW (warning tone)
//   kind 'credits' — the org merely ALLOWS it past 100 % (dim; the pool ranks
//                    such a member last — account-pool-auto `creditsIds`)
// `money` = the period's spend when the payload has it ('' otherwise); it rides
// the tip, never the chip. The HTML is `creditsChipHtml` below — ONE builder
// for every surface (the roster rows, the usage popup).
// the default `t` fills {params} like the real one (the tip carries `{money}`)
const tIdent = (s, p) => (p ? String(s).replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : s);
export function overageChip(state, { t = tIdent, turnsAllowed = false } = {}) {
  if (!state) return null;
  if (state.inUse === 'yes') {
    const money = state.spend
      ? `$${state.spend.used.toFixed(2)}${state.spend.limit ? ` / $${state.spend.limit.toFixed(2)}` : ''}`
      : '';
    return {
      kind: 'inUse', dim: false,
      label: t('Credits'),
      money,
      tip: [
        t('Using paid overage credits — this account’s subscription quota is spent and its requests are billed pay-per-use.'),
        money ? t('Spent this period: {money}.', { money }) : '',
        // lane ui-needs-a-button (closure 4): the tip says what spend.allowOverageTurns does NOW (the usage popup passes it)
        turnsAllowed ? t('Automatic turns still run on this account while it bills paid overage (its Spending setting allows them).') : t('Automatic turns are refused on this account while it bills paid overage (a Spending setting can allow them).'),
      ].filter(Boolean).join(' '),
    };
  }
  // USAGE CREDITS, VISIBLE BEFORE THEY ARE SPENT (B-ad05): an org whose extra
  // usage is enabled keeps serving past 100 % on pay-per-use billing — and the
  // owner learned that from the bill, because the chip above waits for
  // `inUse`. A DIM chip (kind 'credits') says it while the donuts are still
  // friendly; the pool ranks such a member below every member with quota left.
  if (state.mode === 'allowed') {
    return {
      kind: 'credits', dim: true,
      label: t('Credits'),
      money: '',
      tip: t('Extra usage is enabled on this org: requests past 100 % are billed pay-per-use. The pool moves conversations onto it only when no member has quota left.'),
    };
  }
  return null;
}

/** The chip's state word for `data-credits` (a machine-readable fact on the
 *  element: the incident bundle and the suites read it, never the colour). */
export function creditsState(chip) {
  return !chip ? '' : chip.kind === 'inUse' ? 'in-use' : 'allowed';
}

// the local escaper — this module imports nothing; a caller passes its own
// `escHtml` (utils.js) and this default is the same strict set, never identity
const escLocal = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** THE ONE credits chip, as HTML ('' when there is nothing to say). `icon` is
 *  UI_ICONS.money (injected: this module imports nothing). role="img" +
 *  aria-label = the WHOLE sentence is what assistive tech reads; the word is
 *  paint for the sighted. A live surface must PATCH an existing chip from
 *  these same fields (manage-agents.js `patchCreditsSlot`), never re-create it. */
export function creditsChipHtml(chip, { esc = escLocal, icon = '' } = {}) {
  if (!chip) return '';
  return `<span class="credits-chip" data-credits="${esc(creditsState(chip))}" role="img" aria-label="${esc(chip.tip)}" title="${esc(chip.tip)}">${icon}<span class="credits-chip-word">${esc(chip.label)}</span></span>`;
}

// ── SPEND CONTROL (the §1.4 row's THIRD field, r4) ──────────────────────────
// codex's `spend_control_reached` was captured and read by NOBODY, exactly as
// `cache.overage` had been — and it is worse to miss on a panel, because the
// donuts stay friendly: nothing marks a window spent, so the account ranks as
// the one with the most headroom while every request it serves is REJECTED.
// The verdict is the PURE `spendControlState`, the same one the authorizer
// asks, so the chip and the gate cannot disagree. Returns null when there is
// nothing to say ('no' AND 'unknown').
export function spendControlChip(state, { t = (s) => s } = {}) {
  if (!state || state.reached !== 'yes') return null;
  return {
    label: t('spend control reached'),
    tip: t('This account has reached its spend control, so its requests are rejected — automatic turns on it are refused.'),
  };
}

// ── LIMITS, NOT BUCKETS (B-9213 / B-8b12) ───────────────────────────────────
// An account can hold SEVERAL limits at once — measured on this instance, one
// codex conversation pushed three (`codex`, `GPT-5.3-Codex-Spark`, `premium`),
// and the panel used to show whichever spoke last. It can also hold a window
// that has NOT STARTED, whose "reset time" is `now + duration` on every read;
// printing that as a precise instant is how a banked reset looked consumed.
//
// The rules live in `src/quota-model.js` (PURE, bundled). These two helpers are
// the CLIENT's share of them: the panels ask what a bucket may SAY, they do not
// re-derive what it IS.

/** Has this window not started yet? Reads the stamp the ONE write path puts on
 *  every projected bucket — never a re-derivation from the numbers, because the
 *  client has no idea WHEN the vendor answered. */
export function windowNotStarted(b) { return !!(b && typeof b === 'object' && b.state === 'empty'); }

/** What a not-yet-started window prints where a reset time would go. A window
 *  the vendor has not opened has no deadline to show, and saying "resets in
 *  4h 59m" about it is a number that will still say "4h 59m" tomorrow. */
export function windowNote(b, { t = (s) => s } = {}) {
  return windowNotStarted(b) ? t('starts on first use') : null;
}

// A RESET NOT YET CONFIRMED (lane reset-unproven, owner 2026-10-30: «reset 了但没证实的账号要展示的像是 reset 了的账号而不是
// reset 之前的状态»). The verdict is the model's (`windowDisplay`, src/quota-model.js); these two are how a surface draws
// it — every bucket a surface renders goes through `bucketView` first, and none decides «the reset passed» itself.
const fillParams = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));

/** ONE BUCKET AS A SURFACE DRAWS IT. `model` = src/quota-model.js (injected — this file imports nothing), `reading` =
 *  the stored bucket, `est` = the dead-reckoning estimate for it (or null), `nowMs` = the clock, `readAt` = when the
 *  reading was taken (the file's `fetchedAt`). A bucket whose reset has LANDED with nothing newer is drawn RESET:
 *  `reading` comes back at 0 % used (the stale pre-reset number is never drawn) and `est` survives only when the
 *  estimator has rolled past that reset itself (its own reset is later, and it counted something) — a pre-roll estimate
 *  is the stale number again. → { display, reading, est, unconfirmed } */
export function bucketView(model, reading, est, nowMs, { readAt = null } = {}) {
  const display = model.windowDisplay(reading, nowMs, { readAt });
  if (display.state !== 'reset-unconfirmed') return { display, reading, est: est || null, unconfirmed: false };
  const sec = (v) => { const n = Number(v) || 0; return n > 1e12 ? n / 1000 : n; };
  // …or the estimate counts from a person's reset claim itself (`claimedAt`, lane account-reset-door r2: the estimator
  // re-bases a claimed lane at the claim — its burn since, never the pre-claim anchor's number)
  const rolled = !!est && (sec(est.resetsAt) > sec(reading.resetsAt) || Number(est.claimedAt) > 0) && Math.round((Number(est.utilization) || 0) * 100) > 0;
  const zero = { ...reading, utilization: 0, ...(reading.usedPercent != null ? { usedPercent: 0 } : {}) };
  // 主开发 r8808 (10): a part a SERVED try confirmed — reset, a conversation ran on it; never «unconfirmed», never a number nobody read
  if (Number(reading.servedAt) > 0) return { display, reading: zero, est: null, unconfirmed: false, served: Number(reading.servedAt) };
  return { display, reading: zero, est: rolled ? est : null, unconfirmed: true };
}

/** A GUESSED MARK IN A PERSON's WORDS (主开发 r8321 (3), lane bl-accounts): Anthropic refused a request without naming its limit,
 *  and the hub booked the turn's model family's own cap by a guess (`guess` 'cap'), or — a family with no cap of its own — kept
 *  the account off for that model until the reset (`guess` 'unnamed'). The stored bucket carries `guess` (quota-model markGuessed);
 *  a reading that states the lane ends it. `name` = the bucket's words (a cap's «Opus weekly limit»). → '' or the sentence */
export function guessText(bucket, { t = fillParams, name = null } = {}) {
  const g = bucket && bucket.guess;
  if (g !== 'cap' && g !== 'unnamed') return '';
  const what = String(name || (bucket && bucket.name) || '').trim() || t('this model');
  return g === 'unnamed'
    ? t('{what}: refused without a named limit — kept off this account for that model until its reset; other models still use it', { what })
    : t('{what}: a guess — Anthropic refused without naming a limit; other models still use this account, and its next reading settles it', { what });
}

/** The instant a bucket reset, in this device's words: today ⇒ the time, else the date + time. */
export function resetInstantText(ms, nowMs = Date.now(), { locale = undefined } = {}) {
  const d = new Date(Number(ms)), n = new Date(Number(nowMs));
  if (!Number.isFinite(d.getTime())) return '';
  if (PAGE_WHEN) return PAGE_WHEN(Number(ms), { now: Number(nowMs) });
  // page-time: the injected-locale rendering a node suite pins (the page hands in page-time's `when` — setStampFormatter)
  const time = d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  // page-time: (the same fallback's date half)
  return d.toDateString() === n.toDateString() ? time : `${d.toLocaleDateString(locale, { month: 'short', day: 'numeric' })} ${time}`;
}

/** The words of an unconfirmed reset — «reset <time> · unconfirmed — confirms when a session uses it» — or ''. A lane a
 *  PERSON marked reset (its reading carries `claimedAt` — lane account-reset-door K3) says that, at that time, in the claim
 *  dialog's own words: what confirms it is the next refresh, never «when a session uses it». */
export function unconfirmedText(view, { t = fillParams, nowMs = Date.now(), locale = undefined } = {}) {
  if (!view || !view.unconfirmed) return '';
  const claimedAt = Number((view.reading && view.reading.claimedAt) || view.claimedAt) || 0;
  if (claimedAt > 0) return t('marked reset by you at {time} — the next refresh confirms or corrects it', { time: resetInstantText(claimedAt, nowMs, { locale }) });
  return t('reset {time} · unconfirmed — confirms when a session uses it', { time: resetInstantText(view.display.resetAt, nowMs, { locale }) });
}

/** THE NO-5h ROW'S TWO RINGS (lane usage-two-rings r2, owner 2026-11-05 18:40 PT: 「我是说没有 5h 就显示 7d+fable」): a
 *  reading without a 5h window — lifted (`fiveHourAbsent`) or simply absent — shows the account's OTHER limit, the
 *  model-scoped weekly cap (`scopedWeekly[]`, e.g. Fable), beside its 7d: never a 5h ring nobody measured, never one
 *  ring. The ORDER is this one constant; both twins (the taskbar row, the Agents roster) read it, so it flips in one line. */
export const NO5H_RINGS = ['7d', 'cap'];

/** A cap's estimate by its name (case-insensitive) — the lookup the roster has always made. */
const scopedEstOf = (estSel, name) => (estSel?.scopedWeekly || []).find((x) => String(x?.name || '').toLowerCase() === String(name || '').toLowerCase()) || null;

/** the one word that tells a model from its kin: «Fable», «Opus», «Spark» of «GPT-5.3-Codex-Spark» (its first letters are those of every model of that account: three readers took «GP» for all of them) */
export const capWord = (name) => { const xs = String(name || '').trim().split(/[\s-]+/).filter(Boolean), own = xs.filter((w) => /[a-z]/i.test(w) && !/^(gpt|codex|claude|gemini)$/i.test(w)); return own[own.length - 1] || xs[0] || ''; };

/** A READING'S OWN CAPS (lane usage-two-rings r5): every model-scoped cap the reading CARRIES — `scopedWeekly[]`, in its
 *  order — whatever the harness: two letters in the hole, the cap's name in the donut's tooltip, the row's reading instant
 *  (no `readAt`). A Codex account's Spark limit (codex-quota scope 'model', projected here by quota-model `toLegacyView`) is
 *  drawn from this list. capRing builds on the same list for a harness whose not-read cap only the ⟳ read can answer
 *  (Claude): its words, its lead, its not-read placeholder.
 *  → [{ state: 'read', label, name, tipName, bucket, est }] */
export function readingCaps(reading, estSel) {
  return (Array.isArray(reading?.scopedWeekly) ? reading.scopedWeekly : []).filter((sc) => sc && typeof sc === 'object').map((sc) => {
    const name = String(sc.name || '?');
    return { state: 'read', label: (capWord(name) || name).slice(0, 2), name, tipName: name, bucket: sc, est: scopedEstOf(estSel, sc.name) };
  });
}

/** THE CAP RING — ONE builder for both twins (the taskbar row draws it as its second ring, the roster as its cap donuts)
 *  for a harness whose not-read cap only the ⟳ on-demand read can answer (its caps row `scopedCapsOnDemand` — Claude):
 *  which bucket, its label, its STATE and its words. It reads the limit set exactly as the popup's scoped sections do —
 *  `readingCaps` (the reading's own list), its reading instant `scopedFetchedAt || fetchedAt` — and asks no vendor anything
 *  (§ban-safety: a cap no reading has named is answered by the ⟳ on-demand refresh alone, never by a call of this builder).
 *  `pair` = utils' `estDisplayPair` (injected: this module imports nothing). TWO states — read, and not read (r4):
 *   - 'read'   the reading names a cap — several ⇒ the one that EXHAUSTS FIRST leads (the popup's phone-chip rule: the
 *              highest effective %, a window not started never leads); `rest` = the others, worst-first order kept stable;
 *              `all` = every cap in the READING's order (a row WITH a 5h window draws them so, in these words);
 *              the full name rides the tooltip (`tipName`: «Fable weekly limit: 42% · resets …»),
 *              two letters sit in the hole
 *   - 'unread' no cap in the reading — an EMPTY track that says the FACT of the last read, never an absence: no ⟳ read of
 *              the set ⇒ «model-scoped weekly cap (e.g. Fable): no data yet — press ⟳»; a ⟳ read that named no cap
 *              (`scopedFetchedAt`, = `lastReadAt`) ⇒ «… the last ⟳ (<when>) returned no cap figure — press ⟳ to read
 *              again» (r5: the READ's result, never «no cap»); the cap's own name and two letters when an older reading's
 *              estimate still names it, else t('cap') (r5: zh / ja «限», the character of 上限 / 制限 — one glyph the hole
 *              holds); on-demand refresh off in Settings ⇒ the popup's own sentence for that (⟳ cannot read it again)
 *  r3's third state — 'none', a slash + «no model-scoped cap on this account» on an empty ⟳ read — is WITHDRAWN (r4): an
 *  empty list proves nothing (quota-model `authoritativeScopesOf`, B-9f4b: «indistinguishable from "my scoped parsing
 *  broke"» — a drifted panel line, a limit with no name), and the enumeration mark never survives storage, so the client
 *  cannot tell «enumerated and empty» from «lost parse». A proven absence needs a persisted verdict, not this ring.
 *  → { state, label, tip, tipName, name, bucket, est, readAt, lastReadAt, view, pair, pct, rest, all } */
export function capRing(model, reading, estSel, nowMs, { pair, t = fillParams, refreshOff = false } = {}) {
  const readAt = (reading && (reading.scopedFetchedAt || reading.fetchedAt)) || null;
  const caps = readingCaps(reading, estSel).map((c) => {
    const view = bucketView(model, c.bucket, c.est, nowMs, { readAt });
    const p = pair(view.reading, view.est);
    const pct = Math.round((view.reading?.utilization || 0) * 100);
    const tipName = t('{name} weekly limit', { name: c.name });
    return { ...c, tipName, readAt, view, pair: p, pct, eff: windowNotStarted(c.bucket) ? -1 : (p.estPct ?? pct) };
  });
  if (caps.length) {
    const lead = caps.reduce((a, b) => (b.eff > a.eff ? b : a));
    return { ...lead, rest: caps.filter((c) => c !== lead), all: caps };
  }
  const known = (estSel?.scopedWeekly || []).find((x) => x && x.name)?.name;
  const what = known ? t('{name} weekly limit', { name: String(known) }) : t('model-scoped weekly cap (e.g. Fable)');
  const lastReadAt = Number(reading?.scopedFetchedAt) > 0 ? Number(reading.scopedFetchedAt) : null; // a ⟳ read that named no cap: a FACT, never a verdict
  return { state: 'unread', label: known ? capWord(known).slice(0, 2) : t('cap'), name: known || null, readAt, lastReadAt, rest: [], all: [],
    tip: refreshOff ? t('Model-scoped weekly limits (e.g. Fable) aren’t in the passive feed — on-demand refresh is off')
      : `${what}: ${lastReadAt ? t('the last ⟳ ({when}) returned no cap figure — press ⟳ to read again', { when: resetInstantText(lastReadAt, nowMs) }) : t('no data yet — press ⟳')}` };
}

/** The panel row for every limit an account holds, served-model first.
 *  `set` is a typed LimitSet (src/quota-model.js — `limitsOfCache` lifts a
 *  stored snapshot into one). Each row carries its OWN producer and age,
 *  because three limits on one account are three separate readings and
 *  "Updated 3min ago" on the panel header describes only the newest. */
export function limitRows(model, set, { modelName = null, family = null, t = (s) => s, nowMs = Date.now() } = {}) {
  if (!model || !set) return [];
  return model.orderLimits(set, { model: modelName, family }).map((l) => ({
    limitId: l.limitId,
    label: model.limitLabel(l),
    scope: l.scope,
    state: model.limitState(l),
    source: l.source || null,
    sourceLabel: l.source ? readingSource(l.source, { t }).label : null,
    fetchedAt: l.fetchedAt || null,
    windows: model.windowsOf(l).map((w) => ({
      kind: w.kind, usedPct: w.usedPct, resetsAt: w.resetsAt, state: w.state,
      display: model.windowDisplay(w, nowMs), // a window whose reset landed is drawn reset — 0 % used, unconfirmed (lane reset-unproven)
      note: w.state === 'empty' ? t('starts on first use') : null,
    })),
  }));
}

/** THE CODEX ⟳'S ANSWER IN ONE SENTENCE (lane reset-path R4, the owner: the press refreshed the cache and
 *  nothing said so). `a` = POST /api/usage/codex-refresh's answer (null = the server never answered).
 *  → { text, error } — the reading (whose, each window's use and reset, the stored credits), the wrapper's
 *  refusal, the timeout, or the missing session, BY NAME. `fmtTime(sec)` words an instant on this device. */
/** B-ef83 r1648 (d): THE SPEND LEDGER'S LOCK, said where the owner looks at usage — `sl` = /api/usage's `spendLedger`
 *  ({state: 'unlocked' | 'refused', error}, or null): the sentence of the note, or null when there is nothing to say. */
export function spendLedgerNote(sl, { t = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m)) } = {}) {
  if (!sl || typeof sl !== 'object') return null;
  const code = String(sl.error || '?').slice(0, 40);
  if (sl.state === 'refused') return t('Turns nobody typed are held — VibeSpace cannot write the lock of their record ({code}); they start again by themselves once it can', { code });
  if (sl.state === 'unreadable') return t('Turns nobody typed are held — the lock of their record is there and cannot be read ({code}); they start again by themselves once it reads', { code });   // r1801 (1)
  if (sl.state === 'unlocked') return t('Turns nobody typed are counted without the lock of their record — the data folder refuses it ({code}); VibeSpace asks again every minute', { code });
  return null;
}
export function codexRefreshToast(a, { t = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m)), fmtTime = (sec) => new Date(sec * 1000).toISOString() } = {}) {
  const who = (x) => (!x || !x.name || /^__global/.test(String(x.name)) ? t('CLI login') : String(x.name));
  if (!a || typeof a !== 'object') return { error: true, text: t('Codex ⟳: the server did not answer — try again') };
  if (a.ok) {
    const parts = [];
    for (const [label, w] of [['5h', a.reading && a.reading.fiveHour], ['7d', a.reading && a.reading.sevenDay]]) {
      if (!w || w.usedPercent == null) continue;
      const pct = Math.round(Number(w.usedPercent));
      parts.push(w.notStarted ? t('{label} {pct}% · starts on first use', { label, pct }) : w.resetsAt ? t('{label} {pct}% · resets {time}', { label, pct, time: fmtTime(w.resetsAt) }) : t('{label} {pct}%', { label, pct }));
    }
    const n = Number.isFinite(Number(a.resetCredits)) && a.resetCredits !== null ? Number(a.resetCredits) : null;
    const credits = n === null ? '' : ' · ' + (n === 1 ? t('1 reset credit stored') : t('{n} reset credits stored', { n }));
    return { error: false, text: (parts.length ? t('Codex · {account}: {windows}', { account: who(a), windows: parts.join(' · ') }) : t('Codex · {account}: read — the reply named no usage window', { account: who(a) })) + credits };
  }
  if (a.code === 'no_live_session') return { error: true, text: a.key ? t('No Codex chat session on {account} is running — the read rides its own app-server', { account: who(a) }) : t('Needs a running Codex chat session (the read rides its own app-server)') };
  if (a.code === 'payer_unknown') return { error: true, text: t('Codex ⟳: pool {account} cannot say right now which account it is on, so nothing was read. Try again in a moment.', { account: who(a) }) };   // B-b189
  // B-87fd follow: the running conversation's held member cannot be named — nothing was read, by THAT reason (never «no session»)
  if (a.code === 'holder_unknown') return { error: true, text: a.name && !/^__global/.test(String(a.name)) ? t('Codex ⟳ on {account}: VibeSpace cannot tell which account the running Codex conversation uses, so nothing was read', { account: who(a) }) : t('Codex ⟳: VibeSpace cannot tell which account the running Codex conversation uses, so nothing was read') };
  if (a.code === 'timeout') return { error: true, text: t('Codex ⟳ on {account}: no answer from its codex within {sec} s', { account: who(a), sec: Math.round((Number(a.timeoutMs) || 20000) / 1000) }) };
  return { error: true, text: t('Codex ⟳ on {account} failed — {reason}', { account: who(a), reason: String(a.error || a.code || '?').slice(0, 160) }) };
}
