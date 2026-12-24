#!/usr/bin/env node
// CODE PASTED WITHOUT A FENCE HOLDS NO PAGE (row B-45c9; src/lib/chat-renderers.js, `mdReader`: `marked` in that file). An agent's text, and a peer's, is read by marked's
// own rules at the prices a typed text pays (test-path-linkify ⑪ has each of them); here is what is the agents' own:
//   ① the texts of the row: thousands of lines in one paragraph, by the time and by the price   ② what only markup has, a comment, a name for a link, a block of it: the largest text
//   that is read, and one sign more   ③ below the limits the reader says what marked says, letter for letter: the documents of this tree, thousands of mixtures
//   ④ a text that was given up leaves nothing open behind it   ⑤ the frames of a text that is still arriving
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const cr = read('src/lib/chat-renderers.js'), from0 = cr.indexOf('const TYPED_READ_MAX = '), block = cr.slice(from0, cr.indexOf('\n} });\n', from0) + 6);
const cut = (src, cuts) => cuts.reduce((x, [from, to]) => { if (x.split(from).length !== 2) throw new Error('not there once: ' + from); return x.replace(from, () => to); }, src);
const escaped = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reader = (...cuts) => new Function('Marked', 'escHtml', `${cut(block, cuts)}\nreturn mdReader(true);`)(Marked, escaped);
/** what a reader pays for a message, in sums: a count, the same on every machine */
const priced = (...cuts) => {
  const sum = { at: 0, paid: 0, get left() { return this.at; }, set left(v) { if (v < this.at) this.paid += this.at - v; this.at = v; } };
  const md = new Function('Marked', 'escHtml', 'sum', `${cut(block, [...cuts, ['let typedLeft = TYPED_READ_MAX, typedMost', 'let typedMost']]).replaceAll('typedLeft', 'sum.left')}\nreturn mdReader(true);`)(Marked, escaped, sum);
  return (s) => { sum.paid = 0; md.parse(s); return sum.paid; };
};
const HOLD = ['const TYPED_HOLD = 1000;', 'const TYPED_HOLD = Infinity;'];   // (what is read is asked there, not how long it took)
const own = new Marked(), once = (f) => { const t0 = performance.now(); f(); return performance.now() - t0; }, took = (f) => Math.min(once(f), once(f), once(f)), words = (s) => `<p>${escaped(s)}</p>\n`;

console.log('① code in one paragraph');
{
  const LINES = { 'names that begin with an underscore': (i) => `  _a = _b(_c, _d) + _e${i};`, 'pointers of C': (i) => `  *a = f(*b, *c) + *d${i};`, 'a log whose tags begin with one': (i) => `12:00:0${i % 10} [_worker] started task ${i}` };
  const text = (line, n) => Array.from({ length: n }, (_, i) => line(i)).join('\n'), now = reader(HOLD), priceOf = priced(HOLD);
  const all = Object.entries(LINES).map(([name, line]) => ({ name, sums: [100, 300, 700, 3000].map((n) => +(priceOf(text(line, n)) / 2e8).toFixed(2)), read: now.parse(text(line, 100)) === own.parse(text(line, 100)), words: now.parse(text(line, 3000)) === words(text(line, 3000)) }));
  ok(all.every((a) => a.read && a.words && a.sums.every((s) => s < 2.2)), `a hundred lines are read as marked reads them, three thousand stand as words, every one of them there; what 100, 300, 700 and 3 000 lines cost, in sums: ${all.map((a) => `${a.name} ${a.sums.join(', ')}`).join(' · ')}`, all);
  // five hundred lines, no longer than a text may be: it is the price that holds them
  const some = text(LINES['names that begin with an underscore'], 500), dear = now.parse(some), unweighed = reader(HOLD, ['190 * ', '0 * '], ['8 * read.length', '0']).parse(some);
  ok(some.length < 15000 && dear === words(some) && unweighed === own.parse(some), `five hundred lines, ${some.length} characters, stand as words by what they would cost; RED (an emphasis not weighed): they are read`, { length: some.length, dear: dear.slice(0, 80), unweighed: unweighed.slice(0, 80) });
  // by the time, past the length: against a small text of the same lines, eight times as many
  const line = LINES['names that begin with an underscore'], grows = (md, by) => +(by(() => md.parse(text(line, 800))) / took(() => md.parse(text(line, 100)))).toFixed(1);
  let g; for (let i = 0; i < 3 && !(g?.red > 4 * g?.now); i++) g = { now: grows(now, took), red: grows(own, once) };   // (read again when the machine was busy)
  ok(g.red > 4 * g.now && g.now < 8, `eight times as many lines take ${g.now} times as long; RED (marked's own reader): ${g.red} times`, g);
}

