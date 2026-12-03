// THE MEASUREMENT SUITE's PREMISE (row B-98ea commit 2's cure, 主开发 r7358) — what scripts/test-browser-peer-driver.mjs reads before its
// first REAL driver command, as ONE function that its fast twin (scripts/test-browser-peer-driver-premise.mjs) reads over a FAKE driver.
// Box row 2033 fell in 1.4 s on a field of the keeper's record that does not exist (envPairs): a premise no run had witnessed.
// The pairs come the keeper's OWN way: src/browser-profiles.js attachedEnvFor over the record's cdpUrl (and its socketDir on the attach
// road only) — the keeper's lease answer (src/server/browser-keeper.js, `env: B.attachedEnvFor({ … })`), as test-browser-live ⑨ takes them.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const B = require('../../src/browser-profiles.js');
const S = require('../../src/browser-stream.js');
const PV = require('../../src/browser-peer-verbs.js');   // r8057 (5): the reading rows are the table's own

/** The keeper `kk` starts `profileId` → { v, rec, pairs, penv, why }: `why` is null when the premise stands, else what failed (words). */
export async function keeperLaunch({ kk, profileId, browserKey }) {
  let v = null;
  try { v = await kk.start(profileId, { why: 'heavy' }); } catch (e) { return { v: null, rec: null, pairs: null, penv: null, why: `the launch threw: ${String((e && e.message) || e).slice(0, 200)}` }; }
  if (!v || v.state !== 'ready') return { v, rec: null, pairs: null, penv: null, why: `the launch answered ${JSON.stringify(v).slice(0, 200)}` };
  const rec = ((kk._reg() || {}).browsers || {})[profileId] || null;
  if (!rec) return { v, rec: null, pairs: null, penv: null, why: 'the keeper keeps no record for the profile it launched' };
  const pairs = B.attachedEnvFor({ browserKey, profileId, cdpUrl: rec.cdpUrl, socketDir: rec.launch === 'attach' ? rec.socketDir : null });
  if (!Array.isArray(pairs) || !pairs.length) return { v, rec, pairs: null, penv: null, why: `the keeper's road hands no pairs (the record's cdpUrl ${JSON.stringify(rec.cdpUrl)}; its fields ${Object.keys(rec).join(', ')})` };
  const penv = { ...S.pairsToEnv(pairs), AGENT_BROWSER_CONFIG: kk.configFileFor({ ephemeral: false }), AGENT_BROWSER_JSON: '1' };
  return { v, rec, pairs, penv, why: null };
}

/** ① (a)'s ROWS — ONE table both suites read (主开发 r7505): [name, argv, the page event it fires | null]. Each argv BEGINS WITH ITS
 *  VERB — box row 2078 fell on its first row, whose argv was the address alone: the peer table refused it, never the driver. */
