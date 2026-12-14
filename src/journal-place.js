'use strict';
// THE JOURNAL'S PLACES (B-ae8c, the path half — 主开发 r11929 / r11933, lane bl-ci). PURE.
// What LEAVES the machine through the journal's two doors (src/opslog.js's copy to the operations folder, src/server/incident-wiring.js's
// console ring in an incident bundle) names no person's place. A path under one of three prefixes becomes fixed words:
//   · under HOME — «[a path under the home folder]» and NOTHING after it (a person's own folder names sit there: a working folder, a
//     mount, a client's name);
//   · under the DATA folder — «[the data store <its first segment>]» (the store's code name: channels, session-meta …) and nothing
//     below it (a file's own name can stand there: an upload, an attachment with an address in it);
//   · under the INSTALL — «[the install]/<its own relative path>» (code: src/opslog.js:12:3 keeps its line).
// Longest prefix first; each prefix may come with its real path (a symlinked install, /var/tmp under /tmp), all of them read.
// THEN THE HOME SHAPES OF ANY MACHINE (主开发 r11960): a paired machine's path (a laptop's working folder, a transfer, a listing) holds a
// person's OS name and folder names, so a path under a home BY ITS SHAPE is a place too — /home/<one segment>, /Users/<one segment>,
// /root, and Windows' <drive>:\Users\<one segment> (its separator single or doubled, as a serialised line prints it): the home words
// and nothing after. Tried AFTER the three literal places, so this machine's install and data folder keep their own words. A web
// address whose own path begins with /home is untouched (the look-behind: «example.org/home/…» has a letter before its slash).
// A path ends at a blank, a quote, a bracket or one of , ; : (a stack frame's :line:col stays after an install path). So a path
// HOLDING A BLANK («/home/x/My Files/a») ends at the blank: its tail («Files/a») is left behind the word — said, and measured by
// scripts/test-journal-doors.mjs. The journal on the machine keeps whole paths: only the copy that leaves is changed.
const HOME_WORDS = '[a path under the home folder]';
const DATA_WORDS = '[the data folder]';
const dataWords = (store) => `[the data store ${store}]`;
const INSTALL_WORDS = '[the install]';
const END = '\\s\'"`,;:()\\[\\]{}<>';   // a path's end (inside a character class)
const SHAPE_RE = new RegExp(String.raw`(?<![\w.~-])(?:/(?:home|Users)/[^/${END}]+|/root(?=$|[/${END}])|[A-Za-z]:(?:\\\\|\\)Users(?:\\\\|\\)[^\\${END}]+)(?:[/\\][^${END}]*)?`, 'g');

const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clean = (p) => { const s = String(p || '').replace(/\/+$/, ''); return s.length > 1 && s.startsWith('/') ? s : ''; };

/** The three places (and the real path of each, when the caller read one) → a frozen list, longest prefix first.
 *  `data` defaults to <install>/data. → [{ prefix, kind: 'home' | 'data' | 'install' }] */
function placesOf({ home = '', install = '', data = '', real = {} } = {}) {
  const out = [];
  const add = (p, kind) => { const c = clean(p); if (c && !out.some((x) => x.prefix === c)) out.push({ prefix: c, kind }); };
  const d = data || (clean(install) ? clean(install) + '/data' : '');
  const realData = [].concat(real.data || [], data ? [] : [].concat(real.install || []).map((r) => (clean(r) ? clean(r) + '/data' : '')));
  for (const [kind, p, reals] of [['data', d, realData], ['install', install, real.install], ['home', home, real.home]]) {
    add(p, kind);
    for (const r of [].concat(reals || [])) add(r, kind);
  }
  return Object.freeze(out.sort((a, b) => b.prefix.length - a.prefix.length).map(Object.freeze));
}

/** One text → the same text with every path under a place given as its words. Text with no such path comes back unchanged. */
function placeText(text, places) {
  let s = String(text == null ? '' : text);
  if (places && places.length && s.includes('/')) {
    const alt = places.map((p) => escRe(p.prefix)).join('|');
    const re = new RegExp(`(?<![\\w.~-])(${alt})(?=$|[/${END}])((?:/[^${END}]*)?)`, 'g');
    s = s.replace(re, (m, prefix, rest) => {
      const place = places.find((p) => p.prefix === prefix);
      if (!place) return m;
      if (place.kind === 'home') return HOME_WORDS;
      if (place.kind === 'data') { const seg = rest.split('/').filter(Boolean)[0]; return seg ? dataWords(seg) : DATA_WORDS; }
      return INSTALL_WORDS + rest;
    });
  }
  if (s.includes('/') || s.includes('\\')) s = s.replace(SHAPE_RE, HOME_WORDS);   // r11960: any machine's home, by its shape, AFTER the literal places
  return s;
}

module.exports = { placesOf, placeText, HOME_WORDS, DATA_WORDS, INSTALL_WORDS, dataWords, SHAPE_RE };
