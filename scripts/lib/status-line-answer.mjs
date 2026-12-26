// THE STATUS LINE OF AN ANSWER (row B-168d). The statusline tool (data/bin/vibespace-usage) takes a payload for a reading only where it says
// that something was heard: the program's totals grew since the conversation's render before. A suite that hands the tool payloads by hand and
// means «the vendor answered this» builds each one here: the totals grow with every call, and the conversation's memory is there before its
// first (as the program's own first paint, before any answer, leaves it). What a repaint does is test-usage-repaint's matter.
import fs from 'node:fs';
import path from 'node:path';

let spent = 0;
/** `payload` as the program states it right after an answer; `cache` = the usage folder the tool writes into */
export function answered(cache, payload) {
  const p = { session_id: 'conv-made', ...payload }, f = path.join(cache, `.heard-${String(p.session_id).replace(/[^\w.-]/g, '_').slice(0, 80)}`);
  if (!fs.existsSync(f)) { fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(f, JSON.stringify({ seen: 1, list: [{ t: [0, null], own: null, key: '', m: 0, w: {} }] })); }
  spent += 1000;
  return { ...p, cost: { total_api_duration_ms: spent } };
}
