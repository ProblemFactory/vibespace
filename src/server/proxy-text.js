'use strict';
/**
 * ORCH — THE TEXT STEPS OF THE EMBEDDED BROWSER'S PROXY (row B-9d93, 主开发 r15148). The package (unblocker 2.3.1) rewrites a page's text in
 * three steps: its coding (lib/charsets.js `decodeCharset`), its addresses (lib/url-prefixer.js `prefixUrls`) and its head
 * (lib/client-scripts.js `injector`). They are written again here, and `quickSteps` puts these in the place of the package's, by name, in every
 * instance the hub makes (src/server/proxy-pass.js `answered`).
 * THE LAW: A PIECE OF A PAGE IS READ A BOUNDED NUMBER OF TIMES, whatever stands in it and however the site cuts it: no step goes over what it
 * holds back once more for each piece that comes, and no expression starts over from each place where a tag could begin.
 * THE TEXT THAT COMES OUT IS THE PACKAGE'S OWN, at every cut of the page into pieces (scripts/test-proxy-post.mjs reads both side by side), but for
 * four things, each on purpose:
 *  (1) what a step holds back has an end, HOLD_MAX: a page that has named no coding by then, its head still open, goes on as the package lets one go
 *      on that never names any; a word without an end goes on, but for its last characters (`cutAt`), and so does an «url(» with a gap without an end
 *      behind it. From there the page goes on piece by piece: the two edits made once in a piece (the head's script, the doctype) may be made again in
 *      a later one, as on every page that names its coding at once;
 *  (2) in the head's script the page's address stands as it is: the package reads a «$» in it as a pattern of its own;
 *  (3) a coding's name longer than NAME_MAX is replaced where it stands, not at the first place of the tag that holds the same words;
 *  (4) a coding nobody knows is not said in the journal.
 */
const { Transform, PassThrough } = require('stream');
const URLL = require('url');
const types = require('unblocker/lib/content-types.js');
const iconv = require('module').createRequire(require.resolve('unblocker'))('iconv-lite');   // the package's own copy: the same codings, by the same names

const HOLD_MAX = 256 * 1024, NAME_MAX = 64;

// ── THE CODING ──
// The package looks for the first match of  <\?xml[^>]+encoding="([^">]+)"  |  <meta [^>]*charset=['"]?([^ '">]+)['"]  (any letter case).
// Between two «>» that is: the earlier of the first «<?xml» and the first «<meta » that has a value, and of its values the LAST one.
const OUTSIDE = /<\?xml|<meta |<\/head>/gi, INSIDE = />|<\?xml|<meta |encoding="|charset=/gi, IN_VALUE = /[ '">]|<\?xml|<meta |encoding="|charset=/gi, IN_XML = /[">]|<\?xml|<meta |encoding="|charset=/gi;   // the last: an xml value alone is open, and only a «"» ends that one
const LONGEST = 'encoding="'.length;
/** the two expressions as ONE walk: `feed` it the text piece by piece, each piece once → the match as it stands after that piece, or null:
 *  {open, from, to} = the tag's «<», the value's first character, its closing quote */
class CharsetWalk {
  constructor() { this.at = 0; this.tail = ''; this.head = false; this.found = null; this.next(); }
  /** after a «>» with nothing found before it */
  next() { this.xml = { open: -1, value: null, from: -1 }; this.meta = { open: -1, value: null, from: -1, quoted: false, before: -1 }; }   // from: where a value that has no end yet begins; before: the one it began inside of
  best() {
    const { xml, meta } = this, k = xml.value && (!meta.value || xml.open < meta.open) ? xml : meta;
    return this.found || (k.value && { open: k.open, from: k.value[0], to: k.value[1] });
  }
  /** a character that ends a value: a space or a «>» leaves a charset without one, a quote closes it (or opens it, where it stands first) */
  ends(c, i) {
    const { xml, meta } = this;
    if (meta.from >= 0) {
      const quote = c === '"' || c === '\'';
      if (quote && i > meta.from) { meta.value = [meta.from, i]; meta.from = -1; }
      else if (quote && !meta.quoted) { if (meta.before >= 0) meta.value = [meta.before, i]; meta.from = i + 1; meta.quoted = true; }
      else meta.from = -1;
      meta.before = -1;
    }
    if (c === '"' && xml.from >= 0) { if (i > xml.from) xml.value = [xml.from, i]; xml.from = -1; }
  }
  feed(text) {
    const s = this.tail + text, read = this.tail.length, base = this.at - read;
    for (let next = 0; !this.found;) {
      const { xml, meta } = this, words = xml.open < 0 && meta.open < 0 ? OUTSIDE : meta.from >= 0 ? IN_VALUE : xml.from >= 0 ? IN_XML : INSIDE;
      words.lastIndex = next; const m = words.exec(s); if (!m) break;
      next = words.lastIndex; if (next <= read) continue;   // a word of the piece before
      const w = m[0].toLowerCase(), i = base + m.index, end = base + next;
      if (w === '</head>') this.head = this.head || m[0] === w;   // the package knows it in small letters alone
      else if (w === '>') { this.head = this.head || s.slice(Math.max(0, m.index - 6), m.index) === '</head'; this.found = this.best(); if (!this.found) this.next(); }
      else if (w === '<?xml') { if (xml.open < 0) xml.open = i; }
      else if (w === 'charset=') { if (meta.open >= 0) { meta.before = meta.from; meta.from = end; meta.quoted = false; } }
      else {
        this.ends(w[w.length - 1], end - 1);   // a space or a quote, alone or at the end of its word
        if (w === '<meta ' && meta.open < 0) meta.open = i;
        if (w === 'encoding="' && xml.open >= 0 && i >= xml.open + 6) xml.from = end;   // one character at least between the two
      }
    }
    this.at += text.length; this.tail = s.slice(1 - LONGEST);
    return this.best();
  }
}
/** small pieces are joined as they come, two neighbours of a size at a time: a page sent byte by byte stands here in a few, not in as many as it has bytes */
function hoard(held, piece) {
  held.push(piece);
  for (let n = held.length; n > 1 && held[n - 2].length < 4096 && held[n - 2].length <= held[n - 1].length; n--) held.push(Buffer.concat(held.splice(n - 2)));
}
/** the package's IconvHtmlStream: holds the page back until its coding is named or its head is over, then decodes it. Its two works are called by
 *  the instance's own listener for what throws (src/server/proxy-pass.js `hear`) */
