'use strict';
/**
 * THE COMMANDS A LINKED VIBESPACE MAY SEND (row B-98ea unit 1, commit 1 — lane lg-vault-file, 主开发 r6912 / r6919; the memo
 * int359/board/cross-instance-profiles/memo-1.md «THE VERB TABLE»): an ALLOW-LIST of (verb, noun, flags), DEFAULT REFUSE, judged on
 * BOTH hubs — the asking side refuses locally, the profile's side judges again and never trusts the other's check.
 *
 *   · TEXT VERBS ONLY in the first unit: open and tab new (a web address, NO flag), snapshot / read / get / is, click and its kin,
 *     type, fill (never `--vault`), press (a key, no modifier form — a paste chord refused BY NAME, 主开发 r7748), keyboard type, back, forward,
 *     reload, dialog accept|dismiss (the holder's own tab's JavaScript dialog), wait (a duration, a selector, --text / --url / --load).
 *   · FLAGS ANYWHERE: the driver reads its global flags wherever they stand (src/browser-verbs.js, «0.32.0 reads global flags
 *     ANYWHERE in the argv»), so EVERY word that is a flag — before the verb, between verb and noun, after the noun, an `=` form —
 *     is judged as one: only the row's own flags pass, each with its own arity; every other flag (a launch, identity, script,
 *     output or unknown one) is refused, wherever it stands.
 *   · NEVER: a script (eval, wait --fn), cookies, storage, state, network, clipboard, set, upload, download, pdf, screenshot (unit 2),
 *     batch, `fill --vault`, passkey, permission, answer, surfaces, site-reset, mouse, drag, console, errors, a path-shaped word.
 *
 * DARK in this commit: nothing calls it yet. PURE: imports only src/browser-verbs.js (PURE).
 */
const BV = require('./browser-verbs.js');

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
const ROWS = Object.freeze({
  open: { args: [URL_] },
  tab: { sub: { new: { args: [URL_] }, list: { args: [] } } },
  snapshot: { args: [], flags: { '-i': 0, '--interactive': 0, '-c': 0, '--compact': 0, '-d': 1, '--depth': 1, '-s': 1, '--selector': 1 } },
  read: { args: [] },
  get: { sub: { text: { args: [SEL] }, html: { args: [SEL] }, value: { args: [SEL] }, attr: { args: [SEL, TEXT] }, title: { args: [] }, url: { args: [] }, count: { args: [SEL] } } },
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
});
/** Verbs refused BY NAME with their reason (every other unknown verb: «not offered to a linked VibeSpace»). */
const NEVER = Object.freeze({
  eval: 'a script is never sent through a linked VibeSpace',
  cookies: 'a site\'s sign-in data never crosses to a linked VibeSpace', storage: 'a site\'s sign-in data never crosses to a linked VibeSpace',
  state: 'a site\'s sign-in data never crosses to a linked VibeSpace', network: 'the browser\'s network is not offered through a linked VibeSpace',
  clipboard: 'a machine\'s clipboard never crosses to a linked VibeSpace', set: 'the browser\'s settings are the owner\'s',
  upload: 'a file never crosses to a linked VibeSpace', download: 'a file never crosses to a linked VibeSpace', pdf: 'a file never crosses to a linked VibeSpace',
  screenshot: 'a picture is not sent through a linked VibeSpace yet', batch: 'one command at a time through a linked VibeSpace',
  passkey: 'a passkey prompt is answered by the profile\'s owner', permission: 'a permission prompt is answered by the profile\'s owner',
  answer: 'a prompt is answered by the profile\'s owner', surfaces: 'a prompt is answered by the profile\'s owner', 'site-reset': 'a site\'s stored login is the owner\'s',
  keydown: 'a held key is not sent through a linked VibeSpace (held with another key it is a chord, and a chord can paste)', keyup: 'a held key is not sent through a linked VibeSpace (held with another key it is a chord, and a chord can paste)',   // 主开发 r7748 (a)
  mouse: 'pointer commands are not offered through a linked VibeSpace yet', drag: 'pointer commands are not offered through a linked VibeSpace yet',
  console: 'the page\'s console is not offered through a linked VibeSpace', errors: 'the page\'s console is not offered through a linked VibeSpace',
});
const NOT_OFFERED = 'not offered through a linked VibeSpace';
/** 主开发 r7748 (a) — THE LAW: A LINKED ASKER's COMMAND NEVER READS THE HOLDER MACHINE's CLIPBOARD; the clipboard is no part of what a
 *  profile's grant gives. The measure (scripts/test-browser-peer-driver.mjs ③, box row 2236) proved the driver NOT inert: `press
 *  Control+v` on the keeper's headed launch pasted the display's clipboard into the page. So every key word that PASTES is refused BY
 *  NAME, before anything is sent, wherever a key word stands (press, key, keydown, keyup, keyboard), on every launch kind: the
 *  control or the meta chord with v, and shift with insert. (The table's own key list already takes ONE key and no modifier: this
 *  says WHY to the asker, and holds if the list ever grows.) */
const PASTE_WHY = 'a paste is never sent through a linked VibeSpace — the clipboard of the machine that holds the browser is no part of a profile\'s grant';
const KEY_VERBS = ['press', 'key', 'keydown', 'keyup', 'keyboard'];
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
  if (kind === URL_) return WEB_URL.test(w) ? null : 'only a web address (http or https) is opened through a linked VibeSpace';
  if (kind === 'key') return KEY.test(w) ? null : `«${w.slice(0, 20)}» is not a key offered through a linked VibeSpace (one key, no modifier)`;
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
  if (KEY_VERBS.includes(verb) && argv.slice(1).some(pastes)) return no(PASTE_WHY);   // r7748 (a): BY NAME, before the verb's own row (a held key's too)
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
  return { ok: true, verb, ...(sub ? { sub } : {}) };
}

/** Every verb the table offers (the asking side states it; the profile's side answers it at the pair). */
const offeredVerbs = () => Object.keys(ROWS);

module.exports = { ROWS, NEVER, ARGV_MAX, WORD_MAX, LOAD_STATES, PASTE_WHY, pastes, peerVerdict, offeredVerbs, isFlag };
