// THE RELEASE's OWN WAY TO DRAW THE LINE OF A RESUMED CONVERSATION (2.369.463, src/lib/chat-input.js ChatInput.setResumedBy), word for word: the red beside the legs of row B-ae0a (test-resumed-line,
// test-resumed-line-chrome). One text in one element, for as long as the fact stands: no press on it, no ✕, and of the names what the text holds.
//   releaseLine(el, line)  — in the page or in process: draws `line` into `el` as that release did (its words in English, the time as it is handed in)
const METHOD = String.raw`  setResumedBy(line) {
    const el = this._resumedLine;
    if (!el) return;
    const ok = !!(line && line.at && line.params && line.params.what);
    el.hidden = !ok;
    const p = ok ? { when: stampAt(line.at), what: String(line.params.what) } : null;
    // who ALLOWED it, when the conversation had been ended on purpose (the job's grant — the person, or a manager key by name);
    // a hand-over refused AFTER the resume says why (the words wait for its next turn)
    // place-8 (主开发 2026-11-20 03:44Z): resumed, but its agent never took the message — said as that, with the way on
    const miss = ok && line.refused ? line.refused.code : null, q = ok ? { ...p, seconds: String(Number(line.params.seconds) || 60) } : null;
    if (miss === 'inbox_not_open') { el.textContent = t('Resumed {when} to deliver: {what} — its agent did not open its inbox within {seconds} s, so the message waits for its next turn: send anything to start it, or end and resume it', q); return; }
    if (miss === 'no_mid_session') { el.textContent = t('Resumed {when} to deliver: {what} — its agent takes no message mid-session, so the message waits for its next turn: send anything to start it', q); return; }
    if (miss === 'inbox_gone') { el.textContent = t('Resumed {when} to deliver: {what} — it ended again before its agent opened its inbox; the message waits: resume it to receive it', q); return; }
    el.textContent = !ok ? '' : line.refused ? t('Resumed {when} to deliver: {what} — but the hand-over was refused: {why}', { ...p, why: refusalWords(line.refused.code, line.refused) })
      : line.afterError ? t('Started {when} after the vendor\'s error to deliver: {what} — once; if it stops the same way again, only your Resume starts it', p)   // B-882d
      : line.by && line.by.kind === 'person' ? t('Resumed {when} to deliver: {what} — you allowed it', p)
      : line.by && line.by.kind === 'key' ? t('Resumed {when} to deliver: {what} — allowed by the key «{by}»', { ...p, by: String(line.params.by || '') })
        : t('Resumed {when} to deliver: {what}', p);
  }`;
/** the source of `(el, line, when) => void`, to be run where the element is */
export const RELEASE_LINE = `(el, line, when = '14:21') => { const t = (k, p = {}) => k.replace(/\\{(\\w+)\\}/g, (_, x) => (p[x] === undefined ? '{' + x + '}' : p[x])), stampAt = () => when, refusalWords = (c) => c; ({ ${METHOD} }).setResumedBy.call({ _resumedLine: el }, line); }`;
export const releaseLine = new Function(`return ${RELEASE_LINE};`)();
