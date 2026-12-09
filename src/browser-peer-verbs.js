'use strict';
/**
 * THE COMMANDS A LINKED VIBESPACE MAY SEND (row B-98ea unit 1, commit 1 — lane lg-vault-file, 主开发 r6912 / r6919; the memo
 * int359/board/cross-instance-profiles/memo-1.md «THE VERB TABLE»): an ALLOW-LIST of (verb, noun, flags), DEFAULT REFUSE, judged on
 * BOTH hubs — the asking side refuses locally, the profile's side judges again and never trusts the other's check.
 *
 *   · TEXT VERBS ONLY in the first unit: open and tab new (a web address, NO flag), snapshot / read / get / is (snapshot back with row B-98ea unit (3): its
 *     INTERACTIVE tree only, built from the driver's refs table, r8543 — peerReply below), click and its kin,
 *     type, fill (never `--vault`), press (a key, no modifier form — a paste chord refused BY NAME, 主开发 r7748), keyboard type, back, forward,
 *     reload, dialog accept|dismiss (the holder's own tab's JavaScript dialog), wait (a duration, a selector, --text / --url / --load).
 *   · FLAGS ANYWHERE: the driver reads its global flags wherever they stand (src/browser-verbs.js, «0.32.0 reads global flags
 *     ANYWHERE in the argv»), so EVERY word that is a flag — before the verb, between verb and noun, after the noun, an `=` form —
 *     is judged as one: only the row's own flags pass, each with its own arity; every other flag (a launch, identity, script,
 *     output or unknown one) is refused, wherever it stands.
 *   · NEVER: a script (eval, wait --fn), cookies, storage, state, network, clipboard, set, upload, download, pdf,
 *     batch, `fill --vault`, passkey, permission, answer, surfaces, site-reset, mouse, drag, console, errors, a path-shaped word.
 *
 *   · 主开发 r7818 (row B-98ea commit 3): a FORM FIELD's VALUE never crosses (`get value` left the table — a browser may have
 *     filled a saved sign-in into the field) — and the page's tree crosses only as built from the refs table (主开发 r8087 found
 *     «snapshot» carrying them, box row 2329; row B-98ea unit (3) brings back its interactive form through peerReply, r8543); an address whose host is THIS machine's own network (localhost, a loopback,
 *     link-local or private literal, in every written form) is refused BY NAME — an ACCIDENT GUARD, no wall (a name that resolves
 *     there, a redirect and a page's own request are outside a table's reach). 主开发 r8057: so is an address no public site has
 *     (the same list's documentation, benchmark, multicast and reserved ranges), and an address the table cannot parse.
 *
 * DARK in this commit: nothing calls it yet. PURE: imports only src/browser-verbs.js and src/address-verdict.js (both PURE).
 */
const BV = require('./browser-verbs.js');
const AV = require('./address-verdict.js');   // r7818 (2): THE one list of non-public ranges — the egress fence's own (it re-exports it)

