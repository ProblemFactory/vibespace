'use strict';
// THE FIRST OPENING IN A BROWSER ASKS FOR A CODE (row B-bc56, the person's choice of 2027-01-01). While nobody has set a password, and no single sign-on is there, a browser that opens this VibeSpace for the first time enters a code that stands
// where only the person who runs it can read: in the terminal that started it, and behind `vibespace code` on that computer. A right code gives the browser a login as a password does (src/signin-table.js: the same cookie, the same life), so it is
// asked once. NOBODY IS TAKEN FOR «THIS COMPUTER»: an address, a name or a header says nothing of who sits there. The address that is printed carries the code, so there one press is enough.
//   WHO ASKS: a VibeSpace whose data folder was never used before a version that knows this (`look`, before the start writes into it; the folder's own id keeps it from then on: data/instance.json `first`), and one where the person said «from now
//   on». An older one that has no password goes on as it was, and is told of it once. A password or single sign-on takes the code's place; taken away again, the code is asked.
//   NOT ASKED by a throwaway copy (src/server/throwaway-root.js: a git worktree, a test's folder), nor where VIBESPACE_SIGNIN=open says that a gate of the person's own stands in front; VIBESPACE_SIGNIN=code asks in a throwaway copy too.
//   THE FILE: data/first-open.json, 0600: { v, asks, code, at, told? }. One that cannot be read asks, with a code of its own: what is not known opens nothing.
// SHARED: both holders of the sign-in table ask by it (src/auth.js, src/interface/signin.js). The judgements are pure; the one reader and the one writer are handed in.
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { FIRST_CODE_FILE: FILE, codeShown, codeLinkOf, HOME_BIN } = require('./local-index.js');   // how a code and its address are written: one rule, for the person's command too

const V = 1, LEN = 8, WRONG_MAX = 50;
/** no sign that is taken for another one: neither 0 nor O, neither 1 nor I nor L */
const SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const ENV = 'VIBESPACE_SIGNIN', MODES = Object.freeze(['open', 'code']);
/** the two files that a person or a script may lay in a data folder before its first start; and the folders that install.sh makes there, empty until a conversation runs */
const BEFORE = Object.freeze([FILE, 'signin-start-new']), EMPTY = Object.freeze(['sockets', 'session-meta', 'session-buffers']);

/** a new code: every sign as likely as any other */
function mint(bytes = crypto.randomBytes) { const n = SIGNS.length, top = 256 - (256 % n); let out = ''; while (out.length < LEN) for (const b of bytes(16)) if (b < top && out.length < LEN) out += SIGNS[b % n]; return out; }
const codeOk = (c) => typeof c === 'string' && c.length === LEN && [...c].every((x) => SIGNS.includes(x));
/** as a person types it: small letters, blanks and dashes make no difference */
const typed = (s) => String(s == null ? '' : s).slice(0, 200).toUpperCase().replace(/[^0-9A-Z]/g, '');
const digest = (s) => crypto.createHash('sha256').update(String(s)).digest();
const same = (code, s) => codeOk(code) && crypto.timingSafeEqual(digest(code), digest(typed(s)));

/** what the environment says → 'open' | 'code' | null (also «required», which is the sign-in's own word: src/signin-witness.js) */
const modeOf = (env) => { const w = String((env && env[ENV]) || '').trim().toLowerCase(); return MODES.includes(w) ? w : null; };
/** WAS THIS DATA FOLDER EVER USED? Asked before this start writes into it: every start leaves files at its top (its number, its layouts, its id), and a conversation leaves its own. A folder alone says nothing: a fresh disk has one, and an
 *  installer makes some → 'new' | 'used' | 'unread' (it cannot be listed) */
