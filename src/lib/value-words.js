// THE ONE DOOR FROM A STORED VALUE TO A WORD (lane ui-language pick 2, the UI walk's L1 list — the owner 2026-11-13:
// «走查一下所有界面找到可优化的布局，提示文本等»). A protocol / stored value (a message's role, a stop reason, an effort
// level, a job's state, a vault act …) stays EXACTLY what it is on the wire and in storage; the page words it HERE, at
// display, in the reader's language (docs/kb-design-lessons.md §16 — «never a protocol value translated in storage»).
// A value this table does not know is shown as itself — a newer CLI's value is never hidden, never mis-worded.
//
// PURE: `t` is injected (the i18nKey literals below are what scripts/i18n-extract.mjs reads; ② of test-ui-language holds
// their zh + ja rows). Where a set already had its table, the door READS that table — it never keeps a twin:
//   job-state → src/job-model.js STATE_WORDS.
// test-ui-language ⑥ holds every set whose values the tree lists (session-status STATES / URGENCIES, backend-caps
// response styles, job-model GLYPH, themes BUILTIN_THEMES …) fully worded, and reds a code-named field drawn raw.
import { STATE_WORDS as JOB_STATE_WORDS } from '../job-model.js';
import { codexWindowTokens, CODEX_WINDOW_K } from '../harness-settings.js';   // PURE (CJS): the one rule of codex.contextWindow
import { termOwedNote } from './jobs-layout.js';   // PURE: a stop whose signal did not go, worded from its fact

const i18nKey = (s) => s;

