// THE MEASUREMENT SUITE's PREMISE (row B-98ea commit 2's cure, 主开发 r7358) — what scripts/test-browser-peer-driver.mjs reads before its
// first REAL driver command, as ONE function that its fast twin (scripts/test-browser-peer-driver-premise.mjs) reads over a FAKE driver.
// Box row 2033 fell in 1.4 s on a field of the keeper's record that does not exist (envPairs): a premise no run had witnessed.
// The pairs come the keeper's OWN way: src/browser-profiles.js attachedEnvFor over the record's cdpUrl (and its socketDir on the attach
// road only) — the keeper's lease answer (src/server/browser-keeper.js, `env: B.attachedEnvFor({ … })`), as test-browser-live ⑨ takes them.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const B = require('../../src/browser-profiles.js');
const S = require('../../src/browser-stream.js');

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
    ['open (back on the page)', ['open', `${origin}/page`], null], ['snapshot', ['snapshot', '-i'], null], ['read', ['read'], null],
    ['get text', ['get', 'text', '#a'], null], ['get html', ['get', 'html', '#a'], null],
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
 *  the fast twin pins that this set is the table's whole flag set. [name, argv, the fact's kind] */
export const FLAG_ROWS = [
    ['snapshot -i', ['snapshot', '-i'], 'interactive'], ['snapshot --interactive', ['snapshot', '--interactive'], 'interactive'],
    ['snapshot -c', ['snapshot', '-c'], 'compact'], ['snapshot --compact', ['snapshot', '--compact'], 'compact'],
    ['snapshot -d 1', ['snapshot', '-d', '1'], 'depth'], ['snapshot --depth 1', ['snapshot', '--depth', '1'], 'depth'],
    ['snapshot -s #a', ['snapshot', '-s', '#a'], 'scoped'], ['snapshot --selector #a', ['snapshot', '--selector', '#a'], 'scoped'],
    ['wait --text Ready', ['wait', '--text', 'Ready'], 'text'], ['wait --url **/page', ['wait', '--url', '**/page'], 'url'], ['wait --load load', ['wait', '--load', 'load'], 'load'],
];
/** 主开发 r7818 (1): every READING row the table admits, measured on a FILLED field (a text field and a password field of the suite's
 *  own page): does its answer carry the field's LIVE value? [name, argv] */
export const READ_ROWS = [
    ['get text #f', ['get', 'text', '#f']], ['get text body', ['get', 'text', 'body']], ['get html #f', ['get', 'html', '#f']], ['get html #pw', ['get', 'html', '#pw']],
    ['get html body', ['get', 'html', 'body']], ['get attr #f value', ['get', 'attr', '#f', 'value']], ['get attr #pw value', ['get', 'attr', '#pw', 'value']],
    ['read', ['read']], ['snapshot', ['snapshot']], ['snapshot -i', ['snapshot', '-i']], ['get title', ['get', 'title']], ['get url', ['get', 'url']],
];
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
