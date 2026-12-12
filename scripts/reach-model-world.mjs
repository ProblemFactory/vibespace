// reach-model-world.mjs — THE ONE WORLD of test-reach-model and its heavy twin test-reach-model-reds (B-7e49, 主开发 r11353; lane
// bl-tests-a, 2026-12-12). Every line below is test-reach-model's own, moved word for word: REPO, the counts (live bindings: each
// suite's last line reads them), ok, the heavy suites and THE REACH CONTEXT over them (built once per process, as before §1).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUITES, reachContext } from './ci.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n      ' + String(e).slice(0, 600) : '')); } };
const heavy = SUITES.filter((s) => s.tier === 'heavy');
const rc = reachContext({ suites: heavy, root: REPO });

export { REPO, pass, fail, ok, heavy, rc };