export const VALUE_SETS = Object.freeze({
  // a message's author (the Messages API's roles + the normalizer's tool rows)
  'msg-role': Object.freeze({ user: i18nKey('You'), assistant: i18nKey('msg-role::Assistant'), system: i18nKey('System'), tool: i18nKey('msg-role::Tool') }),
  // why a model turn ended (the Messages API's stop_reason)
  'stop-reason': Object.freeze({
    end_turn: i18nKey('Finished normally'), tool_use: i18nKey('Paused to use a tool'), max_tokens: i18nKey('Reached the output limit'),
    stop_sequence: i18nKey('Reached a stop sequence'), refusal: i18nKey('Declined'), pause_turn: i18nKey('Paused mid-turn'),
    model_context_window_exceeded: i18nKey('Context window full'),
  }),
  // the usage's service tier
  'service-tier': Object.freeze({ standard: i18nKey('service-tier::Standard'), priority: i18nKey('Priority tier'), batch: i18nKey('service-tier::Batch'), flex: i18nKey('service-tier::Flex') }),
  // a conversation's board status (src/session-status.js STATES / URGENCIES)
  'session-state': Object.freeze({ working: i18nKey('working'), 'needs-input': i18nKey('needs input'), blocked: i18nKey('blocked'), review: i18nKey('review'), done: i18nKey('done') }),
  // …and what only a terminal shows, by its program's own word (row B-1c52: src/terminal-says.js): no agent sets it
  'terminal-state': Object.freeze({ waits: i18nKey('waits for you'), idle: i18nKey('terminal-state::idle'), running: i18nKey('terminal-state::running') }),
  urgency: Object.freeze({ low: i18nKey('low'), normal: i18nKey('normal'), high: i18nKey('high'), urgent: i18nKey('urgent') }),
  // a Background Work job: who may see / control it, how a run ended, what started it (src/jobs.js)
  'job-access': Object.freeze({ session: i18nKey('this conversation only'), group: i18nKey('its task group'), all: i18nKey('every conversation') }),
  'job-cause': Object.freeze({
    ok: i18nKey('finished'), 'ok(until-output)': i18nKey('finished (its output appeared)'), interrupted: i18nKey('stopped'), timeout: i18nKey('timed out'),
    error: i18nKey('failed'), 'oom-bound': i18nKey('ended at its memory limit'), oom: i18nKey('out of memory'),
    update_window: i18nKey('ended by a VibeSpace update'), 'wrapper-mismatch': i18nKey('ended: its runner changed'),
  }),
  'job-trigger': Object.freeze({
    manual: i18nKey('started by hand'), boot: i18nKey('started at boot'), schedule: i18nKey('on its schedule'), 'restart-policy': i18nKey('restarted by its policy'),
    'update-rerun': i18nKey('rerun after an update'), 'vault-approved': i18nKey('after you approved its secret'), 'vault-unlocked': i18nKey('after the vault was unlocked'),
    'storage-back': i18nKey('after its storage came back'),   // 主开发 r7317 (5): a run that waited on its folder's storage
    'identity-read': i18nKey('after VibeSpace could read when programs start here'),   // B-8e39: a start that waited for the hub to read how this machine tells a program's start
  }),
  // a Stop that waits, by the code its answer carries (`waits`, src/jobs.js): the one with a sentence of its own; `signal` is worded from its fact (stopWaitsWords below)
  'stop-waits': Object.freeze({
    record: i18nKey('The stop waits: its process record has not been read yet, so nothing is signalled until it reads. A VibeSpace restart before then forgets this stop: press Stop again.'),   // row B-1ec1 slice A (主开发 r14118 S1)
  }),
  // an owner's act on an automation key (src/server/automation-engine.js) — the audit's verb column
  'vault-act': Object.freeze({
    'key.mint': i18nKey('created this key'), 'key.revoke': i18nKey('revoked this key'), 'key.grant': i18nKey('granted this key'),
    'key.ungrant': i18nKey('took this key back'), 'key.scopes': i18nKey('changed what it may do'), 'key.limits': i18nKey('changed its limits'),
    'key.reach': i18nKey('changed who may use it'), 'key.except': i18nKey('changed its exceptions'), 'key.only': i18nKey('changed «this group only»'), 'key.prune': i18nKey('pruned its grants'),
    'key.undone': i18nKey('took back what you had just given: the disk did not save it'),   // B-574d: the hub's own line
  }),
  // the codes VibeSpace's own hints ask an agent to use when a site blocks a browser (src/browser-switch.js)
  'browser-claim': Object.freeze({ 'sign-in-refused': i18nKey('it refused to sign in in this browser') }),
  // a channel account's push declaration (src/channel-caps.js PUSH_CLAIMS) — the option says what it does, never the raw value
  'push-claim': Object.freeze({
    unknown: i18nKey('Not declared (default) — a push only starts a check'), shared: i18nKey('Shared — other clients use this app: a push only starts a check'),
    exclusive: i18nKey('Only this VibeSpace — a push carries the messages; a check every 15 min reconciles'),
  }),
  // a built-in theme's name (src/lib/themes.js BUILTIN_THEMES); a custom theme keeps its own name
  theme: Object.freeze({ dark: i18nKey('theme::Dark'), light: i18nKey('theme::Light'), dracula: i18nKey('Dracula'), nord: i18nKey('Nord'), solarized: i18nKey('Solarized'), monokai: i18nKey('Monokai') }),
  // the note a model alias carries in the server's list («fable (latest, 200k)» — src/server/cli-env.js CLAUDE_MODEL_ALIASES)
  'model-note': Object.freeze({ latest: i18nKey('latest'), 'latest, 200k': i18nKey('latest, 200k context'), 'latest, 1M context': i18nKey('latest, 1M context') }),
});

/** A table's key through the page's `t`. A one-word key that another surface may spell with another meaning carries its set
 *  as a CONTEXT (`theme::Light`, `msg-role::Assistant` — the closure round's collision finding); with no row for it (English,
 *  a stub translator) the word is the key without its context. */
function wordOf(k, t) {
  const w = t(k);
  const i = typeof k === 'string' ? k.indexOf('::') : -1;
  return w === k && i > 0 ? k.slice(i + 2) : w;
}
/** The words of `value` in set `set` — the reader's language through `t`, else the value itself (never hidden). */
export function valueWord(set, value, t, { backend = null } = {}) {
  const v = value == null ? '' : String(value);
  if (set === 'job-state') return Object.prototype.hasOwnProperty.call(JOB_STATE_WORDS, v) ? t(JOB_STATE_WORDS[v]) : v;
  if (set === 'browser-claim' && /^http-\d{3}$/.test(v)) return t('it answered HTTP {code}', { code: v.slice(5) });
  const table = VALUE_SETS[set];
  return table && Object.prototype.hasOwnProperty.call(table, v) ? wordOf(table[v], t) : v;
}

/** True when the set holds a word for `value` (a caller that adds the raw value as a hint only when it was worded). */
export function hasWord(set, value) {
  const v = value == null ? '' : String(value);
  if (set === 'job-state') return Object.prototype.hasOwnProperty.call(JOB_STATE_WORDS, v);
  const table = VALUE_SETS[set];
  return !!table && Object.prototype.hasOwnProperty.call(table, v);
}

