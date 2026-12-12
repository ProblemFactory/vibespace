// harness-add-census-world.mjs — THE ONE WORLD of test-harness-add-census and its heavy twin test-harness-add-census-reds (B-7e49,
// 主开发 r11353; lane bl-tests-a, 2026-12-12). Every line below is test-harness-add-census's own, moved word for word: REPO, the counts
// (live bindings: each suite's last line reads them), ok, read, the registry and the scan set, §1's census of the real tree (the scan
// paid ONCE per process: every later census reuses its warm memo), §3's mutant runner, and §5's generator plan with its census runner
// (top level here, its block's lines word for word).
import fs from 'node:fs';
import path from 'node:path';
import { census, scanSet, harnessNames, loadRegistry } from './harness-fences.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : '')); } };
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

const H = loadRegistry(REPO);
const DESCS = H.list(), BUILTIN = H.ids().filter((id) => H.isBuiltin(id)), IDS = H.ids();
const FILES = scanSet(REPO);
const real = census({ repo: REPO, descriptors: DESCS, builtin: BUILTIN, files: FILES });
const mutant = (override, exempt) => census({ repo: REPO, descriptors: DESCS, builtin: BUILTIN, files: FILES, override, ...(exempt ? { exempt } : {}) });
const G = await import('./harness-new.mjs');
const o = G.parseArgs(['zz-gen', '--label', 'ZZ Gen', '--kind', 'chat', '--wrapper', 'data/bin/zz-gen-wrapper.js']);
const ctx = { repo: REPO, files: FILES, read, exists: (rel) => fs.existsSync(path.join(REPO, rel)), names: DESCS.map(harnessNames), builtin: BUILTIN, memo: {} };
const p = G.plan(o, ctx), gen = G.descriptorOf(o);
const files2 = [...FILES, ...Object.keys(p.writes).filter((f) => /\.(?:m?js|cjs)$/.test(f))];
const run2 = (override) => census({ repo: REPO, descriptors: [...DESCS, gen], builtin: [...BUILTIN, gen.id], files: files2, override });

export { REPO, pass, fail, ok, read, H, DESCS, BUILTIN, IDS, FILES, real, mutant, G, o, ctx, p, gen, files2, run2 };
