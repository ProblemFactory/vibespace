// A SERVER NOTICE IN THIS DEVICE's WORDS, and THE NOTICE OF THIS PAGE's OWN PRESS (B-2083 unit B, lane lg-recovery — 主开发 r5539).
//   noticeWords(msg, t) — a `server-notice` frame worded by THIS device's t(): its {key, params} (a param may be WORDS, `{key, params}`,
//     said in this language before the sentence fills — lane setting-doors pick 2), then each sentence of `then` (one, or a list: the
//     pool press's parts — only the parts that hold a conversation), each worded the same way; a frame with no key says its English.
//   markOwnNotice(key) / takeOwnNotice(key) — a press made ON THIS PAGE whose notice goes to every page is said HERE by the press's own
//     reply (its words say more); the pool's notice of it is for every OTHER page. The page knows its own press by the press's OWN MARK:
//     the id it sends with the press, which the hub makes the notice's key — marked BEFORE the press is sent (a notice can arrive before
//     the reply), read once (taken), never a timer. At most 64 marks are kept (a press whose notice never comes leaves its mark behind).
// PURE apart from the one Set of marks; imports two tables of words (a mode's, an effort's) and the forms of the line over the input box, pure as well.
import { permissionModeWords } from './permission-mode-labels.js';
import { effortFace } from './strip-faces.js';
import { activityParts } from '../turn-state.js';
import UN from '../unasked.js'; // PURE (row B-36ef): the head of the card that says what the files of a folder let a conversation do without asking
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

/** THE POOL's WORDS AS TEMPLATES (主开发 r8329 / r8373, lane bl-accounts): a param is a plain value, WORDS ({key, params, then} — said in
 *  this language first, at any depth), a LIST ({list, more, sep} — each item said, joined by this language's own list words, «and N
 *  more»), an INSTANT ({when, form} — `opts.when(ms, form)`, the page's own zone and words), a DURATION ({dur} — `opts.dur(ms)`), or the
 *  vendor's OWN words ({quote} — never translated). Sentences join with a space, none after 。！？ (one language a sentence, r8329).
 *  The server builds its English from the same tree (src/account-pool-auto.js enOfSaid), so the two cannot drift. */
const joinSentences = (parts) => parts.filter((x) => x != null && x !== '').map(String).reduce((a, b) => (a === null ? b : /[。！？]$/.test(a) ? a + b : `${a} ${b}`), null) || '';
export function noticeWords(msg, t, { when = null, dur = null } = {}) {
  const m = msg || {};
  const word = (v) => {
    if (!v || typeof v !== 'object') return v;
    if (v.quote != null) return String(v.quote);
    if (v.dur != null) return typeof dur === 'function' ? dur(Number(v.dur)) : String(v.dur);
    if (v.when != null) return typeof when === 'function' ? when(Number(v.when), v.form || null) : new Date(Number(v.when)).toISOString();
    if (Array.isArray(v.list)) {
      const shown = v.list.map((x) => String(word(x))).reduce((a, b) => (a === null ? b : t(v.sep === ';' ? '{a}; {b}' : '{a}, {b}', { a, b })), null) || '';
      return Number(v.more) > 0 ? t('{shown} and {n} more', { shown, n: v.more }) : shown;
    }
    if (typeof v.key === 'string') return sayOne(v);
    return v;
  };
  const params = (ps) => (ps && typeof ps === 'object' ? Object.fromEntries(Object.entries(ps).map(([k, v]) => [k, word(v)])) : undefined);
  function sayOne(x) {
    const then = [].concat(x.then || []).filter((y) => y && typeof y.key === 'string' && y.key);
    return joinSentences([t(x.key, params(x.params)), ...then.map(sayOne)]);
  }
  if (!(m.i18n && typeof m.i18n.key === 'string' && m.i18n.key)) return m.text;
  return sayOne(m.i18n);
}

/** WHAT THE FILES ALLOW, IN A CHAT THAT AN AUTOMATION KEY OPENED (row B-36ef, src/server/asks-said.js inChat): → { title, lines } in this page's words · null: another card. Its lines hold paths, rules and names of servers out of files that
 *  anybody may have written: the page draws them as TEXT, one under the other and never folded, so that no star is taken for a mark and no name for a link */