class HtmlDecoder extends Transform {
  constructor(named) { super({ encoding: 'utf8' }); Object.assign(this, { named, held: [], size: 0, walk: new CharsetWalk(), conv: iconv.getEncoder('utf8') }); }
  give(res) { if (res && res.length) this.push(res, 'utf8'); }
  _transform(chunk, _enc, done) {
    if (!this.held) { this.give(this.conv.write(chunk)); return done(); }
    hoard(this.held, chunk); this.size += chunk.length;
    const hit = this.walk.feed(chunk.latin1Slice());   // a byte a character: what the walk looks for is ASCII, and no byte of any other character reads as ASCII
    const over = !hit && !this.walk.head; if (over && this.size <= HOLD_MAX) return done();
    const all = Buffer.concat(this.held, this.size); this.held = null;
    if (!over) {   // past the bound nothing is named: the bytes go on as they do in _flush
      const name = hit ? all.toString('utf8', hit.from, hit.to) : 'utf8', known = iconv.encodingExists(name);
      if (known) this.conv = iconv.getDecoder(name);
      this.named(known ? name : 'utf8');
    }
    this.give(this.conv.write(all));
    return done();
  }
  _flush(done) { if (this.held) this.give(this.conv.write(Buffer.concat(this.held, this.size))); this.give(this.conv.end()); done(); }
}
/** the package's replacer, over one piece of text: every match's value becomes «UTF-8» */
function utf8Named(s) {
  let out = '', i = 0;
  for (;;) {
    const m = new CharsetWalk().feed(i ? s.slice(i) : s); if (!m) return i ? out + s.slice(i) : s;
    const tag = s.slice(i + m.open, i + m.to + 1), at = m.from - m.open, old = tag.slice(at, m.to - m.open);
    out += s.slice(i, i + m.open) + (old.length <= NAME_MAX ? tag.replace(old, 'UTF-8') : `${tag.slice(0, at)}UTF-8${tag.slice(at + old.length)}`);
    i += m.to + 1;
  }
}
const decodeCharset = (config) => (data) => {
  if (!types.shouldProcess(config, data)) return;
  const charset = types.getCharset(data);
  if (iconv.encodingExists(charset)) { data.charset = charset; data.stream = data.stream.pipe(iconv.decodeStream(charset)); }
  else if (types.html.includes(data.contentType)) data.stream = data.stream.pipe(new HtmlDecoder((name) => { data.charset = name; }));
  else data.stream = data.stream.pipe(new PassThrough({ encoding: 'utf8' }));
  types.setHeader(data);
  data.stream = data.stream.pipe(new Transform({ encoding: 'utf8', decodeStrings: false, transform(chunk, _enc, done) { done(null, utf8Named(chunk.toString())); } }));
};

