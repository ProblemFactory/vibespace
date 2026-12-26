#!/usr/bin/env node
// CODE PASTED WITHOUT A FENCE HOLDS NO PAGE (row B-45c9; src/lib/chat-renderers.js, `mdReader`: `marked` in that file). An agent's text, and a peer's, is read by marked's
// own rules at the prices a typed text pays (test-path-linkify ⑪ has each of them); here is what is the agents' own:
//   ① the texts of the row: thousands of lines in one paragraph, by the time and by the price   ② what only markup has, a comment, a name for a link, a block of it: the largest text
//   that is read, and one sign more   ③ below the limits the reader says what marked says, letter for letter: the documents of this tree, thousands of mixtures
//   ④ a text that was given up leaves nothing open behind it   ⑤ the frames of a text that is still arriving
//   ⑥ formatting tags nobody closes (src/lib/safe-html.js `fewOpen`; a real browser is asked in test-chat-mermaid-chrome)
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';
import { checker } from './lib/check.mjs';
import { bestMs } from './cost-ratio.mjs';
import { startWorkMeter, linear } from './work-meter.mjs';
import { markConversationLinks } from '../src/lib/subagent-card.js';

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
const own = new Marked(), once = (f) => bestMs(f, { reps: 1 }), took = (f) => bestMs(f, { reps: 2 }), words = (s) => `<p>${escaped(s)}</p>\n`;
// the documents of this tree, as marked reads them (③ and ⑥)
const docs = fs.readdirSync(path.join(REPO, 'docs')).filter((f) => f.endsWith('.md')).map((f) => ({ f, text: read('docs/' + f) })).filter((d) => d.text.length <= 100000).map((d) => ({ ...d, html: own.parse(d.text) }));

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
  // a picture written into the text: the length of one such address is not the text's
  const DATA = 'data:image/png;base64,' + 'iVBORw0K'.repeat(6000), PICS = [`see ![a chart](${DATA}) and **b**`, `see <img src="${DATA}"> and **b**`], TWO = PICS.join(' '), counted = reader([' - (PICTURE_DATA.exec(src)?.[1].length || 0)', '']);
  ok(PICS.every((s) => reader(HOLD).parse(s) === own.parse(s)) && reader(HOLD).parse(TWO) === words(TWO) && PICS.every((s) => counted.parse(s) === words(s)), `a picture whose data, ${DATA.length} characters, stands in the text stays a picture, as markup too; two of them in one paragraph are longer than a text may be; RED (its length counted): it is a wall of letters`, { read: PICS.map((s) => reader(HOLD).parse(s).slice(0, 60)), counted: PICS.map((s) => counted.parse(s).slice(0, 60)) });
  ok(times.every((t) => t.x < 5), `none takes much more than it is weighed at: each at its limit against a star at its own, times as long: ${times.map((t) => `${t.sign} ${t.x}`).join(', ')}`, times);
}