export function asksCardWords(i18n, t) {
  if (!i18n || ![UN.CARD_HEAD, UN.MODE_HEAD].includes(i18n.key)) return null;
  return { title: t(i18n.key), lines: [].concat(i18n.then || []).map((l) => noticeWords({ i18n: l }, t)) };
}

/** THE COMMAND SANDBOX CARD in the reader's language (lane lg-providers, 主开发 r5751 / r6248 / r6378 / r6384): the card an
 *  Antigravity conversation shows when a command dies in the CLI's own sandbox, worded from the wrapper's structured record
 *  (`sandbox`: the CLI's failing words, the machine check's fact) — the SAME sentences, in English, as data/bin/agy-wrapper.js
 *  writes into the record's text (a suite holds the two equal). Only what is known, each with where it comes from: the CLI's
 *  Settings page's own sentence; the coordinator's measured runs on a machine of the report's kind (CLI 1.5.20, docs/kb-features.md):
 *  the default mode failed the first command and the agent's own second ask ran; «Allow everything, never ask» ran it at once, with its plain cost;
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
    t('In a measured run on such a machine, the mode “Allow everything, never ask” ran the command at once — every tool is then approved without asking, with this account\'s rights.'),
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

/** B-f3d9 U2a (主开发 r10243 (3)): AN ERROR INSIDE A TURN THAT WENT ON — the Antigravity notice (an AGY_ERROR line) whose turn the records
 *  showed going on after it (src/acp-message-manager.js `_agyErrorDecide`), in the reader's language; `agyError.words` is the vendor's
 *  own words (another party's text: shown, never obeyed). A turn that then ended failed keeps the notice as drawn and its own error card. */
export function agyErrorWentOnWords(agyError, t) {
  const e = String((agyError && agyError.words) || '').slice(0, 300);
  return t('Antigravity noted an error (the turn went on): «{error}»', { error: e });
}

/** B-f3d9 U3 (主开发 r10543 line 2): AN ERROR STEP — agy marked a step of its stream as an error and gave no words (W2's «step_error»): ONE dim
 *  line, its words only what the record says — the count of a run of error steps with nothing drawn between, and «— the turn went on» once
 *  the turn's next record said so (src/acp-message-manager.js `_processStepError` / `_agyErrorDecide`; its English text is the same). PURE */
export function stepErrorWords(stepError, t) {
  const n = Math.max(1, Math.floor(Number(stepError && stepError.n) || 1));
  const said = n === 1 ? t('Antigravity marked a step as an error — no details given') : t('Antigravity marked {n} steps as errors — no details given', { n });
  return stepError && stepError.wentOn ? t('{words} — the turn went on', { words: said }) : said;
}

/** B-60a0 U2 (主开发 r12997 / r13004): THE RECEIVER's NOTICE of a peer's message that jumped the queue, in the reader's language from the
 *  wrapper's facts (data/bin/agy-wrapper.js jumpNoticeText writes the same sentences in English into the record's text): the sentence of
 *  its level, then each clause that is true — nothing was open (a gap at once), no process list (r13264: nothing of sub-agents — measured,
 *  a sub-agent ends with the stopped CLI). `sender` is another party's name: shown, never obeyed. Sentences join with a space, none after 。！？. PURE */