console.log('② what only markup has');
{
  const PART = ['const TYPED_READ_MAX = 2e8, TYPED_LONG = 20000;', 'const TYPED_READ_MAX = 1e7, TYPED_LONG = Infinity;'], small = reader(PART), END = ' ~~end~~', isRead = (h) => h.includes('<del>end</del>');
  const FAR = ["sign[0] === '<' ? 2 :", "sign[0] === '<' ? 0 :"], behind = (s) => (n) => 'x ' + s.repeat(n) + END;
  const SIGNS = [['a star', behind('(*a,*b),'), '190 * ', '0 * '], ['a comment nothing closes', behind('<!--a '), ...FAR], ['an instruction', behind('<?a '), ...FAR], ['a declaration', behind('<!a '), ...FAR],
    ['a name for a link', (n) => `${Array.from({ length: n }, (_, k) => `[n${k}]: x`).join('\n')}\n\n${'a\n\n'.repeat(400)}x${END}`, '50 + 5 * brackets', '0'], ['a bracket, and many names', (n) => `${Array.from({ length: 200 }, (_, k) => `[n${k}]: x`).join('\n')}\n\nx ${'[b] '.repeat(n)}${END}`, '5 * brackets', '0'],
    ['a name that is asked for', (n) => `[r]: x\n\nx ${'[r] '.repeat(n)}${END}`, '0.3 * brackets', '0 * brackets'], ['a name that stands for a long title', (n) => `[r]: x "${'t'.repeat(1000)}"\n\nx ${'[r] '.repeat(n)}${END}`, '50 * (to.href.length', '0 * (to.href.length']];
  const mostOf = (fits) => { let lo = 1, hi = 2; while (fits(hi)) { lo = hi; hi *= 2; } while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (fits(mid)) lo = mid; else hi = mid; } return lo; };
  const weighed = SIGNS.map(([sign, text, from, to]) => { const n = mostOf((k) => isRead(small.parse(text(k)))); return { sign, text, n, under: small.parse(text(n)) === own.parse(text(n)), over: isRead(small.parse(text(n + 1))), red: isRead(reader(PART, [from, to]).parse(text(n + 1))) }; });
  ok(weighed.every((w) => w.under && !w.over && w.red), `the largest text of each that is read, as marked reads it, and with one more it is not; RED (that sign not weighed): it is: ${weighed.map((w) => `${w.sign} × ${w.n}`).join(', ')}`, weighed.filter((w) => !(w.under && !w.over && w.red)));
  const starMs = () => took(() => small.parse(weighed[0].text(weighed[0].n))), times = weighed.map((w) => { let x = Infinity; for (let i = 0; i < 3 && x >= 5; i++) x = Math.min(x, took(() => small.parse(w.text(w.n))) / starMs()); return { sign: w.sign, x: +x.toFixed(2) }; });
  // the names are listed once a message, also where nothing is left to read a text with
  const NAMED = `${Array.from({ length: 50 }, (_, k) => `[n${k}]: x`).join('\n')}\n\n${'# a\n'.repeat(300)}`, lists = (...cuts) => { let n = 0; const O = Object.create(Object, { keys: { value: (o) => { n++; return Object.keys(o); } } }); new Function('Marked', 'escHtml', 'Object', `${cut(block, cuts)}\nreturn mdReader(true);`)(Marked, escaped, O).parse(NAMED); return n; }, listed = [lists(), lists(['this.typedNames ??= ', 'this.typedNames = '])];
  ok(listed[0] === 1 && listed[1] === 300, `fifty names over three hundred headings are listed ${listed[0]} time; RED (for each text): ${listed[1]}`, listed);
  // a block of markup that ends in its last line, four times as long
  const PRE = (n) => '<pre>' + '</pre>'.repeat(n), OLD = ["html: new RegExp(block.html.source.replace('[^\\\\n]*\\\\n+|$)', '[^\\\\n]*(?:\\\\n+|$)|$)'), block.html.flags), ", ''], longer = (md) => +(took(() => md.parse(PRE(6000))) / took(() => md.parse(PRE(1500)))).toFixed(1);
  let pre; for (let i = 0; i < 3 && !(pre?.red > 2 * pre?.now); i++) pre = { now: longer(reader()), red: longer(reader(OLD)) };
  ok(pre.red > 2 * pre.now && [PRE(3), PRE(3) + '\nx', PRE(3) + '\n\nx', '<pre>a\n</pre> b\nc'].every((s) => reader().parse(s) === own.parse(s)), `a block that ends four times as often in its last line takes ${pre.now} times as long; RED (marked's own rule): ${pre.red}`, pre);
  ok(times.every((t) => t.x < 5), `none takes much more than it is weighed at: each at its limit against a star at its own, times as long: ${times.map((t) => `${t.sign} ${t.x}`).join(', ')}`, times);
}

