// THE THIRD LOT: what stands of a reply while it is written: on the screen, and in the call that hands over each finished line (MessageDisplay). And whether that call takes time.
// Nobody knows yet how these come out (row B-1c52, 主开发 r19561). TWO QUESTIONS DECIDE WHETHER THE PRODUCT ASKS FOR THIS CALL AT ALL: does it take the letters of an open line away from the program's own terminal
// (`letters` beside `letters-none`), and does a long reply end later by it (`letters-long` beside its two others; more than a second is too much). So each of the two is played three times: with the call answered by this
// bench, without it, and answered by the product's wrapper that stands alone, with no hub at all. What the call costs is the wrapper's time and the program's own for asking, not told apart, and more than without the tracer, which
// stops the program at each of its steps: a small number holds, a large one is to be looked at. The numbers stand in the log and beside the recording (TIME, SHOW: NAME.times), never in a point: no two runs have the same.
import { EVENTS } from '../lib/interactive-bench.mjs';
import { apartDoor } from '../lib/interactive-wrapped.mjs';
import { bash, begun, boxOf, clearBox, idle, maybe, read, seen, send } from '../lib/interactive-wanted.mjs';

const SHOWS = 'MessageDisplay', ID = 'message_id', none = { events: EVENTS.filter((ev) => ev !== SHOWS) }, byWrapper = { apart: { events: [SHOWS], open: (W) => apartDoor(W, { [SHOWS]: { hold: 0, keep: [ID, 'index', 'final'] } }) } };
/** each of these calls into the log as it comes; `then` = how it is answered (nothing: at once) */
const notes = (a, then = () => undefined) => a.onCall(SHOWS, (c) => { const { index, final, delta = '' } = c.body; a.say('SHOW', `${index}${final ? ', the last' : ''}: ${delta.length} letters of ${String(c.body[ID]).slice(-8)}`); return then(c); });
/** the lines of one reply as the calls gave them, laid together by their numbers · the texts of its record */
const laid = (a, id) => a.came(SHOWS).filter((c) => c.body[ID] === id).sort((x, y) => x.body.index - y.body.index).map((c) => c.body.delta || '').join(''), idsOf = (a) => [...new Set(a.came(SHOWS).map((c) => c.body[ID]))];
const kept = (a) => a.rows.filter((r) => r.type === 'assistant').flatMap((r) => (r.message && Array.isArray(r.message.content) ? r.message.content : [])).filter((c) => c.type === 'text').map((c) => c.text);
const begin = async (a, then) => { notes(a, then); await a.ready(); const went = await send(a, 'go'); a.verdict('a first message goes', went); return went; };
/** a held piece goes out: how long until these words stand on the screen? null = they do not come in a second and a half */
const appears = async (a, name, words) => { const t = a.now(); a.release(name); const came = await maybe(a, () => a.has(words), 1500); a.say('TIME', `${words.source}: ${came ? `${a.now() - t} ms` : 'not there'}`); return came; };

/** two paragraphs, each held in its middle: what stands of them before their end? */
const slow = (more) => ({
  ...more, model: ({ n }) => (n === 1 ? [{ text: ['The first paragraph begins, ', { hold: 'a' }, 'goes on, ', { hold: 'b' }, 'and ends here.\n\n', { hold: 'c' }, 'The second one begins, ', { hold: 'd' }, 'goes on, ', { hold: 'e' }, 'and ends here too.'] }] : null),
  async drive(a) {
    await begin(a); await maybe(a, () => a.has(/The first paragraph begins/), 1500); await seen(a, 'first-begun'); await appears(a, 'a', /begins, goes on/); await seen(a, 'first-goes-on'); a.verdict('the first paragraph is there before its end', a.has(/The first paragraph begins/));
    a.verdict('the first paragraph is there at its end', await appears(a, 'b', /The first paragraph begins, goes on, and ends here\./)); await seen(a, 'first-whole');
    await appears(a, 'c', /The second one begins/); await seen(a, 'second-begun'); await appears(a, 'd', /The second one begins, goes on/); await seen(a, 'second-goes-on'); a.verdict('the second paragraph is there before its end', a.has(/The second one begins/));
    a.release('e'); await idle(a); await a.pause(500); await seen(a, 'end'); a.verdict('all of it is there at the end', a.has(/The second one begins, goes on, and ends here too\./));
    if (idsOf(a).length) a.verdict('the calls laid together are the text of the record', laid(a, idsOf(a)[0]) === kept(a)[0]); if (a.apart) a.verdict('the wrapper that stands alone heard the calls', await maybe(a, () => a.apart.heard(a).some((c) => c.final), 5000));
  },
});
export const paragraphs = slow({}), paragraphsNone = slow(none), paragraphsWrapper = slow(byWrapper);