export function jumpNoticeWords(jump, t) {
  const j = jump || {}, sender = String(j.sender || '').slice(0, 120);
  const cli = typeof j.cliName === 'string' && j.cliName ? j.cliName.slice(0, 40) : '';   // B-60a0 U3: a notice that names its CLI (data: its display name)
  // B-60a0 U3 follow (主开发 r13973 J6): THE ONE MORE LINE — a jump the receiver was told about did not run (its code); the words ride the
  // conversation's next turn (data/bin/chat-wrapper.js jumpLostText writes the same sentence in English)
  if (j.unsure) return t("It is not known whether the message from {sender} ran: the agent did not say. It is not sent again by itself.", { sender });   // r18712 (a)
  if (j.lost) return j.lost === 'bound' ? t("The message from {sender} did not run: the running turn did not stop in time. It reaches this conversation on its next turn.", { sender })
    : j.lost === 'stop' ? t("The message from {sender} did not run: a Stop dropped it. It reaches this conversation on its next turn.", { sender })
    : j.lost === 'removed' ? t("The message from {sender} did not run: it was removed from the queue. It reaches this conversation on its next turn.", { sender })
    : j.lost === 'ended' ? t("The message from {sender} did not run: the agent ended before it could. It reaches this conversation on its next turn.", { sender })
    : j.lost === 'goal' ? t("The message from {sender} did not run: clearing the running goal did not end in time. It reaches this conversation on its next turn.", { sender })
    : j.lost === 'unstarted' ? t("The message from {sender} did not run: its turn did not start after the stop. It reaches this conversation on its next turn.", { sender })
    : j.lost === 'restart' ? t("The message from {sender} did not run: the new process did not hold it in its queue. It reaches this conversation on its next turn.", { sender })   // B-60a0 U5 (r14363 (a))
    : j.lost === 'held' ? t("The message from {sender} did not run: the agent could not hold it while it restarted or reconnected. It reaches this conversation on its next turn.", { sender })   // r14967 C2
    : j.lost === 'refused' ? t("The message from {sender} did not run: the agent refused it. It reaches this conversation on its next turn.", { sender })   // r18753
    : j.lost === 'link' ? t("The message from {sender} did not run: the connection to its machine dropped first. It reaches this conversation on its next turn.", { sender })   // r18712
    : t("The message from {sender} did not run: the agent ended before it could. It reaches this conversation on its next turn.", { sender });
  const parts = j.held ? [] : [j.level === 'gap' ? t('Jumped — {sender} asked for the next gap: the running turn was stopped as its step closed (what it already did stays), and the message runs now.', { sender })
    : j.level === 'now' ? t('Jumped — {sender} stopped the running turn: what it already did stays, and the message runs now.', { sender })
      : cli && j.stayed === 'no-exit' ? t("Jumped — {sender} asked the {cli} process to end (the last resort), and it did not exit: the message stays queued and runs at the conversation's next start.", { sender, cli })   // r14198 F2
      : cli && j.stayed === 'no-resume' ? t('Jumped — {sender} ended the {cli} process (the last resort), and the new process could not take the conversation.', { sender, cli })
      : cli && j.stayed === 'queued' ? t('Jumped — {sender} ended the {cli} process (the last resort): what it already did stays, and the message waits in the queue of the new process.', { sender, cli })   // B-60a0 U5 (r14363 (c))
      : cli && j.stayed === 'unrun' ? t('Jumped — {sender} ended the {cli} process (the last resort): what it already did stays.', { sender, cli })   // r14243
      : cli ? t('Jumped — {sender} ended the {cli} process (the last resort): what it already did stays, and the message runs now on a new process of the same conversation.', { sender, cli })
        : t('Jumped — {sender} ended the Antigravity process (the last resort): what it already did stays, and the message runs now on a new process of the same conversation.', { sender })];
  if (j.cmdRunning === true && j.level === 'now') parts.push(t('A command that turn started may still be running in the background.'));   // r14303
  if (j.once) parts.push(t('Nothing was open, so it stopped at once — Antigravity\'s stream does not show thinking.'));
  if (j.noList) parts.push(cli ? t('Its child processes could not be listed on this machine — only the {cli} process was ended.', { cli }) : t('Its child processes could not be listed on this machine — only the Antigravity process was ended.'));
  const back = Array.isArray(j.back) ? j.back : [];   // B-60a0 U3 (r13950 (2)): what did not survive the stop, each by name
  if (back.includes('goal')) parts.push(t('The running goal was cleared — set it again to go on with it.'));
  if (back.includes('add-dir')) parts.push(t('Folders added with /add-dir were not carried to the new process.'));
  if (back.includes('mode')) parts.push(t('The permission mode was not carried as it was to the new process.'));   // r13983 N7
  if (back.includes('goal-kept')) parts.push(t('The running goal was paused for the message and stays paused — resume it to go on with it.'));   // r14241 M-B
  if (back.includes('goal-paused')) parts.push(t('The running goal was paused for the message and could not be set going again — resume it to go on with it.'));   // B-60a0 U4 (r14081 R5 (b))
  if (back.includes('goal-resumed')) parts.push(t('The running goal was paused for the message, but the new process holds it active again.'));   // B-60a0 U5 (r14363 (d))
  return parts.reduce((a, b) => (a === null ? b : /[。！？]$/.test(a) ? a + b : `${a} ${b}`), null);
}