export const RUN_ROWS = (origin) => [
    ['open', ['open', `${origin}/page`], null], ['tab new', ['tab', 'new', `${origin}/next`], null], ['tab list', ['tab', 'list'], null],
    ['open (back on the page)', ['open', `${origin}/page`], null], ['snapshot', ['snapshot', '-i'], null], ['read', ['read'], null],   // «snapshot» back with row B-98ea unit (3)
    ['get text', ['get', 'text', '#a'], null],   // «get html» left the table (主开发 r8518 R2)
    ['get attr', ['get', 'attr', '#f', 'id'], null], ['get title', ['get', 'title'], null], ['get url', ['get', 'url'], null], ['get count', ['get', 'count', 'div'], null],
    ['is visible', ['is', 'visible', '#a'], null], ['is enabled', ['is', 'enabled', '#f'], null], ['is checked', ['is', 'checked', '#chk'], null],
    ['click', ['click', '#b'], ['click', 'b']], ['dblclick', ['dblclick', '#b'], ['dblclick', 'b']], ['hover', ['hover', '#a'], ['mouseover', 'a']], ['focus', ['focus', '#f'], ['focusin', 'f']],
    ['check', ['check', '#chk'], ['change', 'chk']], ['uncheck', ['uncheck', '#chk'], ['change', 'chk']], ['scrollintoview', ['scrollintoview', '#bottom'], ['scroll', 'window']],
    ['select', ['select', '#sel', 'two'], ['change', 'sel']], ['scroll', ['scroll', 'up'], null], ['type', ['type', '#txt', 'typed'], ['input', 'txt']], ['fill', ['fill', '#f', 'filled'], ['input', 'f']],
    ['press', ['press', 'Enter'], ['keydown', 'f']], ['keyboard type', ['keyboard', 'type', 'k'], ['input', 'f']],   // r7748 (c): box row 2236 — the driver answered «typed» and the page logged NO keydown: the word is judged by what lands (its input on the focused field)
    ['wait', ['wait', '300'], null], ['wait --text', ['wait', '--text', 'Ready'], null], ['wait --load', ['wait', '--load', 'load'], null],
    ['back', ['back'], null], ['forward', ['forward'], null], ['reload', ['reload'], null],
];
/** 主开发 r7818 (3): EVERY flag the table carries, driven on the real driver and judged by its OWN fact (the heavy suite's ① (c));
 *  the fast twin pins that this set is the table's whole flag set. [name, argv, the fact's kind] — «snapshot»'s eight flag rows back
 *  with row B-98ea unit (3) (its depth fact placed on the listing's own levels, box row 2329's two reds). */
export const FLAG_ROWS = [
    ['snapshot -i', ['snapshot', '-i'], 'interactive'], ['snapshot --interactive', ['snapshot', '--interactive'], 'interactive'],
    ['snapshot -c', ['snapshot', '-c'], 'compact'], ['snapshot --compact', ['snapshot', '--compact'], 'compact'],
    ['snapshot -d 1', ['snapshot', '-d', '1'], 'depth'], ['snapshot --depth 1', ['snapshot', '--depth', '1'], 'depth'],
    ['snapshot -s #a', ['snapshot', '-s', '#a'], 'scoped'], ['snapshot --selector #a', ['snapshot', '--selector', '#a'], 'scoped'],
    ['wait --text Ready', ['wait', '--text', 'Ready'], 'text'], ['wait --url **/page', ['wait', '--url', '**/page'], 'url'], ['wait --load load', ['wait', '--load', 'load'], 'load'],
];
/** 主开发 r7818 (1) + r8057 (5): THE READING ROWS ARE THE TABLE's, never typed — every verb and sub src/browser-peer-verbs.js ROWS
 *  admits is MEASURED on a FILLED field (a text field and a password field of the suite's own page, and the whole body: does its
 *  answer carry the field's LIVE value?) unless it is named HERE with why it reads no text of the page. A row the table gains later
 *  is measured by default; the fast twin is red on a name here the table lacks, or on a row whose words cannot be built. */
const ACTS = 'an act on the page — ① (a) drives it for what it does', GOES = 'it goes to an address — ① (a) drives it';
export const NOT_READING = Object.freeze({
  open: GOES, 'tab new': GOES, click: ACTS, dblclick: ACTS, hover: ACTS, focus: ACTS, check: ACTS, uncheck: ACTS, scrollintoview: ACTS,
  select: ACTS, scroll: ACTS, type: ACTS, fill: ACTS, press: ACTS, 'keyboard type': ACTS, back: ACTS, forward: ACTS, reload: ACTS,
  'dialog accept': 'it answers the page\'s own prompt — ① drives it', 'dialog dismiss': 'it answers the page\'s own prompt — ① drives it',
  wait: 'it waits — ① (a) and (c) judge each of its words by a fact',
  'is visible': 'a yes or a no', 'is enabled': 'a yes or a no', 'is checked': 'a yes or a no', 'get count': 'a number',
});
/** What the measure reads with: the suite's own page's filled text field, its filled password field, and the whole body. */
export const READ_FIELDS = Object.freeze(['#f', '#pw', 'body']);
/** The rows of a table (`rows` = its ROWS) not named in `notReading` → { rows: [[name, argv]], unbuilt: [name] }: each positional
 *  word built by its kind (a selector → each field; a text → «id», an attribute the table still reads; an optional word left out; any other kind: unbuilt), then
 *  the first form again with each word flag of the row (a flag with a value narrows the same reading: its depth, its scope). */