// ── THE ADDRESSES ──
const REL_PROTO = /("|'|=|url\(\s*)(\/\/\w)/gi, REL_ROOT = /((href=|src=|action=|url\(\s*)['"]?)(\/.)/gi, ABS_URL = /("|'|=|url\(\s*)(https?:)/gi;   // the package's own three: each begins at a word of its own, and none reads another's
const DOCTYPE = /<!DOCTYPE/gi;
const isSpace = (c) => (c <= 32 ? c === 32 || (c >= 9 && c <= 13) : c >= 160 && /\s/.test(String.fromCharCode(c)));
/** where the package's  ((url\(\s*)?\s[^\s]+\s*)$  begins in `s`: the last word with the space before it (and an «url(» right before that space) and the spaces after it; -1 = nowhere */
function heldFrom(s) {
  let to = s.length; while (to > 0 && isSpace(s.charCodeAt(to - 1))) to--;
  let word = to; while (word > 0 && !isSpace(s.charCodeAt(word - 1))) word--;
  if (word === to || word === 0) return -1;
  let gap = word; while (gap > 0 && isSpace(s.charCodeAt(gap - 1))) gap--;
  return gap >= 4 && s.slice(gap - 4, gap) === 'url(' ? gap - 4 : word - 1;
}
/** a word without an end is cut near its own end. Best just before a quote, a «)» or a «\»: an address ends there, and the package's step for cookies,
 *  which comes next, needs each one whole, however long it is (what waits is looked over whole; what is left after the cut has no
 *  such sign to its end's last characters, so no character is looked at more than a few times); but not where the sign belongs to what stands before it («="», «("», «/"»). Else where none begins: the
 *  first characters of each have a quote, a «=» or a «(» within eight of them */
function cutAt(s) {
  const last = s.length - 32, inPair = (c) => (s.charCodeAt(c) & 0xfc00) === 0xdc00;
  for (let c = last; c > 8; c--) if ('"\')\\'.includes(s[c]) && !'=(/'.includes(s[c - 1])) return c;
  for (let c = last; c > last - 4096 && c > 8; c--) if (!inPair(c) && !/["'=(]/.test(s.slice(c - 8, c + 8))) return c;
  return inPair(last) ? last - 1 : last;
}
/** one stretch of text with its addresses led through the hub (the package's rewriteUrls) */
function addressed(uri, prefix) {
  const xmlns = new RegExp('(xmlns(:[a-z]+)?=")' + prefix, 'gi'), quoted = new RegExp('"' + prefix, 'gi');
  /** the package's  (<!DOCTYPE[^>]+")prefix : the first doctype that has one, and the last one in it */
  const doctype = (s) => {
    for (let next = 0; ;) {
      DOCTYPE.lastIndex = next; const m = DOCTYPE.exec(s); if (!m) return s;
      const to = s.indexOf('>', m.index), end = to < 0 ? s.length : to, from = m.index + 10, tag = s.slice(from, end);   // one character at least between the word and the quote
      let at = -1; quoted.lastIndex = 0;
      for (let q = quoted.exec(tag); q; q = quoted.exec(tag)) at = from + q.index;
      if (at >= 0) return s.slice(0, at + 1) + s.slice(at + 1 + prefix.length);
      next = end;
    }
  };
  return (s) => doctype(s.replace(REL_PROTO, '$1' + uri.protocol + '$2').replace(REL_ROOT, '$1' + uri.protocol + '//' + uri.host + '$3').replace(ABS_URL, '$1' + prefix + '$2').replace(xmlns, '$1'));
}
/** the package's stream: the last word of each piece waits for the next one, which may go on with it. What waits is a list, joined once */
function addressStream(rewrite) {
  let held = [], size = 0, spaced = false;   // spaced: the word that waits is over, spaces stand after it
  const keep = (s) => { held = [s]; size = s.length; spaced = size > 0 && isSpace(s.charCodeAt(size - 1)); };
  return new Transform({
    decodeStrings: false,
    transform(chunk, _enc, next) {
      const piece = chunk.toString();
      if (size && (spaced ? /^\s*$/ : /^\S*\s*$/).test(piece)) {   // the same word goes on
        held.push(piece); size += piece.length; spaced = spaced || (piece !== '' && isSpace(piece.charCodeAt(piece.length - 1)));
        if (size <= HOLD_MAX) return next();
        const s = held.join(''), at = cutAt(s);
        this.push(rewrite(s.slice(0, at))); keep(s.slice(at));
        return next();
      }
      const s = held.join('') + piece, at = heldFrom(s);
      this.push(rewrite(at < 0 ? s : s.slice(0, at))); keep(at < 0 ? '' : s.slice(at));
      return next();
    },
    flush(done) { if (size) this.push(rewrite(held.join(''))); done(); },
  });
}
const prefixUrls = (config) => (data) => {
  if (types.shouldProcess(config, data)) data.stream = data.stream.pipe(addressStream(addressed(URLL.parse(data.url), config.prefix)));
};

// ── THE HEAD ──
/** the package's own script, after the first head tag of each piece of text that has one */
const injector = (config) => (data) => {
  if (!types.html.includes(data.contentType)) return;
  const words = `\n<script src="${config.prefix}client/unblocker-client.js"></script>\n<script>unblockerInit(${JSON.stringify({ prefix: config.prefix, url: data.url })}, window);</script>\n`;
  data.stream = data.stream.pipe(new Transform({
    decodeStrings: false,
    transform(chunk, _enc, next) {
      const s = chunk.toString(), open = s.search(/<head/i), to = open < 0 ? -1 : s.indexOf('>', open + 5) + 1;
      this.push(to > 0 ? s.slice(0, to) + words + s.slice(to) : s); next();
    },
  }));
};

const QUICK = Object.freeze({ decodeCharset, prefixUrls, injector });
/** the package's list of steps with these three in the place of its own; every other step as it stands */
const quickSteps = (steps, config) => steps.map((step) => (typeof step === 'function' && Object.prototype.hasOwnProperty.call(QUICK, step.name) ? QUICK[step.name](config) : step));

module.exports = { quickSteps, HOLD_MAX };
