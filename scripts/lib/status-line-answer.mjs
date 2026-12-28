// THE STATUS LINE OF AN ANSWER (row B-168d). The statusline tool (data/bin/vibespace-usage) takes a payload for a reading only where it says
// that something was heard: the program's totals grew since the conversation's render before. A suite that hands the tool payloads by hand and
// means «the vendor answered this» builds each one here: the totals grow with every call, and the conversation's memory is there before its
// first (as the program's own first paint, before any answer, leaves it). What a repaint does is test-usage-repaint's matter.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const TOOL = new URL('../../data/bin/vibespace-usage', import.meta.url).pathname;

let spent = 0;
/** `payload` as the program states it right after an answer; `cache` = the usage folder the tool writes into */
export function answered(cache, payload) {
  const p = { session_id: 'conv-made', ...payload }, f = path.join(cache, `.heard-${String(p.session_id).replace(/[^\w.-]/g, '_').slice(0, 80)}`);
  if (!fs.existsSync(f)) { fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(f, JSON.stringify({ seen: 1, list: [{ t: [0, null], own: null, key: '', m: 0, w: {} }] })); }
  spent += 1000;
  return { ...p, cost: { total_api_duration_ms: spent } };
}
/** what the REAL tool leaves for the file of the account `key` that holds `text`, rendering `rl` right after an answer: run on a folder of its own under `root` */
let tools = 0;
export function toolOver(root, key, text, rl) {
  const dir = path.join(root, `tool${++tools}`), f = path.join(dir, `${key}.json`), link = path.join(dir, 'link'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(f, text); const old = new Date(Date.now() - 3600e3); fs.utimesSync(f, old, old); fs.symlinkSync(path.join(dir, key), link);
  const p = spawnSync(process.execPath, [TOOL], { input: JSON.stringify(answered(dir, { session_id: 'conv-made', rate_limits: rl })), encoding: 'utf8', env: { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, VIBESPACE_USAGE_CACHE: dir, VIBESPACE_ACCOUNT_LINK: link, HOME: dir }, timeout: 15000 });
  const out = fs.readFileSync(f, 'utf8'); if (out === text) throw new Error('the tool wrote nothing: ' + (p.stderr || p.status));
  return out;
}