/** FROM WHEN ON a permission mode that is picked holds (row B-b79a), as the wrapper that runs says it (`modeFrom` of its row in src/waits-as-typed.js): the line under the mode's menu. '' = it says nothing. PURE */
export function modeFromWords(from, t) {
  if (from === 'next-message') return t('From your next message on. The turn that runs keeps its mode, and a message that already waits runs in the one it was sent in, or a narrower one.');
  if (from === 'next-turn') return t('From your next message on. The turn that runs keeps its mode, also when you pick a narrower one: this agent has to restart to change it, and that would end the turn. A message that already waits runs in the one it was sent in, or a narrower one.');
  if (from === 'narrower-now') return t('A narrower mode goes to the agent at once; the turn that runs may still keep the one it began with. Any other mode holds from your next message on. A message that already waits runs in the one it was sent in.');
  return '';
}
/** what was picked, and its value in its menu's words; null = something this page does not know */
function pickedWords(backend, s, t, tc) {
  const v = String(s.value || ''), what = s.what === 'mode' ? t('Mode') : s.what === 'model' ? t('Model') : s.what === 'effort' ? t('Effort') : null;
  return what && t('{what}: {value}.', { what, value: s.what === 'mode' ? permissionModeWords(backend, v, t) || v : !v ? t('Default') : s.what === 'model' || !tc ? v : effortFace(v, tc) });
}
/** a sentence with a tool's name in it: a name stands between spaces, words of the page's own («a tool», where the program named none) do not */
const withTool = (name, t, say) => (name ? say(String(name)) : say(t('a tool')).replace(/([\u3040-\u9fff]) (?=[\u3040-\u9fff])/g, '$1'));
/** THE OTHER SENTENCES OF ANTIGRAVITY's WRAPPER AND THE ACP ONE's that a person meets (`says` of a notice: src/acp-message-manager.js `SAID`). In English each is the record's own text, word for word, but for a value in its
 *  menu's words and for the sign-in of an account, which has a button here (scripts/test-wrapper-words.mjs, which also names the notices that stand in English). null = a code this page does not know */