console.log('③ below the limits it says what marked says');
{
  const now = reader(HOLD), priceOf = priced(HOLD);
  const other = docs.filter((d) => now.parse(d.text) !== d.html).map((d) => d.f), dearest = docs.map((d) => ({ f: d.f, sums: +(priceOf(d.text) / 2e8).toFixed(2) })).sort((a, b) => b.sums - a.sums);
  ok(docs.length > 40 && other.length === 0, `${docs.length} documents of this tree, up to 100 000 characters each, are read letter for letter as marked reads them, at the ordinary limits; the dearest costs ${dearest[0].sums} of the sum (${dearest[0].f})`, { other, dearest: dearest.slice(0, 5) });
  const PIECES = ['a', 'b c', ' ', '\n', '\n\n', '    ', '- ', '1. ', '> ', '# ', '===', '---', '```', '~~~', '|', '| a |', '-|-', ':-', '*', '**', '_', '__', '~~', '`', '``', '\\', '[', ']', '(', ')', '[a]', '[a]: b', '\n[a]: b "t"\n', '![', '](', '<', '>', '<b>', '</b>', '<a href="x">', '</a>', '<br/>', '<i x="', '">', '<div>', '\n</div>\n', '<pre>', '</pre>', '<!--', '-->', '<?', '?>', '<!x ', '&lt;', '&', ';', '"', "'", 'https://x.example/a', '"b', 'www.a.b', 'a@x.example', '<https://x.example/>', '<file:line>', '，', '\u{1F600}'];
  let seed = 5; const draw = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
  const mixes = Array.from({ length: 3000 }, () => Array.from({ length: 2 + draw(14) }, () => PIECES[draw(PIECES.length)]).join('')), said = mixes.map((s) => own.parse(s)), differ = (md) => mixes.filter((s, i) => md.parse(s) !== said[i]);
  const RULES = [['an address up to a quote', ['(markup ? /^(?:(?:https?|ftp)', '(!markup ? /^(?:(?:https?|ftp)']], ['a tag that ends no paragraph', [" && !markup ? /[:|]/", ' ? /[:|]/']], ['an entity as it was typed', ['return markup ? false : typedWords(cap[0]);', 'return typedWords(cap[0]);']], ['no markup read', ['...(markup ? {\n    reflink(', '...(!markup ? {\n    reflink(']]];
  const no = differ(now), reds = RULES.map(([name, c]) => ({ name, n: differ(reader(HOLD, c)).length }));
  ok(no.length === 0 && reds.every((r) => r.n > 0), `${mixes.length} mixtures of signs, markup among them, are read as marked reads them; RED (a rule of the typed reader left in): ${reds.map((r) => `${r.name}: ${r.n} are not`).join(', ')}`, { no: no.slice(0, 5), reds });
  ok(!/import \{[^}]*\bmarked\b[^}]*\} from 'marked'/.test(cr) && /\bmarked = mdReader\(true\);/.test(cr), 'the file has no other reader: marked\'s own is not imported there');
}

console.log('④ a text that was given up');
{
  const PART = ['const TYPED_READ_MAX = 2e8,', 'const TYPED_READ_MAX = 1e7,'], TEXT = `<a href="x"> <code> ${'(*a,*b),'.repeat(400)}\n\nsee https://x.example/a & b`, last = (md) => md.parse(TEXT).split('<p>').at(-1).trim(), got = [last(reader(PART)), last(reader(PART, [' Object.assign(this.state, within);', '']))];
  ok(got[0] === 'see <a href="https://x.example/a">https://x.example/a</a> &amp; b</p>' && got[1] !== got[0], `a link opened in a text that then stands as words is not open behind it: an address there is a link; RED (left open): ${got[1]}`, got);
  // a link to a sub-agent is rewritten before the text is read; one that is given up says what was typed
  const SUB = `ask [\`it\`](conversation://0b5c1e2a-3d4f-4a6b-8c7d-9e0f1a2b3c4d) of ${'(*a,*b),'.repeat(400)}`, sub = [reader(PART), reader(PART, [".replace(/\\]\\(#vs-conversation-([0-9a-f-]{36})\\)/g, '](conversation://$1)')", ''])].map((md) => md.parse(markConversationLinks(SUB)));
  ok(sub[0] === words(SUB) && sub[1] !== sub[0] && sub[1].includes('#vs-conversation-'), 'a link to a sub-agent in such a text stands as it was typed; RED (as it was rewritten for the reader): with a mark of ours in it', sub.map((h) => h.slice(0, 120)));
}