const ABOUT_SHOWN = 100;   // of a program's sentence about a model, in a menu's row
/** A model row's words: the default row (id '') is the page's own «Default» — never the server's English label; a
 *  «name (note)» label keeps its name (a model id / brand) and words its note. B-e670 (主开发 r11927): a row whose list states a
 *  max larger than the default (`window`, the codex rows) says the list's two facts and promises nothing — «272k default, max 872k»,
 *  never «up to» (the vendor's page names the larger window for two models only, and whether every plan is served it is not
 *  established ⇒ docs/kb-file-structure.md ### src/harness-settings.js). 主开发 r15168: a row no list states, NAMED by
 *  the build in use (`named`), says whose word it is. 主开发 r15580: a row the build in use STATED of itself (`stated`) says the word a pick saves,
 *  the program's own words as they came, and the id that word means today — a fact beside it («opus · Opus 5.6 · For … · claude-opus-5-6»). */
export function modelLabelWords(m, t) {
  if (!m) return '';
  if (m.stated) {
    const { name = '', about = '' } = m.stated, low = (s) => String(s).toLowerCase();
    const said = [name && low(name) !== low(m.id) && !low(about).startsWith(low(name)) ? name : '', about.length > ABOUT_SHOWN ? about.slice(0, ABOUT_SHOWN - 1).trimEnd() + '…' : about];
    return [m.id, ...said, m.resolves && m.resolves !== m.id ? m.resolves : ''].filter(Boolean).join(' · ');
  }
  if (m.named && m.named.cli) {   // `asked`: no file names it, an earlier build's program ANSWERED with it (主开发 r15971: its own word for each)
    const p = { name: String(m.label || m.id), harness: m.named.by, cli: m.named.cli };
    return m.named.asked ? t('{name} — reported by {harness} {cli}', p) : t('{name} — named by {harness} {cli}', p);
  }
  if (m.id === '' || m.id == null) return t('Default');
  const label = String(m.label || m.id);
  const x = /^(.*\S) \(([^()]+)\)$/.exec(label);
  const w = m.window && typeof m.window.size === 'string' && typeof m.window.max === 'string' && m.window.max ? m.window : null;
  if (x && w && x[2] === w.size) return `${x[1]} (${t('{size} default, max {max}', { size: w.size, max: w.max })})`;
  return x && hasWord('model-note', x[2]) ? `${x[1]} (${valueWord('model-note', x[2], t)})` : label;
}

/** THE DIVIDING LINE of a model menu (主开发 r15580) → [{head, rows}]: one group with no head, or — when the build in use stated rows of its own —
 *  «Default», those rows in the program's order, and a model that same build only names (its own word too, and the row says so); then every
 *  other row under ONE heading: whose list it is, by version, and that these are not among the CHOICES this program reported (not «did not report
 *  these»: «fable» may mean the very model a pinned row below names). The rows come in their list's own
 *  order and are put above here alone, so each surface draws the same line. `short`: the heading of a list the BROWSER draws (a select's group is one
 *  line, its end cut where the list is narrow): whose list it is and of which version, no more (主开发 r15971). */
export function menuGroups(models, t, { short = false } = {}) {
  const rows = (Array.isArray(models) ? models : []).filter(Boolean), said = rows.filter((m) => m.stated).sort((a, b) => a.stated.n - b.stated.n), s = said.length ? said[0].stated : null;
  if (!s) return [{ head: '', rows }];
  const above = [...rows.filter((m) => m.id === '' || m.id == null), ...said, ...rows.filter((m) => m.named && m.named.cli === s.cli)], below = rows.filter((m) => !above.includes(m));
  if (!below.length) return [{ head: '', rows: above }];
  const p = { harness: s.by, listed: s.listed || '', installed: s.cli || '?' };
  if (short) return [{ head: '', rows: above }, { head: s.listed ? t('VibeSpace’s list · {harness} {listed}', p) : t('VibeSpace’s own list'), rows: below }];
  return [{ head: '', rows: above }, { head: s.listed ? t('VibeSpace’s list, from {harness} {listed} — not among the choices {installed} reported', p) : t('VibeSpace’s list — not among the choices {harness} {installed} reported', p), rows: below }];
}