function wrapperFactWords(s, t, tc, backend) {
  const x = (k) => String(s[k] || ''), later = s.later ? t('It begins once what runs or waits now is done.') : '';
  const tool = (say) => withTool(x('tool'), t, say);
  switch (s.code) {
    // a message that the wrapper itself lost (each of the four programs'; `to` = its name, none: an agent over the protocol)
    case 'line-torn': return s.to ? t('Your message did not reach {agent}: the input line was corrupted in transit ({bytes} bytes, unparseable) — please send it again.', { agent: x('to'), bytes: x('bytes') }) : t('Your message did not reach the agent: the input line was corrupted in transit ({bytes} bytes, unparseable) — please send it again.', { bytes: x('bytes') });
    case 'frame-lost': return s.to ? t('Your message did not reach {agent}: its frame file could not be delivered ({why}) — please send it again.', { agent: x('to'), why: x('why') }) : t('Your message did not reach the agent: its frame file could not be delivered ({why}) — please send it again.', { why: x('why') });
    case 'acp-no-pictures': return t('This agent takes no images: the attached image was not sent, the text was.');
    case 'acp-no-load': return t('This agent cannot load session {id} (no loadSession/resume capability) — a NEW session was started; the old conversation is not in this window.', { id: x('id') });
    case 'acp-ask-not-shown': return t('The agent asked something that this chat cannot show ({what}). The question was declined. If the agent has stopped, send it a message.', { what: x('what') });   // (three of a form an agent asks by: `resolveForm`, `askForm`)
    case 'acp-ask-wrong': { const range = x('range'), of = (words) => (range ? `${words} (${range})` : words), need = { integer: () => of(t('a whole number')), number: () => of(t('a number')), text: () => t('{n} characters', { n: range }), picks: () => t('{n} of the choices', { n: range }), choice: () => t('one of the choices') }[x('kind')];
      return need ? t('Not sent: the answer to «{what}» does not fit what was asked. Wanted: {fits}.', { what: x('what'), fits: need() }) : t('Not sent: the answer to «{what}» does not fit what was asked. Answer it again.', { what: x('what') }); }   // (the second: of a wrapper that runs since before it named what fits)
    case 'acp-ask-empty': return t('Not sent: nothing was answered. Pick or type an answer first.');
    case 'acp-ask-late': return t('Not sent: this question is over. It was answered elsewhere, or the agent went on.');
    case 'own-lines-full': return t('This conversation has grown past what VibeSpace keeps of one run (64 MB). What was said up to here is kept; what comes after stands in this window alone.');
    case 'own-lines-part': return t('The disk took nothing for a while: some of what was said here is not kept.');
    // …and two of the hub's own, where a list has no lines of the agent's (`lines_missing`)
    case 'own-lines-missing': return t('Missing here: {n} record(s) of this conversation. VibeSpace did not get them.', { n: x('n') });
    case 'own-lines-told': return t("VibeSpace's own record of this conversation begins later. What stands here is what its program tells of the time before.");
    case 'own-lines-past': return t('Not shown here: {n} older record(s) of this conversation. Opening it shows its newest part.', { n: x('n') });
    case 'own-lines': return joinSentences([t("This is VibeSpace's own copy of the conversation: {program} did not give it. What was said outside VibeSpace may be missing.", { program: x('program') }), s.part ? t('Some of what was said here could not be kept.') : '']);
    case 'own-lines-other': return t('What stands above is another conversation: its program gave both the same name.');
    case 'own-lines-end': return t('VibeSpace keeps 80 MB of one run. What was said after this is not kept.');
    case 'agy-exited': return t('Antigravity exited ({exit})', { exit: x('exit') });   // these four: why a turn ended (rowWords)
    case 'agy-not-signed-in': return t('Antigravity is not signed in');
    case 'agy-not-running': return t('Antigravity is not running');
    case 'acp-exited': return t('agent exited ({exit})', { exit: x('exit') });
    // a conversation of OpenCode, read back from its own store
    case 'oc-reverted': { const n = x('files'); return joinSentences([t('Rolled back to here: everything below is staged for removal.'), n === '1' ? t('1 file was restored.') : n ? t('{n} files were restored.', { n }) : '', t('“{button}” undoes it; the next prompt makes it permanent.', { button: t('Restore rolled-back messages') })]); }
    case 'oc-rolled-back': return t('Rolled back to here: everything below is set aside, and the next message makes that final.');
    case 'oc-older-left': return !x('total') ? t('This conversation is too long to be shown whole here: its older part is left out.') : t('This conversation is too long to be shown whole here: its older part is left out ({left} of {total} steps).', { left: x('left'), total: x('total') });
    case 'oc-compacted': return s.auto ? t('Context compacted (automatic)') : t('Context compacted');
    case 'oc-retry': return t('Retry {n}: {why}', { n: x('nth'), why: x('why') || t('an error of the provider') });
    case 'agy-stopped': return t('Stopped — Antigravity has no cancel in its stream, so its process was restarted on the same conversation; what the turn already did stays.');
    case 'agy-steered': return t('Steered — Antigravity takes no new message mid-turn, so the running turn was stopped (what it already did stays) and the steered message runs now on the same conversation.');
    case 'agy-slash': return t('{word} was not sent: Antigravity answers its slash commands itself and would end this conversation if one arrived in its stream. Use the model / effort / mode menus here, or run {word} in an Antigravity terminal session.', { word: x('word') });
    case 'agy-own-mode': return t("Resumed in this conversation's own mode: {mode} (no mode was asked for this start).", { mode: permissionModeWords('antigravity', x('mode'), t) || x('mode') });
    case 'agy-rule': return joinSentences([tool((name) => t('Allowed {rule} for this Google account (its own Antigravity settings) — Antigravity restarts on this conversation and retries {tool}.', { rule: x('rule'), tool: name })), later]);
    case 'agy-once': return joinSentences([tool((name) => t('Allowed once — Antigravity restarts on this conversation with every tool approved for one turn and retries {tool}.', { tool: name })), later]);
    case 'agy-ask-odd': return t('Antigravity asked you something in a form that VibeSpace does not know. Below is what it sent, word for word: answer it in your own words.');
    case 'agy-ask-missed': return joinSentences([x('what') ? t('Antigravity asked you “{what}” and went on without your answer.', { what: x('what') }) : t('Antigravity asked you something and went on without your answer.'), t('To tell it your answer, send a message.'), s.hook === 'none' ? t('To make it wait for you from now on, install the VibeSpace integration under Manage agents.') : '']);   // (it asked, and nobody held its question: data/bin/agy-wrapper.js askMissed)
    case 'agy-signed-out': return s.of === 'account' ? t('This Google account (Antigravity) is not signed in — it asked for a Google sign-in, which a chat cannot answer. Sign in to it again in Manage agents, then resume this conversation.')
      : t('Antigravity is not signed in for this login — it asked for a Google sign-in, which a chat cannot answer. Sign in once in a terminal (an Antigravity terminal session, or `agy` in any terminal on this machine), then resume this conversation.');
    case 'agy-ended': return t('Antigravity exited (exit code {exit}) — see agy-wrapper.log. Resume the conversation to continue.', { exit: x('exit') });
    case 'agy-refused-a-line': return t('Antigravity ended this session (exit 2): its stream refused a message it does not take in a running session (a slash command or a control message). Resume the conversation to continue.');
    case 'agy-says': return t('Antigravity says: «{words}»', { words: x('words') });
    case 'acp-pick': return pickedWords(backend, s, t, tc);
    case 'acp-own-word': return t('This is {name} {version}. From {since} on it can keep other programs of its machine out of this conversation: update it there.', { name: x('name'), version: x('version'), since: x('since') });
    case 'acp-effort-kept': return t('Effort unchanged (the agent keeps its current thought level; ACP has no "default" value to reset to).');
    default: return null;
  }
}
/** WHAT WAS PICKED IN A CHAT OF ANTIGRAVITY (data/bin/agy-wrapper.js applySetting): the value in its menu's words, from when on it holds, and what the running turn and a message that waits run under. When the process starts anew is not said: for a pick behind messages that wait it is after them, for a narrower mode before, and one picked back needs none */
function agyPickWords(s, t, tc) {
  const mode = s.what === 'mode', model = s.what === 'model', picked = pickedWords('antigravity', s, t, tc);
  return picked && joinSentences([
    picked,
    t('It holds from your next message on.'),
    s.running ? t('The turn that runs keeps what it began with.') : '',
    !s.waits ? '' : mode ? t('A message that already waits runs in the mode it was sent in, or a narrower one.')
      : model ? t('A message that already waits runs with the model it was sent with.') : t('A message that already waits runs with the effort it was sent with.'),
    mode && s.left ? t('What names another mode in the default extra args is left out ({args}).', { args: String(s.left) }) : '',
    t('Antigravity restarts for it if it has to, and this conversation goes on.'),
  ]);
}
/** A SENTENCE OF THE CODEX WRAPPER's (or of the ACP wrapper's or Antigravity's, src/acp-message-manager.js `saysOfNotice`), sent as a code (row B-a134), in the reader's language:
 *  `says` = the facts src/codex-message-manager.js `wrapperSays` kept; its English is the record's own text (a pick's is the page's own: agyPickWords). null = a code this page does not know (the caller shows the text). `tc` (i18n.js): an effort in its menu's word; `backend`: whose menu names a mode. PURE */