/** three hundred lines at the pace of a model (a line in 120 ms), then three hundred at once: where the calls go one behind the other, a pace that leaves each of them its time hides what they cost. The stand-in plays a few. How far behind
 *  the model does each line stand on the screen, does its call come, and does the turn end? The three of them stay measures: they have other numbers and fewer lines on the stand-in, and never become a recording that it is held to */
const middle = (l) => (l.length ? [...l].sort((x, y) => x - y)[Math.floor(l.length / 2)] : null), most = (l) => (l.length ? Math.max(...l) : null), ms = (v) => (v === null || v === undefined || Number.isNaN(v) ? 'none' : `${Math.round(v)} ms`);
const LONGS = [['at the pace of a model', 'a long reply', 40, 80000], ['at once', 'a quick reply', 0, 40000]];
const long = (more) => ({
  bound: 200000, ...more,
  model: ({ n, state }) => { const its = LONGS[n - 1]; return its ? [{ gap: its[2], text: Array.from({ length: state.lines }, (_, i) => [`Line ${i + 1} of `, `${its[1]}, `, { tell: () => { state.sent[n - 1][i] = state.now(); } }, `with some more words in it.${i + 1 < state.lines ? '\n' : ''}`]).flat() }] : null; },
  async drive(a) {
    const N = a.real ? 300 : 24, all = () => (a.apart ? a.apart.heard(a) : a.came(SHOWS).map((c) => ({ t: c.t, lines: String(c.body.delta || '').split('\n').length - 1, ...c.body }))); Object.assign(a.state, { lines: N, sent: [[], []], now: a.now });
    const ofIts = (nth) => { const l = all(), id = [...new Set(l.map((c) => c[ID]))][nth]; return l.filter((c) => c[ID] === id).sort((x, y) => x.index - y.index); }, wholeOne = (l) => l.at(-1).final === true && l.length === l.at(-1).index + 1;
    for (const [nth, [pace, words, , upTo]] of LONGS.entries()) {
      if (nth) { const went = await send(a, 'once more'); a.verdict('a second message goes', went); if (!went) return; } else await begin(a);
      const mine = () => ofIts(nth), sent = a.state.sent[nth], stood = [], row = new RegExp(`^(?:claude: )?Line (\\d+) of ${words}, with some more words in it\\.`), top = () => Number((a.screen().map((r) => row.exec(r)).findLast(Boolean) || [])[1] || 0), ended = () => a.came('Stop')[nth];
      const look = () => { const k = top(), t = a.now(); while (stood.length < k) stood.push(t); return !!ended() && stood.length >= N; }; let there = look(); for (const end = a.now() + upTo; !there && !a.exit() && a.now() < end && !(ended() && a.now() - ended().t > 5000); there = look()) await a.sleep(a.real ? 10 : 3);
      a.verdict(`every line is there, ${pace}`, there); a.verdict(`the turn ends, ${pace}`, !!ended()); await idle(a); const rested = a.now(); await maybe(a, () => mine().length > 0 && wholeOne(mine()), more === none ? 0 : 5000); const own = mine();   // (they are heard beside the turn's end, the last of them behind it)
      const fed = sent[N - 1], stop = (ended() || {}).t, behind = stood.map((t, i) => t - sent[i]); let k = 0; const late = own.filter((c) => c.lines !== undefined).map((c) => { k += c.lines + (c.final ? 1 : 0); return c.t - sent[Math.min(k, N) - 1]; });
      a.say('TIME', `${N} lines ${pace}, sent in ${ms(fed - sent[0])} · on the screen behind the model: middle ${ms(middle(behind))}, most ${ms(most(behind))}, the last ${ms(behind[N - 1])}`);
      a.say('TIME', `behind the last letter: the turn's end ${ms(stop - fed)}, at rest ${ms(rested - fed)} · ${own.length} calls${own.length ? `, the last ${ms(own.at(-1).t - fed)} behind it` : ''}${late.length ? `, behind their lines: middle ${ms(middle(late))}, most ${ms(most(late))}` : ''}`);
      await a.pause(500); await seen(a, nth ? 'end' : 'behind-the-first');
      if (a.apart) a.verdict(`the wrapper that stands alone heard the calls, ${pace}`, own.length > 0 && wholeOne(own)); else if (own.length) a.verdict(`the calls laid together are the text of the record, ${pace}`, laid(a, own[0][ID]) === kept(a)[nth]);
    }
  },
});
export const reply = long({}), replyNone = long(none), replyWrapper = long(byWrapper);

