// A suite that plays made-up courses against a truth of its own: numbers that come again with their seed, and its parts in processes of their own (each course has a world of its own, and that world is one per process). A part is the suite itself with a flag; it writes what it says as one line behind «@@»
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
/** numbers that come again with their seed */
export const dice = (seed) => { let x = (seed * 7919 + 13) | 0; const r = (n) => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }; return Object.assign(r, { of: (l) => l[r(l.length)] }); };
/** the suite `url` once for each list of `jobs`, `n` at a time → what each says, in their order, or { broke }: why it said nothing */
export async function parts(url, jobs, n = 3) {
  const one = (args) => new Promise((yes) => { execFile(process.execPath, [fileURLToPath(url), ...args.map(String)], { timeout: 180000, maxBuffer: 64e6 }, (e, out, err) => { const m = /\n@@(.+)\n/.exec(out || ''); let v = null; try { v = JSON.parse(m[1]); } catch { /* it said nothing */ } yes(v || { broke: `${(e && (e.signal || e.code)) || ''} ${String(err || out).slice(-1500)}` }); }); });
  const out = new Array(jobs.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) { const at = i++; out[at] = await one(jobs[at]); } })); return out;
}