export function wrapperWords(says, t, tc = null, backend = '') {
  const s = says || {};
  if (s.code === 'agy-pick') return agyPickWords(s, t, tc);
  const own = wrapperFactWords(s, t, tc, backend);
  if (own) return own;
  if (s.code === 'queued-alone') return t('Queued — runs when its turn comes');   // these two: the hub's own, of a message that waits and has no bubble to say so
  if (s.code === 'queued-behind') return t('Queued — runs after the current turn');
  if (s.code === 'runs-as-sent') return t('This message runs in the permission mode it was sent in, which is wider than the one picked since. Stop ends it.');
  if (s.code === 'runs-as-sent-unplaced') return t('This message runs in the permission mode it was sent in, which may allow more than the one picked since. Stop ends it.');   // a mode of a person's own config: nothing is known of it (the ACP wrapper's)
  if (s.code === 'mode-not-had') return t('This message was not sent: the agent did not take the mode it was typed in ({mode}), and in the one it has it may do more. Its words are back in the input box.', { mode: String(s.mode || '') });   // the ACP wrapper's
  if (s.code === 'mode-not-taken') return t('The agent has not taken the narrower permission mode: a turn it begins by itself, for a goal or a queued message, may still run in the one before. A message you send while it is idle runs in the new one.');
  if (s.code === 'starts-read-only') return t('The agent has not taken the permission mode you picked. What it does by itself now, for a goal or a review, can only read files. A message you send runs in the mode you picked.');
  if (s.code === 'removed-or-queued') return t('The connection dropped while this message was being taken out of the queue, and the queue could not be read again: it was removed, or it is still queued and will run.');
  if (s.code === 'removal-unanswered') return t('The agent did not answer while this message was being taken out of the queue: it was removed, or it is still queued and will run.');
  if (s.code === 'stopped-or-not') return t('The turn of this message had begun as the connection dropped: whether it was stopped is not known.');
  if (s.code === 'goal-left-paused') return t('The goal is paused: it was paused for the messages that waited, and stays so until you continue it.');
  if (s.code === 'goal-not-resumed') return t('The goal is paused: it was paused for the messages that waited, and could not be set active again.');
  if (s.code === 'waits-unanswered') return t('A message still waits: the agent does not answer what is in its own queue. It is asked again until it does; Stop gives the message back.');
  if (s.code === 'row-refused') return t('A message still waits: the agent refuses each time to begin the message before it, which stands in its own queue. Take that one out of the queue, or press Stop to get the messages back.');
  if (s.code === 'goal-waits') return t('The goal is paused while a message waits for a turn of its own. It goes on by itself after that.');
  if (s.code === 'goal-not-paused') return t('A message still waits: the goal could not be paused for it, and goes on turn by turn. The message runs once the goal ends; Stop gives it back.');
  if (s.code === 'goal-not-there') return t('The goal was not changed: this version of the agent has no goals.');
  const head = s.code === 'goal-unchanged' ? (s.why === 'unanswered' ? t('It is not known whether the goal was changed.') : t('The goal was not changed.'))
    : s.code === 'review-not-started' ? t('The review was not started.')
    : s.code === 'command-not-run' ? t('A command from another conversation was not run.')
    : s.code === 'automatic-not-run' ? t('An automatic message was not run.')
      : s.what === 'model' ? t('The model you picked did not reach the agent.')
        : s.what === 'effort' ? t('The effort you picked did not reach the agent.')
          : s.what === 'response-style' ? t('The response style you picked did not reach the agent.') : null;
  const why = s.why === 'stop' ? t('Stop came before its turn.')
    : s.why === 'end' ? t('The agent ended before its turn came.')
      : s.why === 'full' ? t('Too much is waiting for the agent already.')
        : s.why === 'unanswered' ? t('The agent did not answer.')
        : s.why === 'refused' ? (s.detail ? t('The agent refused it: {reason}', { reason: String(s.detail) }) : t('The agent refused it.'))   // its own words, as it said them
          : s.why === 'mode' ? t('The agent has not taken the permission mode you picked.')
            : s.why === 'waits' ? t('A message sent before the permission mode was picked still waits.') : null;
  return head && why ? (/[。！？]$/.test(head) ? head + why : `${head} ${why}`) : null;
}