export function readRowsOf(rows, notReading) {
  const out = [], unbuilt = [];
  for (const [verb, row] of Object.entries(rows)) {
    for (const [sub, r] of row.sub ? Object.entries(row.sub) : [[null, row]]) {
      const name = sub ? `${verb} ${sub}` : verb;
      if (Object.prototype.hasOwnProperty.call(notReading, name)) continue;
      let forms = [sub ? [verb, sub] : [verb]];
      for (const k of r.args || []) {
        if (k.endsWith('?')) continue;
        const kind = k.replace(/\+$/, '');
        if (kind === 'sel') forms = forms.flatMap((f) => READ_FIELDS.map((x) => [...f, x]));
        else if (kind === 'text') forms = forms.map((f) => [...f, 'id']);   // r8518 R1: «get attr … value» is refused by name; another attribute's name is measured
        else { forms = null; break; }
      }
      if (!forms) { unbuilt.push(name); continue; }
      for (const f of forms) out.push([f.join(' '), f]);
      for (const [flag, n] of Object.entries(r.flags || {})) if (n === 0) out.push([[...forms[0], flag].join(' '), [...forms[0], flag]]);
    }
  }
  return { rows: out, unbuilt };
}
export const READ_ROWS = readRowsOf(PV.ROWS, NOT_READING).rows;
/** A driver call's reply as both suites read it — every field the legs read is there, whatever the call did. */
export const driverReply = (err, out, er) => { let json = null; try { json = JSON.parse(String(out || '').trim().split('\n').filter(Boolean).pop()); } catch { json = null; } return { ok: !err && !(json && json.success === false), json, out: String(out || ''), err: String(er || '') }; };
/** A row the table REFUSES — never sent; the same fields as a reply (the release's `{ ok: false }` had none: its detail crashed). */
export const refusedRow = (v) => ({ ok: false, json: null, out: '', err: `the table refuses it: ${(v && v.why) || 'no reason given'}` });
/** One row's detail, built for every row, passed or failed. */
export const rowDetail = (v, r) => ({ verdict: v, answer: r ? r.json : null, err: String((r && r.err) || '').slice(0, 200) });
/** THE PREMISES THE REAL RUN READS BEFORE ITS FIRST COMMAND, said as lines (r7505 (3)): the keeper's pairs (their names), the
 *  record's road, and the table's verdict of every row the run will drive → { lines, refused: [{ name, why }] } — a refused row is a
 *  named red before any driver call, never a TypeError inside one. */
export function premiseLines({ L, rows, PV }) {
  const lines = [], refused = [];
  const rec = (L && L.rec) || null, penv = (L && L.penv) || null;
  lines.push(`the keeper's launch: ${L && L.v ? `state ${L.v.state}` : 'no reply'}${L && L.why ? ` — ${L.why}` : ''}`);
  lines.push(`the record: ${rec ? `launch ${rec.launch || '(none)'} · cdpUrl ${rec.cdpUrl || '(none)'}${rec.launch === 'attach' ? ` · socketDir ${rec.socketDir || '(none)'}` : ''}` : '(none)'}`);
  lines.push(`the driver env: ${penv ? Object.keys(penv).sort().join(', ') : '(none)'}`);
  for (const [name, argv] of rows) {
    const v = PV.peerVerdict(argv);
    if (!v.ok) refused.push({ name, argv: argv.join(' ').slice(0, 120), why: v.why });
  }
  lines.push(`the table admits ${rows.length - refused.length} of the ${rows.length} rows the run drives${refused.length ? ` — REFUSED: ${refused.map((x) => `${x.name} (${x.why})`).join('; ')}` : ''}`);
  return { lines, refused };
}