console.log('⑤ a text that is still arriving');
{
  const cv = read('src/lib/chat-view.js'), at = cv.indexOf('const wait = Math.max(0, 150 - '), part = cv.slice(at, cv.indexOf('}), wait);', at) + 10), PACE = /\n *this\._lastStreamRenderAt \+= [^\n]*/;
  const waits = (src, ms) => {
    let clock = 5000, next = null, asked = 0; const view = { _renderStreamingText() { clock += ms; } };
    const frame = new Function('performance', 'setTimeout', 'requestAnimationFrame', src).bind(view, { now: () => clock }, (f, w) => { next = f; asked = w; return 1; }, (f) => f());
    view._streamRenderPending = new Set(['m']); frame(); next(); view._streamRenderPending = new Set(['m']); frame(); return asked;
  };
  const LONG = [10, 50, 400, 5000], [now, red, free] = [part, part.replace(PACE, ''), cut(part, [['Math.min(3000, 2 * took)', '2 * took']])].map((src) => LONG.map((ms) => waits(src, ms)));
  ok(PACE.test(part) && now.join() === '140,100,800,3000' && red.join() === '140,100,0,0' && free.join() === '140,100,800,10000', `frames that took ${LONG.join(', ')} ms to read are followed by the next after ${now.join(', ')} ms: a text that is dear to read leaves the page two thirds of the time, and three seconds at the longest; RED (by the clock of the start alone): ${red.join(', ')}; RED (no ceiling): ${free.join(', ')}`, { now, red, free });
}