/** THE ROW OF A TURN's END in the reader's language: `row` of a card's first block says which row it is (src/message-manager.js, src/codex-message-manager.js, src/acp-message-manager.js). Its English is the block's text: a
 *  head, and behind it the program's own words, which stay as they are, or a reason that a wrapper sent as a code (`says`). null = the caller shows the text: a card without `row`, a row this page does not know, or a head that is not that row's. PURE */
export function rowWords(block, t) {
  const { row, text: said } = block || {}, code = row && typeof row === 'object' ? row.code : null, text = String(said || '');
  if (code === 'refused') return t('The agent refused to continue (this prompt and everything after it is dropped from its context)');
  if (code === 'max-tokens') return t('Stopped: the agent hit its token limit for this turn');
  if (code === 'max-requests') return t('Stopped: the agent hit its per-turn request limit');
  if (code === 'failed') return t('Error: the turn failed, and no reason was given');
  if (code === 'left-open') return t('This turn did not end normally');   // (by the hub's own log of turns: no program writes it, src/talk-said.js leftIn)
  const [head, label] = code === 'interrupted' ? ['Interrupted', t('Interrupted')] : code === 'error' ? ['Error', t('Error')] : code === 'stopped' ? ['Stopped', t('Stopped')]
    : code === 'max-turns' ? ['Max turns reached', t('Max turns reached')] : code === 'budget' ? ['Budget exceeded', t('Budget exceeded')] : [];
  if (!head) return null;
  const rest = (row.says && wrapperWords(row.says, t)) || (text.startsWith(`${head}: `) ? text.slice(head.length + 2) : '');
  return rest ? t('{label}: {value}', { label, value: rest }) : text === head ? label : null;
}
/** THE LINE OVER THE INPUT BOX in the reader's language (主开发 r18136): `code` says which of the hub's sentences the English `text` is (src/turn-state.js ACTIVITY); what a program names in it (a tool, a hook, a hint, why it asks
 *  again) stays as it is. null = the caller shows the text: a hub that sends no code, a code this page does not know, a text that is not that sentence. PURE */