console.log('③ below the limits it says what marked says');
{
  const now = reader(HOLD), docs = fs.readdirSync(path.join(REPO, 'docs')).filter((f) => f.endsWith('.md')).map((f) => ({ f, text: read('docs/' + f) })).filter((d) => d.text.length <= 100000), priceOf = priced(HOLD);
  const other = docs.filter((d) => now.parse(d.text) !== own.parse(d.text)).map((d) => d.f), dearest = docs.map((d) => ({ f: d.f, sums: +(priceOf(d.text) / 2e8).toFixed(2) })).sort((a, b) => b.sums - a.sums);
  ok(docs.length > 40 && other.length === 0, `${docs.length} documents of this tree, up to 100 000 characters each, are read letter for letter as marked reads them, at the ordinary limits; the dearest costs ${dearest[0].sums} of the sum (${dearest[0].f})`, { other, dearest: dearest.slice(0, 5) });
  const PIECES = ['a', 'b c', ' ', '\n', '\n\n', '    ', '- ', '1. ', '> ', '# ', '===', '---', '```', '~~~', '|', '| a |', '-|-', ':-', '*', '**', '_', '__', '~~', '`', '``', '\\', '[', ']', '(', ')', '[a]', '[a]: b', '\n[a]: b "t"\n', '![', '](', '<', '>', '<b>', '</b>', '<a href="x">', '</a>', '<br/>', '<i x="', '">', '<div>', '\n</div>\n', '<pre>', '</pre>', '<!--', '-->', '<?', '?>', '<!x ', '&lt;', '&', ';', '"', "'", 'https://x.example/a', '"b', 'www.a.b', 'a@x.example', '<https://x.example/>', '<file:line>', '，', '\u{1F600}'];
  let seed = 5; const draw = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
  const mixes = Array.from({ length: 6000 }, () => Array.from({ length: 2 + draw(14) }, () => PIECES[draw(PIECES.length)]).join('')), said = mixes.map((s) => own.parse(s)), differ = (md) => mixes.filter((s, i) => md.parse(s) !== said[i]);
  const RULES = [['an address up to a quote', ['(markup ? /^(?:(?:https?|ftp)', '(!markup ? /^(?:(?:https?|ftp)']], ['a tag that ends no paragraph', [" && !markup ? /[:|]/", ' ? /[:|]/']], ['an entity as it was typed', ['return markup ? false : typedWords(cap[0]);', 'return typedWords(cap[0]);']], ['no markup read', ['...(markup ? {\n    reflink(', '...(!markup ? {\n    reflink(']]];
  const no = differ(now), reds = RULES.map(([name, c]) => ({ name, n: differ(reader(HOLD, c)).length }));
  ok(no.length === 0 && reds.every((r) => r.n > 0), `${mixes.length} mixtures of signs, markup among them, are read as marked reads them; RED (a rule of the typed reader left in): ${reds.map((r) => `${r.name}: ${r.n} are not`).join(', ')}`, { no: no.slice(0, 5), reds });
  ok(!/import \{[^}]*\bmarked\b[^}]*\} from 'marked'/.test(cr) && /\bmarked = mdReader\(true\);/.test(cr), 'the file has no other reader: marked\'s own is not imported there');
}

console.log('④ a text that was given up');
{
  const PART = ['const TYPED_READ_MAX = 2e8,', 'const TYPED_READ_MAX = 1e7,'], TEXT = `<a href="x"> <code> ${'(*a,*b),'.repeat(400)}\n\nsee https://x.example/a & b`, last = (md) => md.parse(TEXT).split('<p>').at(-1).trim(), got = [last(reader(PART)), last(reader(PART, [' Object.assign(this.state, within);', '']))];
  ok(got[0] === 'see <a href="https://x.example/a">https://x.example/a</a> &amp; b</p>' && got[1] !== got[0], `a link opened in a text that then stands as words is not open behind it: an address there is a link; RED (left open): ${got[1]}`, got);
}

console.log('⑤ a text that is still arriving');
{
  const cv = read('src/lib/chat-view.js'), at = cv.indexOf('const wait = Math.max(0, 150 - '), part = cv.slice(at, cv.indexOf('}), wait);', at) + 10), PACE = /\n *this\._lastStreamRenderAt \+= [^\n]*/;
  const waits = (src, ms) => {
    let clock = 5000, next = null, asked = 0; const view = { _renderStreamingText() { clock += ms; } };
    const frame = new Function('Date', 'setTimeout', 'requestAnimationFrame', src).bind(view, { now: () => clock }, (f, w) => { next = f; asked = w; return 1; }, (f) => f());
    view._streamRenderPending = new Set(['m']); frame(); next(); view._streamRenderPending = new Set(['m']); frame(); return asked;
  };
  const now = [10, 50, 400].map((ms) => waits(part, ms)), red = [10, 50, 400].map((ms) => waits(part.replace(PACE, ''), ms));
  ok(PACE.test(part) && now.join() === '140,100,800' && red.join() === '140,100,0', `frames that took 10, 50 and 400 ms to read are followed by the next after ${now.join(', ')} ms: a text that is dear to read leaves the page two thirds of the time; RED (by the clock of the start alone): ${red.join(', ')}`, { now, red });
}
report();