console.log('⑥ formatting tags nobody closes');
{
  const sh = read('src/lib/safe-html.js'), at = sh.indexOf('export const OPEN_SUM = '), part = sh.slice(at, sh.indexOf('\n}\n', sh.indexOf('export function fewOpen(')) + 2).replaceAll('export ', '');
  const few = (...cuts) => new Function(`${cut(part, cuts)}\nreturn fewOpen;`)(), now = few(), opened = (h) => h.split(/<(?:b|font) x=/).length - 1, many = (one, n = 1000) => Array.from({ length: n }, (_, i) => one(i)).join('');
  // a thousand before fifty blocks: as many stay as make fifty thousand elements, one for each tag there is; of the others the sign alone is a word now
  const LEFT = `<div>${many((i) => `<b x=${i}>w${i} `)}</div>${'<div>x</div>'.repeat(50)}`, left = now(LEFT), tags = LEFT.split('<').length;
  ok(opened(left) === Math.floor(5e4 / tags) && left.replaceAll('&lt;', '<') === LEFT && opened(now(LEFT, 3)) === 3 && opened(now(LEFT.repeat(60))) === 0, `of a thousand that are left open, among ${tags} tags, ${opened(left)} stay tags, and of the others the sign alone is written as a word`, { stay: opened(left), tags });
  // a closed one may be opened anew by every tag before its end (a block; the end of a plain element whose own one a block or a second link took away): past the sum what is open around them counts too
  const T = ['b', 'big', 'code', 'em', 'font', 'i', 's', 'small', 'strike', 'strong', 'tt', 'u'].flatMap((t) => [t, t, t]), O = T.map((t) => `<${t}>`).join(''), C = [...T].reverse().map((t) => `</${t}>`).join(''), round = (n) => `<p>${O}${'<div>x</div>'.repeat(n)}${C}</p>`;
  const ENDS = [['<p>', '<div></div>', '</p>'], ['<a>', '<a></a>', '</a>']].map(([a, m, z]) => (n) => '<q>'.repeat(n) + O + a + '<q>'.repeat(n) + m + '</q>w'.repeat(n) + z + C);
  const signs = (h) => h.split('&lt;').length - 1, BIG = round(2000), stay = Math.floor(5e4 / BIG.split('<').length), page = `<font>${'<a href="/x"><strong><code>w</code></strong></a>'.repeat(1e4)}</font>`, fewer = [signs(now(round(600))), signs(now(BIG)), signs(few(['if ((anew += open) > inside) breaks();', ''])(BIG))], whole = [now(page) === page, few(['Math.max(OPEN_SUM, 2 * parts.length)', 'Math.max(OPEN_SUM, parts.length)'])(page) === page];
  ok(fewer.join() === `0,${T.length - stay},0` && whole.join() === 'true,false', `${T.length} closed ones around six hundred blocks: all stay; around two thousand ${stay} stay, RED (blocks not counted): ${T.length - fewer[2]}; one around ten thousand links with bold code in them stays, and so do they, RED (one for each tag of the text, not two): ${whole[1] ? 'they do' : 'they do not'}`, { fewer, whole });
  const blocks = few(['      costs();\n', '      if (BLOCK.test(name)) costs();\n'], [' } costs(); } else breaks();', ' } } else breaks();']), ends = ENDS.map((of) => [signs(now(of(100))), signs(now(of(1500))) > 0, signs(blocks(of(1500)))].join());
  ok(ends.every((e) => e === '0,true,0'), `the same around fifteen hundred plain elements, a block or a second link in between: some are words; around a hundred none; RED (blocks alone counted): ${ends.map((e) => e.split(',')[2]).join(' and ')} are`, ends);
  // each closed for sure: none counts. Then a thousand times one that is not, or may not be, and the rule that says so left out: all of them would go through
  const SURE = { 'one in another': (i) => `<p><a x=${i} href="?a>b"><strong><code>w</code></strong></a></p>`, 'over a line and a picture': (i) => `<b x=${i}>1 < 2<br>w<img src=i></b>`, 'around a tag of one\'s own': (i) => `<b x=${i}>the <Thing n="${i}"> part</B >`, 'around a span': (i) => `<b x=${i}><span class="c"><i>w</i></span></b>`,
    'a card that is a link': (i) => `<a href="/c${i}"><div><h3>t</h3><p>w</p></div></a>`, 'a picture that is a link': (i) => `<a href="/p${i}"><picture><source srcset="s"><img src="i"></picture></a>`, 'a link in a table behind a drawing': (i) => `<table><tr><td><svg><path d="M0 0h1"/></svg><a href="/t${i}"><b>n</b></a></td></tr></table>`, 'a note for nobody': (i) => `<!-- a note, "${i} --><b>t</b>` };
  const count = (h, f = now) => opened(f(h, 20)), sure = Object.entries(SURE).filter(([, one]) => now(many(one), 0) !== many(one)).map(([name]) => name);
  const SPANS = 'if (NO_SPAN.test(name)) { breaks(); continue; }', NOT_WHOLE = '{ breaks(); if (formats && !end) counts(k, name); continue; }';
  const UNSURE = [['its end behind eight blocks', (i) => `<b x=${i}>${'<div>'.repeat(8)}</b>${'</div>'.repeat(8)}`, [' && !BLOCK.test(run.at(-1).name)) run.pop();', ') run.pop();']], ['in a cell', (i) => `<b x=${i}><table><tr><td></b></table>`, [SPANS, 'if (NO_SPAN.test(name)) continue;']], ['in a drawing', (i) => `<b x=${i}><svg><![CDATA[></b>]]></svg>`, [SPANS, 'if (NO_SPAN.test(name)) continue;'], [NOT_WHOLE, 'continue;']],
    ['with HTML in a drawing in between', (i) => `<svg><font x=${i}><foreignObject><span></font><font y=${i}><nobr><span><nobr></nobr></span></nobr></font>`, [' foreignobject ', ' ']], ['in a comment', (i) => `<b x=${i}><!-- </b> -->`, [NOT_WHOLE, 'continue;']], ['in a value', (i) => `<b x=${i}><i t="></b>"></i>`, [NOT_WHOLE, 'continue;']], ['out of its order', (i) => `<i><b x=${i}></i>`, ['if (run.at(-1)?.name === name)', 'while (run.length && run.at(-1).name !== name) { of.set(run.at(-1).name, of.get(run.pop().name) - 1); open--; } if (run.length)']],
    ['the first of four in one another', (i) => `<b x=${i}><b><b><b></b></b></b></b>`, ['if (formats && of.get(name) === 3) breaks();', '']], ['an end in other letters', (i) => `<b x=${i}><strike x=${i}></stri\u212ae></b>`, ["(as || '').replace(/[A-Z]/g, (c) => c.toLowerCase())", "(as || '').toLowerCase()"]]];
  const unsure = UNSURE.map(([name, one, ...c]) => ({ name, now: count(many(one)), red: count(many(one), few(...c)) }));
  ok(sure.length === 0 && unsure.every((r) => r.now <= 20 && r.red >= 1000), `one that is closed for sure is none of them: ${Object.keys(SURE).join(', ')}; one whose end a browser may not take for its own is, wherever that stands, and one with three more of its name in it: ${unsure.map((r) => `${r.name} ${r.now}, RED ${r.red}`).join(' · ')}`, { sure, unsure });
  // …and nothing in front hides them: what is no tag to a browser, or none to us, is looked into all the same
  const HID = ['<!-- <b t=" -->', '<title><b t="</title>', '<title></title t="<b t=">', '<svg><![CDATA[><b t="]]>', '<template><col><xmp></template>', '<'], hid = HID.map((before) => count(before + many((i) => `<b x=${i}>`) + '">'));
  ok(hid.every((n) => n <= 20), `a comment, a name of the page, a drawing, a template before them hide none: ${hid.join(', ')}`, hid);
  // what people write goes through as it is
  const other = docs.filter((d) => now(d.html) !== d.html).map((d) => d.f);
  const USUAL = { 'names of places, never closed': (i) => `<a name="n${i}"><h2>t</h2>`, 'bold that is never closed': () => '<p><b>t</p>', 'ends in the wrong order': (i) => `<b><i x="${i}">w</b></i>` };
  // a file as long as such files are, whose sixty sections are named by links nobody closes, with a table in each: a browser takes each off its list as the next begins, so they count once
  const README = many((i) => `<h2><a name="s${i}"/>Part ${i}</h2><p>w <code>a</code> and <code>b</code></p><p><a href="/p${i}">l</a> <strong>b</strong></p><ul><li>x</li><li>y</li></ul><table><tr><td>n<td>v<tr><td>1<td>2</table>`, 60), wordsOf = (h) => h.split('&lt;a ').length - 1;
  const named = [now, few(["if (name === 'a') { links.add(k); return; } ", '']), few([' && !OUTLASTS.test(name)) blocks -= stand.pop().n;', ' && !OUTLASTS.test(name)) { }']), few(['WALL.test(name) ? 0 : 1', '1'])].map((f) => wordsOf(f(README)));
  ok(README.split('<').length > 1500 && now(README) === README && named[1] === 60 - Math.floor(5e4 / README.split('<').length) && named.slice(2).every((n) => n > 0), `sixty sections, each named by a link nobody closes, among ${README.split('<').length} tags: as they were; RED (each of them counted): ${named[1]} of the names stand as words; RED (a block with its own end behind it taken for an open one; the open cells of a table counted): ${named.slice(2).join('; ')}`, { tags: README.split('<').length, named });
  // …but where EIGHT blocks stand open inside one, a browser leaves a piece of it on its list beside the next (test-chat-mermaid-chrome asks one): from there each counts. What stands open is seen past a comment and a drawing
  const EIGHT = '<div>'.repeat(8), SHUT = '</div>'.repeat(8), steps = (open, shut) => '<a x=f>' + many((i) => `w${open}<a x=${i}>${shut}`, 40), once = few(['  if (links.size > 1) linksOver(parts, links, left, most, typed);\n', '']);
  const STEPS = [['eight blocks', steps(EIGHT, SHUT)], ['seven', steps('<div>'.repeat(7), '</div>'.repeat(7)), ['blocks >= 8', 'blocks >= 7'], 36], ['eight tables in one another', steps('<table><tr><td>'.repeat(8), '</td></tr></table>'.repeat(8)), ['WALL.test(name) ? 0 : 1', '1'], 36], ['eight paragraphs, none with an end', steps('<p>x'.repeat(8), ''), ['if (whole && /^(?:li|p)$/.test(name) && stand.at(-1)?.name === name) blocks -= stand.pop().n; ', ''], 36], ['eight notes, each in a block of its own', steps('<div>x <!-- id --></div>'.repeat(8), ''), [' && !NOTE.test(s)) stand', ') stand'], 36], ['eight forms whose end inside an object does nothing', steps('<form><object></form></object></form>'.repeat(8), ''), ['|foreignobject|form|', '|foreignobject|']], ['eight with their ends in comments', steps('<div><!-- </div> -->'.repeat(8), SHUT), ["    if (!whole && !NOTE.test(s)) stand.push({ name: '', n: 0 });\n", '']],
    ['eight whose ends stand in a drawing', steps(`${EIGHT}<svg><foreignObject><span></foreignObject></svg>${SHUT}</span></foreignObject></svg>`, SHUT), [' && !OUTLASTS.test(name)', '']]].map(([name, h, c, red = 0]) => ({ name, now: wordsOf(now(h, 5)), once: wordsOf(once(h, 5)), red: c && wordsOf(few(c)(h, 5)), due: c && red }));
  ok(STEPS.map((r) => r.now).join() === '36,0,0,0,0,36,36,36' && STEPS.every((r) => !r.once && r.red === r.due), `forty-one links nobody closes, of which five may stay, and in between each time ${STEPS.map((r) => `${r.name}: ${r.now} are words`).join('; ')}; RED (counted once whatever stands in them; each with its own rule left out): ${STEPS.map((r) => [r.once, r.red].filter((x) => x !== undefined).join(' ')).join(', ')}`, STEPS);
  const touched = (f) => Object.entries(USUAL).filter(([, one]) => f(many(one, 60)) !== many(one, 60)).map(([name]) => name), twenty = touched((h) => now(h, 20));
  ok(docs.length > 40 && other.length === 0 && touched(now).length === 0 && twenty.join() === Object.keys(USUAL).slice(1).join(), `${docs.length} documents of this tree, and sixty each of ${Object.keys(USUAL).join('; ')}: all as they were; RED (twenty for any text): not so ${twenty.join(' and ')} (links count once)`, { other, touched: touched(now), twenty });
  // …and it takes no longer than the text does: by the steps it goes, the same on every machine (scripts/work-meter.mjs, which slows the whole process: the last leg)
  const ODD = [(n) => `<b ${'a="1" '.repeat(n)}>`, (n) => '<b a="'.repeat(n), (n) => '< / </ <! '.repeat(n), (n) => '<i ='.repeat(n), (n) => '<b>'.repeat(n), (n) => '<!---->'.repeat(n), (n) => '<title></title>'.repeat(n), (n) => '<q><b></b>'.repeat(n), (n) => '<q>'.repeat(n) + '</b>'.repeat(n), (n) => '<b></b>'.repeat(n), (n) => '<a><div>'.repeat(n)];
  startWorkMeter();
  const COUNTED = 'few-open-counted.js', eightfold = (of, ...cuts) => linear(of, new Function(`${cut(part, cuts)}\nreturn fewOpen;\n//# sourceURL=${COUNTED}`)(), 300, [COUNTED], { factor: 8 });   // (a text of its own: one that was compiled before is not counted)
  const slow = ODD.map((of) => eightfold(of)), again = eightfold(ODD[4], ['run = []; of.clear();', 'of.clear();']);
  ok(slow.every((r) => r.ok && r.w1 > 1000) && again.r > 24, `eight times the tags take ${slow.map((r) => r.r.toFixed(1)).join(', ')} times the steps; RED (what stood open is counted anew at every break): ${again.r.toFixed(1)}`, { slow, again });
}
report();