export function activityWords(code, text, t) {
  const p = activityParts(code, text);
  if (!p) return null;
  switch (code) {
    case 'thinking': return t('thinking...');
    case 'responding': return t('responding');
    case 'running': return t('running {tool}', { tool: p.tool === 'tool' ? t('tool') : p.tool });   // `tool`: the hub's own word for one the program did not name
    case 'retrying': return t('API retrying ({n}/{max}, {why})…', { n: p.n, max: p.max, why: p.why === 'connection error' ? t('connection error') : p.why });
    case 'compacting': return t('Compacting the conversation…');
    case 'compact-hooks': return t('Compacting: running {hook} hooks…', { hook: p.hook });
    case 'compact-hint': return t('Compacting: {hint}', { hint: p.hint });
    case 'compact-sent': return t('Compacting context… (a large conversation takes 1–2 minutes — Stop cancels it)');
    case 'compact-asked': return t('Compacting context… — asked by {name} (1–2 minutes on a large conversation — Stop cancels it)', { name: p.name === 'another session' ? t('another session') : p.name });   // (the hub's text names the command too: no word for a person)
    default: return null;
  }
}
/** THE CARD OF A TOOL THAT ANTIGRAVITY SKIPPED for want of an approval, in the reader's language (`skipped` of its permission: the tool, the rule it offers; data/bin/agy-wrapper.js softDenyCard, whose `options` these are):
 *  its head, the names of its buttons by their ids and their `order`, which of them lets by more than this step (`wide`: not in the green of «once»), and what each «Allow» does. THE ONE THAT ALLOWS NOTHING STANDS FIRST (主开发 r19889): «once» was taken for this one step, and it starts Antigravity again with every tool allowed. null = no such card (the caller names it as any other). PURE */
export function skippedToolWords(skipped, t) {
  if (!skipped || typeof skipped !== 'object') return null;
  const rule = String(skipped.rule || ''), once = t('Allow everything for this turn, then retry'), always = rule ? t('Allow {rule} from now on, then retry', { rule }) : '', does = (label, value) => t('{label}: {value}', { label, value });
  return { head: withTool(skipped.tool, t, (tool) => t('Antigravity skipped {tool}: it needs approval', { tool })), names: { retry: once, skip: t('Do not allow: leave it skipped'), ...(rule ? { rule: always } : {}) }, order: ['skip', 'rule', 'retry'], wide: ['retry'],
    does: [...(rule ? [does(always, t("the rule goes into this Google account's own Antigravity settings and holds for every conversation on that account, until you take it out there. Antigravity restarts on this conversation and is asked to retry."))] : []),
      does(once, t("Antigravity restarts on this conversation with EVERY tool approved for one turn and is asked to retry. The turn after that is back in this conversation's mode."))] };
}
/** …and once it is answered: what was skipped, and the answer by the name of its button (`said` where the answer names none of them). null = no such card. PURE */
export function skippedToolAnswered(permission, said, t) {
  const cut = skippedToolWords(permission && permission.skipped, t), pick = String((permission && permission.selectedOptionId) || '');
  return cut && `${cut.head} — ${Object.hasOwn(cut.names, pick) ? cut.names[pick] : said}`;
}

/** B-4373 unit C (主开发 r7362 — left by unit B): A CONVERSATION's POOL MARK NOT SAVED at its CLI's first frame, in the reader's language
 *  from the record's own fact (its why; the hub's English text is the same — src/server/stdout/acp-events.js poolMarkUnsavedNotice). PURE */
export function poolMarkUnsavedWords(mark, t) {
  const why = String((mark && mark.why) || '').slice(0, 80);
  const tail = t('It keeps its pool while it runs; to keep it in its pool when it is resumed, choose the pool again in Session properties › Billing › Pool.');
  return (why === 'store_unread' ? t('The pool of this conversation was not saved — the list of pool marks could not be read.') : t('The pool of this conversation was not saved ({why}).', { why: why || 'refused' })) + ' ' + tail;
}
