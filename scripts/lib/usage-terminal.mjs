// A TERMINAL OF CLAUDE CODE AND ITS STATUS LINE, for the suites of row B-168d (test-usage-repaint, test-usage-repaint-windows): the real tool
// (data/bin/vibespace-usage) as a child against a made usage folder, its clock placed by a preload (PLACED_NOW) and every file's time set to
// it: no wait and no real time in any leg. The program as its own text has it (2.1.319 to 2.1.335, read, never started): an answer moves the
// totals, its token counts and the percents and is painted; a request beside it moves totals and percents and paints nothing; a refused one
// moves the percents alone; a repaint moves nothing. `cache` = it states when it last asked (2.1.251 and later; not before its first answer,
// and no more once another conversation is taken up in it). Made figures only.
import { scratchDir, anchored } from '../scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

export const TOOL = path.resolve(new URL('../../data/bin/vibespace-usage', import.meta.url).pathname);
const SRC = fs.readFileSync(TOOL, 'utf8');
export const MIN = 60e3, HOUR = 3600e3, T = Math.floor(Date.now() / MIN) * MIN, S = T / 1000, R5 = S + 2 * 3600, R7 = S + 3 * 86400;
let made = 0;
export const folder = () => scratchDir(`repaint-${++made}`), CLOCK = path.join(folder(), 'clock.cjs');   // each its own: a tag answers one folder
fs.writeFileSync(CLOCK, 'const at = Number(process.env.PLACED_NOW); Date.now = () => at;\n');
/** the tool in a copy, one or more of its lines changed */
export const toolWith = (...edits) => { const f = path.join(folder(), 'vibespace-usage'); fs.writeFileSync(f, edits.reduce((s, [from, to]) => anchored(s, from, to, 'the statusline tool'), SRC)); return f; };

/** one machine's usage folder and the tool over it */
export const world = (tool = TOOL) => {
  const home = folder(), dir = path.join(home, 'usage-cache'), at = (f) => path.join(dir, f), set = (f, ms) => fs.utimesSync(f, ms / 1000, ms / 1000);
  fs.mkdirSync(dir);
  const times = () => new Map(fs.readdirSync(dir).map((n) => [n, fs.statSync(at(n)).mtimeMs]));
  return { dir, line: '',
    names: () => fs.readdirSync(dir).sort(),
    read: (name) => { try { return JSON.parse(fs.readFileSync(at(name), 'utf8')); } catch { return null; } },
    set: (name, ms) => set(at(name), ms),
    write(name, obj, ms) { fs.writeFileSync(at(name), JSON.stringify(obj)); set(at(name), ms); },
    async paint(payload, ms, { key = 'sub-a', link = null } = {}) {
      const was = times(), env = { PATH: process.env.PATH, HOME: home, VIBESPACE_USAGE_CACHE: dir, PLACED_NOW: String(ms), ...(link ? { VIBESPACE_ACCOUNT_LINK: link } : { VIBESPACE_ACCOUNT_KEY: key }) };
      this.line = await new Promise((resolve) => { let out = ''; const ch = spawn(process.execPath, ['-r', CLOCK, tool], { env }); ch.stdout.on('data', (d) => { out += d; }); ch.on('close', () => resolve(out)); ch.stdin.end(JSON.stringify(payload)); });
      for (const [n, m] of times()) if (was.get(n) !== m) set(at(n), ms);
    } };
};
/** a conversation in a terminal; `how` = { cache: true | false | 'mute' (such a program that states no word of its cache), totals: false, own: false, key, link } */
export const terminal = (w, id, how = {}) => {
  const s = { api: 0, usd: 0, own: 0, asked: 0, five: null, week: null, r5: R5, r7: R7, caps: null, cacheEnd: null };
  const payload = () => ({ session_id: id, version: how.cache ? '2.1.335' : '2.1.200', model: { id: 'claude-made-1', display_name: 'Made 1' },
    ...(how.totals === false ? {} : { cost: { total_cost_usd: s.usd, total_duration_ms: 9, total_api_duration_ms: s.api } }),
    ...(how.own === false ? {} : { context_window: { current_usage: s.own ? { input_tokens: 3, output_tokens: s.own, cache_creation_input_tokens: 0, cache_read_input_tokens: 900 } : null } }),
    ...(s.five === null && s.week === null ? {} : { rate_limits: { ...(s.five === null ? {} : { five_hour: { used_percentage: s.five, resets_at: s.r5 } }), ...(s.week === null ? {} : { seven_day: { used_percentage: s.week, resets_at: s.r7 } }), ...(s.caps || {}) } }),
    ...(how.cache === true && s.asked ? { prompt_cache: { warm: true, ttl: '1h', expires_at: Math.ceil((s.asked + HOUR) / 1000), ...(s.cacheEnd || {}) } } : {}) });
  const paint = (ms) => w.paint(payload(), ms, how);
  return { s, payload, paint,
    answer: (ms, o = {}) => { Object.assign(s, { api: s.api + 4000, usd: s.usd + 0.1, own: s.own + 7, asked: ms - 2000 }, o); return paint(ms); },
    beside: (o = {}) => { Object.assign(s, { api: s.api + 900, usd: s.usd + 0.01 }, o); },
    refused: (ms, o) => { Object.assign(s, o); return paint(ms); } };
};
/** the chat's road or the vendor's panel: each window with its own stamp */
export const other = (w, o, ms, more = {}) => { const b = (u, r, at) => ({ utilization: u / 100, resetsAt: r, status: u >= 100 ? 'limited' : 'allowed', measuredAt: at });
  w.write('sub-a.json', { ...(o.five === undefined ? {} : { fiveHour: b(o.five, o.r5 || R5, o.fiveAt || ms) }), ...(o.week === undefined ? {} : { sevenDay: b(o.week, o.r7 || R7, o.weekAt || ms) }), scopedWeekly: [], fetchedAt: ms, source: 'rate-limit-event', ...more }, ms); };
/** the stored reading in one line: each window's percent and the seconds from T its stamp stands at */
export const sec = (ms) => Math.round((ms - T) / 1000);
export const said = (w, name = 'sub-a.json') => { const f = w.read(name); if (!f) return 'none'; const b = (x) => (x ? `${Math.round(x.utilization * 100)}@${sec(x.measuredAt ?? x.asOf ?? f.fetchedAt)}` : '-');
  return `5h ${b(f.fiveHour)} 7d ${b(f.sevenDay)}${(f.scopedWeekly || []).map((c) => ` ${c.name} ${b(c)}`).join('')} | ${f.source} ${sec(f.fetchedAt)}`; };
export const each = (list, f) => Promise.all(list.map(f)), CACHES = [true, false];
/** the release's rule, for the REDs: every render is measured now */
export const NOW_ALWAYS = ['at: Object.fromEntries(ids.map((id) => [id, e.w[id][2]])), answer: !!e.ans && Object.keys(e.w).length === ids.length };', 'at: Object.fromEntries(ids.map((id) => [id, now])), answer: true };'];