/** The rows another machine's conversation is offered by a surface that holds THIS machine's whole list (a stopped conversation's menu, its
 *  properties; the server's remoteRows is the other menus' own rule): what this machine's program stated of itself is not said of that one's — a
 *  word it alone stated is no row there, and an alias stands by its name alone, which model it means there nobody asked. A model a program
 *  file here only NAMES stays, with whose word it is: it could be picked there before (主开发 r15580: nothing a person can pick leaves); a word this
 *  machine's programs only ANSWERED with is none there, after an update either (`named.asked`) — unless a list from elsewhere has it too (`also`: a
 *  listing by key, a model this hub served): then it is that list's row. `named` false = what a file here names, and what an earlier build's kept list
 *  alone has (`seed` false), is left out the same way (the New Session field, whose answer for another machine leaves both out: remoteRows). */
export const rowsElsewhere = (models, { named = true } = {}) => (Array.isArray(models) ? models : [])
  .map((m) => (m && (m.unlisted || (m.named && (m.named.asked || !named)) || (m.seed === false && !named)) ? (m.also ? { id: m.id, label: m.also.label } : null) : m)).filter(Boolean)
  .map(({ stated, resolves, also, ...m }) => (resolves ? { ...m, label: m.id, context: null } : m));

/** A served model list as a settings select's options: every row through modelLabelWords — the default row (id '') is the
 *  page's «Default», never the server's English label (the reader's round: the ⚙ default-model select read «Default»). A row under the
 *  dividing line carries its heading, the short one (`group`). */
export function modelOptions(models, t) {
  return menuGroups(models, t, { short: true }).flatMap((g) => g.rows.map((m) => ({ value: m.id, label: modelLabelWords(m, t) || m.id, ...(g.head ? { group: g.head } : {}) })));
}

/** B-e670: the line under the Codex «Context window size» setting — what the STORED value makes the next start ask for (the
 *  adapter's own rule, src/harness-settings.js codexWindowTokens): nothing, a number of tokens, or a typed text that is not used. */
export function codexWindowWords(value, t) {
  const v = String(value == null ? '' : value).trim(), num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  if (!v) return t('No size is asked for: Codex decides each model\'s window.');
  const n = codexWindowTokens(v);
  if (n !== null) return t('The next start or resume asks Codex for a window of {n} tokens.', { n: num(n) });
  return t('«{text}» is not used: type a number from {min} to {max}, such as 600k. Until then Codex decides each model\'s window.', { text: v.length > 40 ? v.slice(0, 39) + '…' : v, min: num(CODEX_WINDOW_K.min * 1000), max: num(CODEX_WINDOW_K.max * 1000) });
}

/** The push declaration's options, in the order a person reads them: [[value, words]…] (both the account dialog and the
 *  channel options read THIS — they kept two copies of the English before). */
export function pushClaimOptions(t) { return ['unknown', 'shared', 'exclusive'].map((v) => [v, valueWord('push-claim', v, t)]); }

/** A theme key → its name: a built-in's words, a custom theme's own name (`custom-<name>`), else the name the theme came
 *  with (`label` — a plugin theme's own, ThemeManager.getPluginThemes), else the key. Never the key capitalised. */
export function themeWord(key, t, label = null) {
  const k = String(key || '');
  if (k.startsWith('custom-')) return k.slice(7);
  return hasWord('theme', k) ? valueWord('theme', k, t) : (label ? String(label) : k);
}

/** A STORED default name, worded at display (never in storage — kb §16): a desktop minted as «Desktop 3», the default
 *  launch variant registered as «Open». Any other name is the person's own and is shown as written. */
export function storedNameWords(kind, name, t) {
  const n = String(name == null ? '' : name);
  if (kind === 'desktop') { const m = /^Desktop (\d+)$/.exec(n); return m ? t('Desktop {n}', { n: Number(m[1]) }) : n; }
  if (kind === 'variant') return n === 'Open' ? t('Open') : n;
  return n;
}

/** A STOP THAT WAITS, in words — '' where the answer `a` of the job `id` says no wait. The ONE reader of `waits` (src/jobs.js) for a person: the
 *  Background Work press and «Stop these too» (`compact`: a line over several jobs — the short form, no command naming one of them) */
export function stopWaitsWords(a, id, t, compact = false) {
  if (!a || a.error || !a.waits) return '';
  if (a.waits === 'signal') return termOwedNote({ id, run: { termOwed: a.owed || {} } }, t, compact);
  return hasWord('stop-waits', a.waits) ? valueWord('stop-waits', a.waits, t) : '';
}