/** browser-verbs' own flag predicate, word for word (scripts/test-browser-peer-verbs.mjs pins it to that file's line). */
const isFlag = (t) => typeof t === 'string' && t.length > 1 && t[0] === '-';
const ARGV_MAX = 32;
const WORD_MAX = 4000;
const WEB_URL = /^https?:\/\/[^\s/?#@]+(?:[/?#][^\s]*)?$/i;
/** A word shaped like a path or a local address: never a noun of a linked command (a selector beginning `/` — an XPath — goes with it). */
const PATHISH = /^(?:\/|~|\.\.?(?:\/|$)|file:|data:|javascript:|chrome:|about:|view-source:|blob:)/i;
const KEY = /^(?:[A-Za-z0-9]|Enter|Tab|Escape|Backspace|Delete|Space|Home|End|PageUp|PageDown|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|F[1-9]|F1[0-2])$/;
const DURATION = /^\d{1,6}$/;
const LOAD_STATES = Object.freeze(['load', 'domcontentloaded', 'networkidle']);

// a row: `args` = the kinds of its positional words in order (a trailing `?` = optional, `+` = one or more), `flags` = its own flags
// and their arity (0 = none, 1 = one value), `sub` = a verb whose first word picks the row (get, is, tab, dialog, keyboard)
const SEL = 'sel', TEXT = 'text', URL_ = 'url';
/** unit 2e (主开发 r10255 / r10432): a picture of ONE PART names it by the ref the holder's interactive snapshot gave it — the driver's
 *  at-sign form «@eN» — never a CSS selector or a path (the owning side resolves the ref by the snapshot it noted, then reads it back) */
const PART_REF = BV.PEER_PART_REF;   // r10646: one source, src/browser-verbs.js (the command reads the same)
const PART_REF_WHY = 'a picture of one part names it by its ref from the page\'s interactive snapshot («@e3» — run «snapshot -i» first), never a selector or a path';
const ROWS = Object.freeze({
  open: { args: [URL_] },
  tab: { sub: { new: { args: [URL_] }, list: { args: [] } } },
  snapshot: { args: [], flags: { '-i': 0, '--interactive': 0 }, needs: ['-i', '--interactive'] },   // row B-98ea unit (3): back, the INTERACTIVE tree only (主开发 r8543) — built from the refs table by peerReply's «tree» rule
  read: { args: [] },
  get: { sub: { text: { args: [SEL] }, attr: { args: [SEL, TEXT] }, title: { args: [] }, url: { args: [] }, count: { args: [SEL] } } },   // «get html» left (主开发 r8518 R2)
  is: { sub: { visible: { args: [SEL] }, enabled: { args: [SEL] }, checked: { args: [SEL] } } },
  click: { args: [SEL] }, dblclick: { args: [SEL] }, hover: { args: [SEL] }, focus: { args: [SEL] },
  check: { args: [SEL] }, uncheck: { args: [SEL] }, scrollintoview: { args: [SEL] },
  select: { args: [SEL, `${TEXT}+`] },
  scroll: { args: [`${TEXT}?`, `${TEXT}?`] },
  type: { args: [SEL, TEXT] }, fill: { args: [SEL, TEXT] },
  press: { args: ['key'] },
  keyboard: { sub: { type: { args: [TEXT] } } },
  back: { args: [] }, forward: { args: [] }, reload: { args: [] },
  dialog: { sub: { accept: { args: [`${TEXT}?`] }, dismiss: { args: [] } } },
  wait: { args: [`${TEXT}?`], flags: { '--text': 1, '--url': 1, '--load': 1 } },
  // row B-98ea unit 2d C4a (主开发 r9191): THE VIEWPORT PICTURE; never the driver's own screenshot — the owning door takes it on the
  // holder's scoped road, covers every field and sends its bytes by their own road. Unit 2e (主开发 r10255 / r10432): ONE optional word,
  // a part by its REF from the holder's interactive snapshot («@eN», the driver's at-sign) — never a selector, never a path
  screenshot: { args: ['ref?'] },
});
/** Verbs refused BY NAME with their reason (every other unknown verb: «not offered to a linked VibeSpace»). */
const NEVER = Object.freeze({
  eval: 'a script is never sent through a linked VibeSpace',
  cookies: 'a site\'s sign-in data never crosses to a linked VibeSpace', storage: 'a site\'s sign-in data never crosses to a linked VibeSpace',
  state: 'a site\'s sign-in data never crosses to a linked VibeSpace', network: 'the browser\'s network is not offered through a linked VibeSpace',
  clipboard: 'a machine\'s clipboard never crosses to a linked VibeSpace', set: 'the browser\'s settings are the owner\'s',
  upload: 'a file never crosses to a linked VibeSpace', download: 'a file never crosses to a linked VibeSpace', pdf: 'a file never crosses to a linked VibeSpace',
  batch: 'one command at a time through a linked VibeSpace',
  passkey: 'a passkey prompt is answered by the profile\'s owner', permission: 'a permission prompt is answered by the profile\'s owner',
  answer: 'a prompt is answered by the profile\'s owner', surfaces: 'a prompt is answered by the profile\'s owner', 'site-reset': 'a site\'s stored login is the owner\'s',
  keydown: 'a held key is not sent through a linked VibeSpace (held with another key it is a chord, and a chord can paste)', keyup: 'a held key is not sent through a linked VibeSpace (held with another key it is a chord, and a chord can paste)',   // 主开发 r7748 (a)
  mouse: 'pointer commands are not offered through a linked VibeSpace yet', drag: 'pointer commands are not offered through a linked VibeSpace yet',
  console: 'the page\'s console is not offered through a linked VibeSpace', errors: 'the page\'s console is not offered through a linked VibeSpace',
});
const NOT_OFFERED = 'not offered through a linked VibeSpace';
/** 主开发 r7818 (1) — THE LAW: A LINKED ASKER NEVER READS THE VALUE OF A FORM FIELD. On a person's profile the browser fills a saved
 *  sign-in into its fields; `get value` would hand it over, so it left the table and is refused BY NAME. (Which other reading row
 *  carries a field's LIVE value on the real driver is measured — scripts/test-browser-peer-driver.mjs ④ — and each that can is closed:
 *  box row 2329 found «snapshot», which left the table by r8087 and came back with row B-98ea unit (3): its reply crosses only
 *  through peerReply's «tree» rule, its fields' values taken out.) */
const FIELD_WHY = 'a form field\'s value is never read through a linked VibeSpace — the browser may have filled a saved sign-in into it';
/** 主开发 r8518 R2: «get html» carries what a page mirrors of its fields into their attributes (a masked box's too) and every rich
 *  editor's text (box row 2374, section six) — it LEFT the table, refused by name; no strip-by-pattern of markup is built. */
/** 主开发 r8543: ONLY THE INTERACTIVE TREE crosses — built from the driver's refs table, never from the listing's free text, where what
 *  is typed and the page's own words stand in one band. The plain, compact, scoped and depth forms are refused BY NAME, with the road. */
const TREE_FORM_WHY = 'only the interactive tree («snapshot -i») is read through a linked VibeSpace — it is built from the page\'s controls, never from the page\'s free text, where typed words and the page\'s own stand together; for the page\'s text ask «read» or «get text»';
const TREE_FORMS_REFUSED = Object.freeze(['-c', '--compact', '-d', '--depth', '-s', '--selector']);
const HTML_WHY = 'a page\'s markup is never read through a linked VibeSpace — it carries what a page copies of its form fields (a masked box\'s too) and every rich editor\'s text';
const GET_NEVER = Object.freeze({ value: FIELD_WHY, html: HTML_WHY });
/** 主开发 r7818 (2) — THE ACCIDENT GUARD (whatever the owner rules on the fence): an address whose host, AS WRITTEN, is the holder
 *  machine's own network is refused BY NAME — localhost and its forms, a loopback, link-local or private literal. The WHATWG
 *  parser (Chrome's own) writes every IPv4 form (a single number, hex, octal, short, a trailing dot) as dotted and lowercases;
 *  the literal is judged by THE one list (src/address-verdict.js, the egress fence's) — whose documentation, benchmark, multicast and
 *  reserved ranges the reason names too (r8057 (4): «or an address no public site has»). NOT a wall: a name that resolves there, a
 *  redirect and a page's own request are outside a table's reach. */
const LOCAL_WHY = 'this browser runs on another person\'s machine — an address written as that machine\'s own network, or an address no public site has, is refused here; it is a guard against an accident, not a wall (a name that leads there, a redirect or a page\'s own request is not stopped by it)';   // the owner, 2026-12-02 (主开发 r7874): say it true, refuse the plain cases
/** 主开发 r8057 (1): an address the table cannot PARSE is refused BY NAME — the table admits only what the driver takes as the table
 *  reads it, and a word that passes the web-address shape but makes the WHATWG parser throw (an unclosed bracket, a port out of
 *  range, a fourth number over 255, a zone id in a bracket, an escaped slash in the host) is no address a browser opens. */
const UNPARSED_WHY = 'not an address a browser can open — the table reads an address as a browser does, and this one does not parse';
/** The host the WHATWG parser reads from `w` (no brackets, no trailing dot, lower case) — never the raw word: a port, a
 *  percent-escape, full-width digits and the IPv4 forms are read as the browser reads them — or null when it does not parse. */
function hostOf(w) {
  let u = null; try { u = new URL(w); } catch { return null; }
  return String(u.hostname || '').replace(/^\[|\]$/g, '').replace(/\.+$/, '').toLowerCase();
}
function localHost(w) {
  const h = hostOf(w);
  if (!h) return false;
  if (h === 'localhost' || h.endsWith('.localhost')) return true;
  const literal = AV.v4n(h) != null || AV.v6groups(h) != null;
  return literal && AV.addressVerdict(h) != null;
}
/** 主开发 r7748 (a) — THE LAW: A LINKED ASKER's COMMAND NEVER READS THE HOLDER MACHINE's CLIPBOARD; the clipboard is no part of what a
 *  profile's grant gives. The measure (scripts/test-browser-peer-driver.mjs ③, box row 2236) proved the driver NOT inert: `press
 *  Control+v` on the keeper's headed launch pasted the display's clipboard into the page. So every key word that PASTES is refused BY
 *  NAME, before anything is sent, wherever a key word stands (press, key, keydown, keyup, keyboard), on every launch kind: the
 *  control or the meta chord with v, and shift with insert. (The table's own key list already takes ONE key and no modifier: this
 *  says WHY to the asker, and holds if the list ever grows.) */
const PASTE_WHY = 'a paste is never sent through a linked VibeSpace — the clipboard of the machine that holds the browser is no part of a profile\'s grant';
const KEY_VERBS = ['press', 'key', 'keydown', 'keyup', 'keyboard'];
const TEXT_SUBS = ['type'];   // r7818 (3): `keyboard type` puts WORDS in (box row 2250: an input, no keydown) — «Control+v» there is text, never a chord; r8057 (3): ONLY the table's own sub (a later row inherits no exemption nobody judged)
const PASTE_MOD = /^(?:control|ctrl|meta|cmd|command|super|os|controlormeta)$/;
/** A key word (`Control+v`, `Shift+Insert`, `Meta+KeyV`) → true when it is a paste chord. */
function pastes(word) {
  const parts = String(word).split('+').map((p) => p.trim().toLowerCase()).filter(Boolean);
  if (parts.length < 2) return false;
  const key = parts[parts.length - 1], mods = parts.slice(0, -1);
  return ((key === 'v' || key === 'keyv') && mods.some((m) => PASTE_MOD.test(m))) || (key === 'insert' && mods.includes('shift'));
}
const WAIT_SCRIPT = new RegExp('^--(?:fn|function|js|eval)(?:=|$)');   // `wait --fn …`: a script — a named red case
const no = (why) => ({ ok: false, code: 'peer_verb_refused', why });

/** ONE positional word against its kind → null (it fits) | why not. */
function argWhy(kind, w) {
  if (PATHISH.test(w) && kind !== URL_) return `«${w.slice(0, 40)}» is shaped like a path or a local address`;
  if (kind === URL_) return !WEB_URL.test(w) ? 'only a web address (http or https) is opened through a linked VibeSpace' : hostOf(w) === null ? UNPARSED_WHY : localHost(w) ? LOCAL_WHY : null;
  if (kind === 'key') return KEY.test(w) ? null : `«${w.slice(0, 20)}» is not a key offered through a linked VibeSpace (one key, no modifier)`;
  if (kind === 'ref') return PART_REF.test(w) ? null : PART_REF_WHY;   // unit 2e (r10255): one part of the picture, by its ref only
  return null;   // a selector, an @ref or a text: any word that is not a flag and not a path
}

/**
 * THE VERDICT over the words of one command (the verb first; no `--profile` handle — the asking side strips its own pointer).
 * → `{ok:true, verb, sub?}` | `{ok:false, code:'peer_verb_refused', why}`.
 */
function peerVerdict(argv) {
  if (!Array.isArray(argv) || !argv.length || argv.length > ARGV_MAX) return no(`a command is 1 to ${ARGV_MAX} words`);
  if (!argv.every((w) => typeof w === 'string' && w.length > 0 && w.length <= WORD_MAX && !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(w))) return no('a word is empty, too long or carries a control character');
  const verb = argv[0];
  if (isFlag(verb)) return no('no flag stands before the verb of a linked command');
  if (KEY_VERBS.includes(verb) && !(verb === 'keyboard' && TEXT_SUBS.includes(argv[1])) && argv.slice(1).some(pastes)) return no(PASTE_WHY);   // r7748 (a): BY NAME, before the verb's own row (a held key's too)
  if (Object.prototype.hasOwnProperty.call(NEVER, verb)) return no(`\`${verb}\` — ${NEVER[verb]}`);
  let row = Object.prototype.hasOwnProperty.call(ROWS, verb) ? ROWS[verb] : null;
  if (!row) return no(`\`${verb.slice(0, 40)}\` is ${NOT_OFFERED}`);
  // the words after the verb: the row's own flags by their arity; every other flag refused WHEREVER it stands
  const pos = [];
  let flags = row.flags || {}, sub = null;
  for (let i = 1; i < argv.length; i++) {
    const w = argv[i];
    if (isFlag(w)) {
      if (w === '--') return no('`--` (the driver\'s escape) is not sent through a linked VibeSpace');
      if (verb === 'wait' && WAIT_SCRIPT.test(w)) return no('`wait` with a script is never sent through a linked VibeSpace');
      if (verb === 'fill' && /^--vault(?:=|$)/.test(w)) return no('a vault fill is never asked through a linked VibeSpace');
      const name = w.includes('=') ? w.slice(0, w.indexOf('=')) : w;
      if (verb === 'snapshot' && TREE_FORMS_REFUSED.includes(name)) return no(TREE_FORM_WHY);   // r8543: BY NAME, with the road
      if (!Object.prototype.hasOwnProperty.call(flags, name)) {
        const launch = BV.LAUNCH_FLAGS.includes(name) || BV.IDENTITY_FLAGS.includes(name) || BV.RAW_CDP_FLAGS.includes(name);   // the driver's own lists (one table)
        return no(launch ? `the flag ${name} decides which browser runs or how it starts — the profile's owner decides that, never a linked VibeSpace` : `the flag ${name.slice(0, 40)} is ${NOT_OFFERED}`);
      }
      if (flags[name] === 1) {
        // 主开发 r7748 (b): the table admits ONLY forms the real driver takes as the table reads them — the measure (box row 2236)
        // showed `snapshot --selector=#a` answered with the WHOLE page and `wait --text=Ready` waiting out its 25 s: the driver reads
        // an equals form otherwise, so a value flag is written as two words, never «--flag=value»
        if (w.includes('=')) return no(`write ${name} and its value as two words («${name} <value>») — the browser's driver reads «${name}=…» otherwise`);
        const val = argv[++i];
        if (val === undefined || val === '' || isFlag(val)) return no(`the flag ${name} takes one value`);
        if (PATHISH.test(val)) return no(`«${val.slice(0, 40)}» is shaped like a path or a local address`);
        if (name === '--load' && !LOAD_STATES.includes(val)) return no(`--load takes ${LOAD_STATES.join(', ')}`);
        if ((name === '-d' || name === '--depth') && !/^\d{1,2}$/.test(val)) return no('the depth is a number');
      } else if (w.includes('=')) return no(`the flag ${name} takes no value`);
      continue;
    }
    if (row.sub && sub === null) {
      if (verb === 'get' && Object.prototype.hasOwnProperty.call(GET_NEVER, w)) return no(GET_NEVER[w]);   // r7818 (1): BY NAME
      if (!Object.prototype.hasOwnProperty.call(row.sub, w)) return no(`\`${verb} ${w.slice(0, 30)}\` is ${NOT_OFFERED}`);
      sub = w; flags = row.sub[w].flags || {};
      continue;
    }
    pos.push(w);
  }
  if (row.sub && sub === null) return no(`\`${verb}\` needs one of: ${Object.keys(row.sub).join(', ')}`);
  const spec = row.sub ? row.sub[sub] : row;
  // the positional words against the row's kinds
  let k = 0;
  for (const kind0 of spec.args) {
    const many = kind0.endsWith('+'), opt = kind0.endsWith('?'), kind = kind0.replace(/[+?]$/, '');
    if (k >= pos.length) { if (opt) continue; return no(`\`${verb}${sub ? ' ' + sub : ''}\` needs ${spec.args.length} word(s)`); }
    const take = many ? pos.length - k : 1;
    for (let j = 0; j < take; j++) { const why = argWhy(kind, pos[k + j]); if (why) return no(why); }
    k += take;
  }
  if (k < pos.length) return no(`\`${verb}${sub ? ' ' + sub : ''}\` takes ${spec.args.length} word(s), not ${pos.length}`);
  if (verb === 'wait' && pos.length && !DURATION.test(pos[0]) && PATHISH.test(pos[0])) return no('a wait names a duration or a selector');
  // 主开发 r8474 / r8518 R1: «get attr … value» carries a field's typed value wherever the page mirrors it (a masked box's too, box row
  // 2374) — refused BY NAME, as «get value» is; «get attr» of every other name stays
  if (verb === 'get' && sub === 'attr' && /^value$/i.test(String(pos[1] || '').trim())) return no(FIELD_WHY);
  if (spec.needs && !argv.slice(1).some((w) => spec.needs.includes(w))) return no(TREE_FORM_WHY);   // r8543: a plain «snapshot» too
  return { ok: true, verb, ...(sub ? { sub } : {}) };
}

/** Every verb the table offers — the owning side STATES it on its pair line and its status line (src/peer-link.js pairLine / statusLine,
 *  主开发 r9071); a verb refused by name (NEVER) is never among them, whatever a row says */
const offeredVerbs = () => Object.keys(ROWS).filter((v) => !Object.prototype.hasOwnProperty.call(NEVER, v));

// ── ROW B-98ea UNIT (3) (主开发 r8087 (3) / r8192 / r8474 / r8518 / r8543; lane lg-vault-file): THE REPLY THAT MAY CROSS ─────────────
// The owning side runs a linked asker's command and hands its driver's reply HERE before it leaves (src/server/browser-peer-door.js,
// one call after the output scrub and the last read of the lease and the link, before the cut): EVERY row of the table names the
// rule its reply crosses by; a row with no rule crosses nothing. A reply the rule cannot read does NOT cross: refused by name, never
// passed on as it came. PURE and synchronous, and bounded: a tree past the scrub's own on-loop figure (64 KiB) is refused by name.
// THE PROMISE (r8518 R3): what stands typed in a FORM FIELD (a text box, a masked box, a text area, a list's choice) never crosses by
// any row; the text in a rich editor is page text to «read» and «get text», and the tree leaves it out; whether a box or a radio is
// ticked crosses (r8464); a page that repeats typed text as its own text (a live preview, a label it writes) shows it.
// THE TREE's LAW (主开发 r8543, after three finds of ONE family — where a typed value ends, judged by the shape of a line of text):
// NOTHING OF THE LISTING's FREE TEXT CROSSES. The driver's listing mixes typed text and structure in one band; its refs table does
// not. What crosses is BUILT from the refs table (each ref, its role, its name) in the listing's order and depth: a listing line gives
// only CLOSED words, and only when it names a ref the table holds with the same role — its indent, the state words of TREE_STATES and
// the word «editable». A line that names no such ref contributes nothing, whatever it looks like. Only the interactive tree crosses
// (snapshot -i); the plain, compact, scoped and depth forms are refused by name with the road (TREE_FORM_WHY).
/** r8192 (d): the ONE closed word a linked asker reads in place of a name that may hold typed words — the same in every language of
 *  the hub, never a length, a hash or a first letter. */
const VALUE_MARK = '‹typed value hidden›';
/** The FIELDS (box rows 2367 / 2381): the roles whose node holds what is typed or chosen in it — a text box (a masked box and a text
 *  area too), a search box, a combo box (an input with a list, and a select), a spin button, a slider, a date and a colour field. A
 *  field keeps its label (its name in the refs table); every ref UNDER a field — or under a node the driver marks «editable», and
 *  that node's own name — takes VALUE_MARK as its name (a select's options too: «get text» reads them as page text, r8518 R3). */
const FIELD_ROLES = Object.freeze(['textbox', 'searchbox', 'combobox', 'spinbutton', 'slider', 'Date', 'DateTime', 'InputTime', 'ColorWell']);
/** The STATE WORDS a line's bracket may give, a CLOSED list (measured: «checked=true», «expanded=false»; the measure's section seven
 *  prints every word the driver prints): any other word is dropped; «selected» (a list's choice) is never taken. */
const TREE_STATES = Object.freeze(['checked=true', 'checked=false', 'checked=mixed', 'expanded=true', 'expanded=false', 'pressed=true', 'pressed=false',
  'pressed=mixed', 'disabled', 'required', 'level=1', 'level=2', 'level=3', 'level=4', 'level=5', 'level=6']);
/** EVERY ROW's RULE: «read» — measured (box row 2374, section six): it carries no FORM FIELD's value, mirrored or not (a rich editor's
 *  text is page text to it, r8518 R3); «act» — the act's own answer (section one prints each); «tree» — the page's tree, through
 *  treeOf. The fast suite is red on a row of ROWS with no rule, and on a rule no row has. */
/** row B-98ea unit 2d C4a: why a picture's reply never crosses as text (the owning door sends its bytes by their own road) */
const PICTURE_TEXT_WHY = 'a picture crosses as its bytes by the owning side\'s own road, never as text';
const REPLY_RULES = Object.freeze({
  open: 'act', 'tab new': 'act', 'tab list': 'read', snapshot: 'tree', read: 'read',
  'get text': 'read', 'get attr': 'read', 'get title': 'read', 'get url': 'read', 'get count': 'read',
  'is visible': 'read', 'is enabled': 'read', 'is checked': 'read',
  click: 'act', dblclick: 'act', hover: 'act', focus: 'act', check: 'act', uncheck: 'act', scrollintoview: 'act', select: 'act', scroll: 'act',
  type: 'act', fill: 'act', press: 'act', 'keyboard type': 'act', back: 'act', forward: 'act', reload: 'act',
  'dialog accept': 'act', 'dialog dismiss': 'act', wait: 'act',
  screenshot: 'picture',   // row B-98ea 2d C4a: its bytes cross by the owning door's own road — never as text (peerReply refuses it)
});
/** The tree reply's closed shape, as measured (box rows 2367 / 2374): its top-level keys, its `data` keys, a refs entry's keys. */
const TREE_TOP_KEYS = Object.freeze(['success', 'data', 'error']);
const TREE_DATA_KEYS = Object.freeze(['lifecycle', 'origin', 'refs', 'removedRefs', 'snapshot']);
const TREE_REF_KEYS = Object.freeze(['name', 'role']);
/** r8474 (b): the scrub's own on-loop figure (src/server/browser-dialogs.js SCRUB_FIG.onLoopMax) — a tree reply past it is refused by
 *  name (`tree_too_large`), never parsed on the hub's loop. */
const TREE_ON_LOOP_MAX = 64 * 1024;
/** The driver's bracket, its closed grammar: state words, then the ref last («[checked=true, ref=e41]», «[ref=e9]»). */
const BRACKET = /\[((?:[a-z][a-z-]*(?:=[A-Za-z0-9_.-]+)?, )*)ref=(e\d{1,7})\]/g;
/** One listing line → { indent, role, named: [{ ref, states }], editable } when it names a ref the TABLE holds with the line's own
 *  role word — else null. Taken: the indent, the role word, each bracket of the closed grammar whose ref the table holds with that role
 *  (its state words of TREE_STATES), and «editable» right after the first such bracket. Nothing else of the line is read. */
function refLine(line, refs) {
  const m = /^( *)- ([A-Za-z][\w-]*)(?= |$)/.exec(line);
  if (!m) return null;
  const role = m[2], named = [];
  let editable = false;
  for (const b of line.slice(m[0].length).matchAll(BRACKET)) {
    const ref = b[2];
    if (!Object.prototype.hasOwnProperty.call(refs, ref) || refs[ref].role !== role) continue;
    if (!named.length) editable = line.startsWith(' editable', m[0].length + b.index + b[0].length);
    named.push({ ref, states: b[1] ? b[1].slice(0, -2).split(', ').filter((w) => TREE_STATES.includes(w)) : [] });
  }
  return named.length ? { indent: m[1].length, role, named, editable } : null;
}
/**
 * THE TREE THAT CROSSES (r8543) → { listing, refs }: one line per ref the listing names, in the listing's order and at its indent,
 * written from the TABLE — `- <role> "<name>" [<state words>, ref=eN]` (+ « editable») — and a refs table of exactly those refs. A
 * field keeps its label; a ref under a field or an «editable» node, and an «editable» node's own name, read VALUE_MARK. A ref named by
 * MORE THAN ONE line (a typed copy of a real line names it too) and every ref of a line naming two are DOUBTFUL: each stands at its
 * first line with VALUE_MARK as its name and no state word, and everything under that line reads VALUE_MARK too — so a typed copy
 * never lifts a real node out from under a field. Linear: one pass to count the namings, one to build.
 */
function treeOf(listing, refs) {
  const lines = String(listing).split('\n').map((l) => refLine(l, refs)).filter(Boolean);
  const count = new Map();
  for (const l of lines) for (const { ref } of l.named) count.set(ref, (count.get(ref) || 0) + 1);
  const out = [], kept = {}, stack = [];
  for (const l of lines) {
    while (stack.length && stack[stack.length - 1].indent >= l.indent) stack.pop();
    const under = stack.length > 0 && stack[stack.length - 1].covers;
    const sure = l.named.length === 1 && count.get(l.named[0].ref) === 1;
    stack.push({ indent: l.indent, covers: !sure || under || l.editable || FIELD_ROLES.includes(l.role) });
    for (const { ref, states } of l.named) {
      if (Object.prototype.hasOwnProperty.call(kept, ref)) continue;   // a ref named twice counts at its first line
      const name = !sure || under || l.editable ? VALUE_MARK : refs[ref].name;
      kept[ref] = { name, role: refs[ref].role };
      out.push(`${' '.repeat(l.indent)}- ${refs[ref].role}${name ? ` ${JSON.stringify(name)}` : ''} [${[...(sure ? states : []), `ref=${ref}`].join(', ')}]${sure && l.editable ? ' editable' : ''}`);
    }
  }
  return { listing: out.join('\n'), refs: kept };
}
const unreadable = (why) => ({ ok: false, code: 'tree_unreadable', why });
const plainLeaf = (v) => v === null || typeof v === 'boolean' || typeof v === 'number' || (typeof v === 'string' && v.length <= 64);
/** The driver's own state about its launch (measured: booleans, a hash, an engine's name, short states) — never page text. */
const lifecycleReads = (x) => x === undefined || (!!x && typeof x === 'object' && !Array.isArray(x) && Object.values(x).every((v) => plainLeaf(v) || (!!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(plainLeaf))));
const interactive = (argv) => argv.some((w) => w === '-i' || w === '--interactive');
/**
 * THE ONE FUNCTION a linked asker's reply crosses by: the command's words (as judged by peerVerdict) and the driver's reply (its
 * stdout, after the owning side's output scrub) → `{ ok: true, out }` | `{ ok: false, code, why }` (`peer_verb_refused` for a command
 * the table refuses or a row with no rule; `tree_too_large` past the on-loop figure; `tree_unreadable` for a reply of another shape).
 */
function peerReply(argv, out) {
  const v = peerVerdict(argv);
  if (!v.ok) return { ok: false, code: 'peer_verb_refused', why: v.why };
  const name = v.sub ? `${v.verb} ${v.sub}` : v.verb;
  const rule = Object.prototype.hasOwnProperty.call(REPLY_RULES, name) ? REPLY_RULES[name] : null;
  if (!rule) return { ok: false, code: 'peer_verb_refused', why: `\`${name}\` has no reply rule — nothing of its reply crosses` };
  if (rule === 'picture') return { ok: false, code: 'peer_verb_refused', why: PICTURE_TEXT_WHY };   // row B-98ea 2d C4a: a picture is its bytes, never text
  if (rule !== 'tree') return { ok: true, out: String(out == null ? '' : out) };
  if (!interactive(argv)) return { ok: false, code: 'peer_verb_refused', why: TREE_FORM_WHY };   // the table refuses it first; held here too
  const text = String(out == null ? '' : out).trim();
  if (Buffer.byteLength(text, 'utf8') > TREE_ON_LOOP_MAX) return { ok: false, code: 'tree_too_large', why: `the tree is larger than ${TREE_ON_LOOP_MAX / 1024} KiB — ask «read» or «get text» for the page's text` };
  let j = null;
  try { j = JSON.parse(text); } catch { return unreadable('the reply is not the driver\'s JSON'); }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return unreadable('the reply is not one JSON object');
  const top = Object.keys(j).filter((k) => !TREE_TOP_KEYS.includes(k));
  if (top.length) return unreadable(`a top-level field this reader does not know (${top.join(', ').slice(0, 80)})`);
  if (j.success !== true) return j.data == null ? { ok: true, out: text } : unreadable('a failed reply that carries data');   // a failure's own words: no tree
  if (j.error != null) return unreadable('a successful reply that carries an error');
  const d = j.data;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return unreadable('a reply with no data');
  const extra = Object.keys(d).filter((k) => !TREE_DATA_KEYS.includes(k));
  if (extra.length) return unreadable(`a field this reader does not know (${extra.join(', ').slice(0, 80)})`);
  if (typeof d.snapshot !== 'string') return unreadable('a reply with no listing');
  if (d.refs != null && (typeof d.refs !== 'object' || Array.isArray(d.refs) || Object.keys(d.refs).some((k) => !/^e\d{1,7}$/.test(k)) || Object.values(d.refs).some((r) => !r || typeof r !== 'object' || Array.isArray(r) || Object.keys(r).some((k) => !TREE_REF_KEYS.includes(k)) || Object.values(r).some((x) => typeof x !== 'string')))) return unreadable('a refs entry of a shape this reader does not know');
  if (d.removedRefs !== undefined && !(Array.isArray(d.removedRefs) && d.removedRefs.every((x) => typeof x === 'string' && /^e\d{1,7}$/.test(x)))) return unreadable('a removed-refs field of a shape this reader does not know');
  if (d.origin !== undefined && typeof d.origin !== 'string') return unreadable('an origin that is not an address');
  if (!lifecycleReads(d.lifecycle)) return unreadable('a lifecycle field of a shape this reader does not know');
  const t = treeOf(d.snapshot, d.refs == null ? {} : d.refs);
  return { ok: true, out: JSON.stringify({ ...j, data: { ...d, snapshot: t.listing, ...(d.refs == null ? {} : { refs: t.refs }) } }) };
}

module.exports = { PICTURE_TEXT_WHY, PART_REF, PART_REF_WHY, ROWS, NEVER, ARGV_MAX, WORD_MAX, LOAD_STATES, PASTE_WHY, pastes, FIELD_WHY, LOCAL_WHY, UNPARSED_WHY, hostOf, localHost, peerVerdict, peerReply, treeOf, refLine, VALUE_MARK, FIELD_ROLES, TREE_STATES, TREE_FORM_WHY, REPLY_RULES, TREE_ON_LOOP_MAX, HTML_WHY, offeredVerbs, isFlag };