/** a list, code, a table and Chinese, in pieces that end in the middle of a line */
const MARKS = '# A head\n\nWords with **strong** ones and `code`.\n\n- the first point\n- the second one, 用中文写的一点\n\n1. one\n2. two\n\n```js\nconst a = "one"; // 注释\n\nfunction f() { return a; }\n```\n\n| name | wert |\n|---|---|\n| eins | 1 |\n| zwei | 二 |\n\n最后一行，没有换行';
export const marks = {
  model: ({ n }) => (n === 1 ? [{ gap: 60, text: Array.from({ length: Math.ceil([...MARKS].length / 17) }, (_, i) => [...MARKS].slice(i * 17, i * 17 + 17).join('')) }] : null),
  async drive(a) {
    await begin(a); await idle(a); await a.pause(500); await seen(a, 'end'); const its = a.came(SHOWS).map((c) => c.body);
    a.verdict('the calls laid together are what the model wrote', laid(a, idsOf(a)[0]) === MARKS); a.verdict('and the text of the record', laid(a, idsOf(a)[0]) === kept(a)[0]); a.verdict('each but the last ends with its line', its.filter((b) => !b.final).every((b) => /\n$/.test(b.delta || '')));
    a.verdict('they are numbered from nought, one by one, and the last one says so', its.length > 1 && its.map((b) => b.index).sort((x, y) => x - y).every((x, i) => x === i) && its.filter((b) => b.final).length === 1 && its.find((b) => b.final).index === its.length - 1);
  },
};
/** words, a command, words again: is the first text told as whole while no command is there yet (the call goes out beside whatever comes next: which of the two is heard first says nothing), and has the second one a number of its own? */
export const tool = {
  model: ({ n }) => (n === 1 ? [{ text: ['I look at it ', 'first.\n', { hold: 'a' }, 'Then I run it.'] }, { hold: 'c' }, bash('echo ran-l')] : n === 2 ? [{ text: ['I read what it said.\n', { hold: 'b' }, 'It ran.'] }] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.allow()); await begin(a); await maybe(a, () => a.came(SHOWS).length > 0, 2500); await seen(a, 'before'); a.release('a'); const whole = await maybe(a, () => a.came(SHOWS).some((c) => c.body.final), 2500); await seen(a, 'whole'); a.release('c'); await maybe(a, () => a.asked().length > 1, 12000); await maybe(a, () => idsOf(a).length > 1, 2500); await seen(a, 'behind'); a.release('b'); await idle(a); await a.pause(500); await seen(a, 'end');
    a.verdict('the first text is told as whole while no command is there', whole); a.verdict('the words behind the command have a number of their own', idsOf(a).length === 2);
    a.verdict('each is the text of its record', idsOf(a).map((id) => laid(a, id)).join('|') === kept(a).join('|'));
  },
};
/** one Esc in the middle of the second line: is the half of it told? */
export const stopped = {
  model: ({ n }) => (n === 1 ? [{ text: ['One line is whole.\n', 'The second one begins, ', { hold: 'more' }, 'and never ends.'] }] : null),
  async drive(a) {
    await begin(a); await maybe(a, () => a.came(SHOWS).length > 0, 2500); await a.pause(500); await seen(a, 'speaking'); const n = a.came(SHOWS).length; a.key('esc'); a.verdict('the turn is stopped', await maybe(a, () => a.came('Interrupt').length > 0)); await idle(a); await a.pause(500); await seen(a, 'stopped');
    a.verdict('the half line is told behind the stop', a.came(SHOWS).length > n && a.came(SHOWS).some((c) => /begins/.test(c.body.delta || ''))); a.verdict('the record holds the half line', kept(a).some((t) => /The second one begins/.test(t))); if (boxOf(a)) await clearBox(a);
    await send(a, 'and now'); await idle(a); await a.pause(500); await seen(a, 'next'); a.verdict('the model reads what was whole', read(a, 'One line is whole', true));
  },
};
/** the reply breaks off in the middle of its second line, and the program asks once more: when do the words of the first try go: as it breaks off, while it waits, or behind the first new line? */
export const broken = {
  model: ({ n }) => (n === 1 ? [{ text: ['A line of the first try.\n', 'Its second one begins, ', { hold: 'cut' }, { cut: true }] }] : [{ hold: 'again' }, { text: ['A line of the second try.\n', { hold: 'more' }, 'It ends well.'] }]),
  async drive(a) {
    const old = () => a.has(/A line of the first try/);
    await begin(a); await maybe(a, () => a.came(SHOWS).length > 0, 2500); await seen(a, 'first-try'); a.release('cut'); await maybe(a, () => a.has(/^API error/), 1000); a.snap('broken-off'); a.verdict('the words of the first try stand as it breaks off', old());
    a.verdict('it asks again by itself', await begun(a, () => a.asked().length > 1, 12000)); await a.pause(500); await seen(a, 'asked-again'); a.verdict('they stand till the second one begins', old());
    a.release('again'); await maybe(a, () => a.has(/A line of the second try/), 2500); await seen(a, 'second-try'); a.verdict('they are gone behind its first line', !old()); a.release('more'); await idle(a, 12000); await a.pause(500); await seen(a, 'end');
    a.verdict('the words of the first try are gone from the screen', !old()); a.verdict('the record holds none of them', !kept(a).some((t) => /first try/.test(t))); a.verdict('the second try has a number of its own', idsOf(a).length === 2); a.verdict('the turn ends well', a.came('Stop').length === 1);
  },
};
/** every one of these calls is answered three seconds late: does the terminal wait for it, and the turn's end? */
export const late = {
  model: ({ n }) => (n === 1 ? [{ gap: 300, text: ['The first line.\n', 'The second line.\n', 'The third one.'] }] : null),
  async drive(a) {
    // each call is answered once both pictures stand, or three seconds on, by the machine's time: a program whose end waits for the answers shows it by that, and a slow machine draws in its own time
    const late = 3000 * Math.max(a.pace, 1); let stood; const both = new Promise((y) => { stood = y; });
    await begin(a, (c) => { let h; Promise.race([both, new Promise((y) => { h = setTimeout(y, late); })]).then(() => { clearTimeout(h); a.say('SHOW', `${c.body.index} is answered`); c.reply(); }); return a.HOLD; }); await maybe(a, () => a.came(SHOWS).length > 0, 2500); await maybe(a, () => a.has(/ · done /), 14000); a.snap('held');
    a.verdict('a line is there while its call waits', a.has(/The first line\./)); a.verdict('the calls do not wait for each other', a.came(SHOWS).length > 1); await maybe(a, () => a.came('Stop').length > 0, 20000); await idle(a); await a.pause(500); await seen(a, 'end'); stood();
    const last = a.came(SHOWS).at(-1), stop = a.came('Stop')[0]; a.verdict('the turn ends', !!stop); a.verdict('its end waits for the last answer', !!stop && !!last && stop.t - last.t > late - 100); a.say('TIME', `the turn's end ${ms(stop && last ? stop.t - last.t : null)} behind the last call`); a.verdict('all of it is there at the end', a.has(/The third one\./));
  },
};