function look(dir, fsx = fs) {
  let all; try { all = fsx.readdirSync(dir, { withFileTypes: true }); } catch (e) { return e && e.code === 'ENOENT' ? 'new' : 'unread'; }
  if (all.some((x) => !x.isDirectory() && x.name !== 'bin' && !BEFORE.includes(x.name) && !x.name.startsWith('.'))) return 'used';
  return EMPTY.every((d) => { try { return !fsx.readdirSync(path.join(dir, d)).some((n) => !n.startsWith('.')); } catch { return true; } }) ? 'new' : 'used';
}
/** the file's words → { doc } | { missing } | { unread: why } */
function read(dir, fsx = fs) {
  let text; try { text = fsx.readFileSync(path.join(dir, FILE), 'utf8'); } catch (e) { return e && e.code === 'ENOENT' ? { missing: true } : { unread: (e && e.code) || 'an error' }; }
  let o = null; try { o = JSON.parse(text); } catch { return { unread: 'torn bytes' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { unread: 'not a record' };
  return { doc: { v: V, asks: o.asks !== false, code: codeOk(o.code) ? o.code : null, at: Number(o.at) || 0, ...(Number(o.told) > 0 ? { told: Number(o.told) } : {}) } };
}

/**
 * ONE INSTANCE'S CODE.
 * @param {string} o.dir                       its data folder · `write(file, text)`: the one writer (0600, whole or not at all), now or later
 * @param {() => void} o.onMove                it is another code now, or none is asked any more (whoever shows it: the terminal)
 */
function create({ dir, write, now = () => Date.now(), bytes = crypto.randomBytes, onMove = () => { }, log = () => { }, fsx = fs }) {
  let doc = null, off = null, wrong = 0, kept = Promise.resolve(true);
  const moved = () => { try { onMove(); } catch { } };
  function save() {
    let p; try { p = write(path.join(dir, FILE), JSON.stringify(doc)); } catch (e) { p = Promise.reject(e); }
    kept = Promise.resolve(p).then(() => true, (e) => { if (e && e.landed) return true; log(`the record of the access code could not be written to disk (${(e && e.code) || 'an error'}), so \`vibespace code\` cannot show the code that is asked for now. Free up space in ${dir} or make it writable, then restart VibeSpace`); return false; });
  }
  return {
    /** AT THE START, before the folder gets its id. `seen`: look()'s word, taken before this start wrote anything · `id`: the folder's own id, as it was read ({ first } | null) · `mode`: modeOf · `throwaway`: a copy that is thrown away */
    begin({ seen = 'used', id = null, mode = null, throwaway = false } = {}) {
      off = mode === 'open' ? 'open' : throwaway && mode !== 'code' ? 'throwaway' : null;
      const r = read(dir, fsx), fresh = () => ({ v: V, asks: true, code: null, at: now() }); doc = r.doc || null;
      if (off === 'throwaway') return false;   // such a copy keeps no record either
      if (r.unread) { doc = fresh(); log(`the record of the first opening cannot be read (${r.unread}): a code is asked, a new one`); }
      else if (!(doc && doc.asks) && (mode === 'code' || (id && id.first) || (!doc && seen === 'new'))) { doc = { ...fresh(), ...(doc && doc.told ? { told: doc.told } : {}) }; save(); }   // (also over a record that says «not asked»: one from before that was told of it has such a one, and the person's own word, or the folder's id, stands above it)
      else if (!doc && seen === 'unread' && !id) doc = fresh();   // nothing of the folder can be read: nothing is open, and nothing is written for good
      if (off === 'open' && doc && doc.code) { doc = { ...doc, code: null, at: now() }; save(); }   // none is asked now: `vibespace code` shows none
      return this.asks;
    },
    /** is a code asked here, where no password and no single sign-on stands? */
    get asks() { return !!doc && doc.asks && !off; },
    /** …and why it is not: 'open' | 'throwaway' | null */
    get off() { return off; },
    /** was this VibeSpace new with a version that asks? Its id says so from then on */
    get first() { return !!doc && doc.asks; },
    /** the code that holds now; made here where there is none */
    code() { if (!this.asks) return null; if (!doc.code) { doc = { ...doc, code: mint(bytes), at: now() }; wrong = 0; save(); moved(); } return doc.code; },
    /** another one from now on */
    renew() { if (!this.asks) return null; doc = { ...doc, code: null }; return this.code(); },
    /** a password or single sign-on took its place: this code opens nothing any more, and another one is made where one is asked again */
    drop() { if (doc && doc.code) { doc = { ...doc, code: null, at: now() }; wrong = 0; save(); } moved(); },
    /** the person's word on a VibeSpace that was there before: asked from now on → is it? */
    begins() { doc = { ...(doc || {}), v: V, asks: true, code: null, at: now() }; save(); this.code(); return this.asks; },
    /** is it the code? Fifty wrong ones, from wherever they came, and this code is over: another one is made */
    takes(s) { const c = this.code(); if (c && same(c, s)) { wrong = 0; return true; } if (c && ++wrong >= WRONG_MAX) { log(`${WRONG_MAX} wrong codes: a new one was made`); this.renew(); } return false; },
    /** was the person told once that this VibeSpace has neither? */
    get told() { return !!(doc && doc.told); },
    tells() { doc = { ...(doc || { v: V, asks: false, code: null, at: now() }), told: now() }; save(); },
    /** the last write → did it land? One that did not is in the log too, and whoever pressed is told: behind the next start the code before it holds again */
    kept: () => kept,
  };
}

/** the command that shows the code, where the person's own copy of it stands (src/server/local-index.js) → { how, cmd } for the page and the start: `bin` its folder as a person writes it, or null (no place on this computer's own disk, a throwaway copy): then from VibeSpace's folder */
const FOLDER_CMD = 'node data/bin/vibespace code';
function wayOf({ bin = HOME_BIN, container = false, tty = false } = {}) {
  const cmd = bin ? `${bin}/vibespace code` : FOLDER_CMD;
  return container ? { how: 'container', cmd: bin ? `docker exec NAME sh -c "${cmd}"` : `docker exec NAME ${cmd}` } : { how: tty ? 'terminal' : bin ? 'service' : 'folder', cmd };
}
/** WHAT THE START SAYS. The code stands on a person's own screen alone: where no terminal is attached (a service, a container: their output is a log that others read) the line names the command that shows it. → the text */
function startWords({ code, port, host = null, tty = false, cmd }) {
  if (!tty) return `  A browser that opens this VibeSpace for the first time needs an access code. To show it, run this on this computer: ${cmd}\n`;
  return `\n  Open this address (it includes the access code):\n    ${codeLinkOf(code, { port, host })}\n  Access code for other browsers, required the first time: ${codeShown(code)}\n  To show it again: ${cmd}\n`;
}

/** BEFORE THE FIRST START (scripts/install-service.sh prints it last: a service has no screen of its own): the address to open — with its code where this folder asks for one, made and kept here so the start finds it → the address */
function beforeStart(dir, { port = null, write = require('./secret-file.js').replaceShredding, fsx = fs } = {}) {
  const r = read(dir, fsx), one = create({ dir, write, fsx });   // a record with no code in it: a password or single sign-on is on there
  if (r.unread || !(r.doc ? r.doc.asks && r.doc.code : look(dir, fsx) === 'new')) return `http://localhost:${Number(port) || 3456}`;
  one.begin({ seen: 'new' }); return codeLinkOf(one.code(), { port });
}
/** …said when it is another thing than it was: at the start, at a new code, when a password goes */
function teller({ words, out }) { let last = null; return () => { let t = null; try { t = words(); } catch { } const was = last; last = t; if (t && t !== was) { try { out(t); } catch { } } }; }

module.exports = { teller, beforeStart, FILE, SIGNS, LEN, WRONG_MAX, ENV, MODES, BEFORE, EMPTY, mint, codeOk, typed, same, modeOf, look, read, create, startWords, wayOf, FOLDER_CMD, HOME_BIN, codeShown, codeLinkOf };
