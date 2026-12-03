#!/usr/bin/env node
// test-upload-progress — B-bf17 (主开发 r8013 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD SAYS ITS PROGRESS, SPEED AND TIME
// LEFT, ONE LINE FOR THE WHOLE BATCH. FAST, in-process: the PURE model (src/upload-progress.js) over made-up samples; the page's sender
// (src/lib/utils.js uploadFilesBatched + postWithProgress, their own text run in a vm) over a stand-in hub answering in the real shapes —
// through today's fetch (node's own Response) and through the reporting sender (a stand-in XMLHttpRequest); the line's words
// (src/lib/upload-line.js) bundled from the page's own files and read in en, zh and ja. Every law with its RED in a copy:
//   ① a steady run: the speed over the window, the time left the truth rounded; «working it out…» before 2 s
//   ② a stall: said with its seconds, growing; no speed, no time left — RED (the stall cut, the last time left held): a frozen time
//   ③ a burst: the window smooths it — RED (one sample's speed): the burst's own rate
//   ④ a tiny file that ends before a second sample: «working it out…» to its end, never a NaN
//   ⑤ several files: the whole batch's numbers; files counted answered or sent, never fewer than before
//   ⑥ all bytes sent, no answer: «sent, being written…» — RED (its phase cut): 100 % beside a time left
//   ⑦ the bytes never go back and never past the whole; a percent is never 100 before every byte is sent
//   ⑧ r8019 (d) THE REPORTING SENDER ANSWERS AS fetch IN EVERY OUTCOME — landed; refused by name after a landed prefix (another
//      machine); a page that is no JSON (a proxy's 504); 413; a 5xx in JSON; a cut mid-chunk, then the files standing (`there`); the
//      page in the background mid-chunk; one file cut; two chunks — the same requests, the same {uploaded, failed, there} — RED (a cut
//      answered as a status-0 reply): «HTTP 0» where fetch says «Failed to fetch»
//   ⑨ the bytes: the line moves BEFORE the hub's answer, ends at the whole, never backwards through the per-file fallback — REDs:
//      today's fetch (the line at 0 % until the answer), a model that takes the lower count (backwards)
//   ⑩ the words in en, zh and ja through the page's own bundle: one line and the two lines, files answered or «sent», the stall,
//      «working it out…», «sent, being written…», nothing once ended
//   ⑪ (a pin) the reporting sender sets no header and no credential of its own: a same-origin request carries the page's cookie
//      and Origin as fetch's does (the browser's own requests are read in the heavy test-upload-progress-chrome)
//   ⑫ (r7403 (2), the heavy suite's fast twin) every name test-upload-progress-chrome reads stands in the page's code — the chat line's
//      box and its two forms, the explorer's line row and the popover's lines, the calls it makes, the widths its form judge names
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const MC = mutantCopies('upload-progress', REPO);
const ROOT = scratch('upload-progress');
fs.mkdirSync(ROOT, { recursive: true });
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const MODEL_REL = 'src/upload-progress.js';
const UP = require(path.join(REPO, MODEL_REL));
const modelCopy = (pairs, label) => require(MC.write(MODEL_REL, pairs.reduce((t, [a, b]) => anchored(t, a, b, label), src(MODEL_REL)), label));
const MB = 1048576;
const tick = () => new Promise((r) => setImmediate(r));
// a run: samples [t ms, bytes] fed to a model (or a copy), its view read at `now`
const run = (M, { total, files = 1, samples = [], now, filesWord }) => { const p = M.startProgress({ totalBytes: total, totalFiles: files, at: 0, filesWord }); for (const [t, s] of samples) M.record(p, t, s); return { p, v: M.view(p, now) }; };
const steady = (rate, upto, step = 100) => { const out = []; for (let t = step; t <= upto; t += step) out.push([t, Math.round((rate * t) / 1000)]); return out; };
const finite = (v) => Object.values(v).every((x) => typeof x !== 'number' || Number.isFinite(x));

try {
  console.log('① a steady run');
  const s1 = run(UP, { total: 20 * MB, samples: steady(MB, 10000), now: 10000 }), s1e = run(UP, { total: 20 * MB, samples: steady(MB, 1500), now: 1500 });
  ok(s1.v.phase === 'sending' && Math.abs(s1.v.speed - MB) / MB < 0.01 && s1.v.etaMs === 10000 && s1.v.pct === 50 && s1e.v.phase === 'working-out' && s1e.v.etaMs === null,
    `① 20 MB at 1 MB/s, read at 10 s: ${s1.v.phase}, ${(s1.v.speed / MB).toFixed(3)} MB/s over the window, about ${s1.v.etaMs} ms left (the truth 10 s), ${s1.v.pct} %; at 1.5 s: ${s1e.v.phase}, no time left yet`);
  ok(UP.roundEta(2000) === 5000 && UP.roundEta(47300) === 45000 && UP.roundEta(130000) === 120000 && UP.roundEta(61000) === 60000,
    `① a time left rounded: to 5 s under a minute (never under 5 s), to the minute above — 2 s → ${UP.roundEta(2000)}, 47.3 s → ${UP.roundEta(47300)}, 130 s → ${UP.roundEta(130000)}`);

  console.log('② a stall');
  const STALL_CUT = modelCopy([
    ["  if (t - p.lastMoveAt >= STALL_MS) return { ...base, phase: 'stalled', stallMs: Math.floor((t - p.lastMoveAt) / 1000) * 1000 };\n", ''],
    ['  const w = p.samples.filter(([at]) => at >= t - WINDOW_MS);\n', '  const w = p.samples;\n'],
  ], 'the stall cut: the last time left held');
  const st = (M, now) => run(M, { total: 20 * MB, samples: steady(MB, 6000), now }).v;
  const a12 = st(UP, 12000), a15 = st(UP, 15000), r12 = st(STALL_CUT, 12000), r15 = st(STALL_CUT, 15000);
  ok(a12.phase === 'stalled' && a12.stallMs === 6000 && a15.stallMs === 9000 && a12.speed === null && a12.etaMs === null && r12.phase === 'sending' && r12.etaMs === r15.etaMs && r12.etaMs > 0,
    `② bytes stop at 6 s: at 12 s «no progress for ${a12.stallMs / 1000} s», at 15 s ${a15.stallMs / 1000} s — no speed, no time left — RED (the stall cut, the last time left held): ${r12.phase}, about ${r12.etaMs} ms left at 12 s and still ${r15.etaMs} ms at 15 s`);

  console.log('③ a burst');
  const ONE_SAMPLE = modelCopy([
    ['  const win = w.length >= 2 ? w : p.samples.slice(-2);\n', '  const win = p.samples.slice(-2);\n'],
    ['  const speed = span >= SPEED_MIN_SPAN_MS ? ', '  const speed = span > 0 ? '],
  ], "one sample's speed");
  const burst = [...steady(MB, 6000), [6050, 8 * MB]];
  const b = run(UP, { total: 40 * MB, samples: burst, now: 6050 }).v, br = run(ONE_SAMPLE, { total: 40 * MB, samples: burst, now: 6050 }).v;
  ok(b.speed >= MB && b.speed < 2 * MB && br.speed > 10 * MB,
    `③ 1 MB/s for 6 s, then 2 MB in 50 ms: the window says ${(b.speed / MB).toFixed(2)} MB/s — RED (one sample's speed): ${(br.speed / MB).toFixed(1)} MB/s`);

  console.log('④ a tiny file');
  const t0 = UP.startProgress({ totalBytes: 10, totalFiles: 1, at: 0 }), v0 = UP.view(t0, 0);
  UP.end(t0, 'done'); const v1 = UP.view(t0, 30);
  const t2 = UP.startProgress({ totalBytes: 10, totalFiles: 1, at: 0 }); UP.record(t2, 20, 10); const v2 = UP.view(t2, 20);
  ok(v0.phase === 'working-out' && v0.pct === 0 && v0.speed === null && v0.etaMs === null && v1.phase === 'done' && v1.pct === 100 && v2.phase === 'writing' && v2.pct === 100 && v2.etaMs === null && [v0, v1, v2].every(finite),
    `④ 10 bytes: «${v0.phase}» at its start, «${v1.phase}» at the hub's answer; all sent in one sample: «${v2.phase}» — no NaN anywhere`);

  console.log('⑤ several files');
  const sizes = [1, 2, 3, 4].map((x) => x * MB);
  const p5 = UP.startProgress({ totalBytes: 10 * MB, totalFiles: 4, at: 0, filesWord: 'sent' });
  UP.filesDone(p5, 3); UP.filesDone(p5, 1); const v5a = UP.view(p5, 0); UP.filesDone(p5, 9); const v5b = UP.view(p5, 0);
  ok(UP.filesSentOf(sizes, 3.5 * MB) === 2 && UP.filesSentOf(sizes, 3 * MB) === 2 && UP.filesSentOf(sizes, 0) === 0 && UP.filesSentOf(sizes, 10 * MB) === 4 && UP.filesSentOf([0, 5], 0) === 1
    && v5a.filesDone === 3 && v5b.filesDone === 4 && v5b.files === 4 && v5b.total === 10 * MB && v5b.filesWord === 'sent' && UP.startProgress({ filesWord: 'other' }).filesWord === 'answered',
    `⑤ four files of 1–4 MB, 3.5 MB sent: ${UP.filesSentOf(sizes, 3.5 * MB)} sent whole; the files done never fewer (3 then 1 → ${v5a.filesDone}), never past the batch (${v5b.filesDone} of ${v5b.files}); the whole batch's size ${v5b.total / MB} MB`);

  console.log('⑥ all sent, no answer');
  const NO_WRITING = modelCopy([["  if (p.total && p.sent >= p.total) return { ...base, phase: 'writing', pct: 100 };\n", '']], 'its phase cut');
  const w6 = run(UP, { total: 5 * MB, samples: steady(MB, 5000), now: 5200 }).v, r6 = run(NO_WRITING, { total: 5 * MB, samples: steady(MB, 5000), now: 5200 }).v;
  ok(w6.phase === 'writing' && w6.etaMs === null && w6.speed === null && r6.pct === 100 && r6.etaMs > 0,
    `⑥ every byte sent at 5 s, no answer at 5.2 s: «${w6.phase}», no time left — RED (its phase cut): ${r6.pct} % beside «about ${r6.etaMs / 1000} s left»`);

  console.log('⑦ the bytes never go back');
  const p7 = UP.startProgress({ totalBytes: 10 * MB, totalFiles: 1, at: 0 });
  UP.record(p7, 100, 5 * MB); UP.record(p7, 200, 3 * MB); const s7a = p7.sent; UP.record(p7, 300, 9.96 * MB); const v7a = UP.view(p7, 300); UP.record(p7, 400, 50 * MB); const v7b = UP.view(p7, 400);
  ok(s7a === 5 * MB && v7a.pct === 99 && v7a.phase !== 'writing' && v7b.sent === 10 * MB && v7b.pct === 100 && v7b.phase === 'writing',
    `⑦ 5 MB then a lower 3 MB: ${s7a / MB} MB stands; 99.6 %: ${v7a.pct} % (never 100 before every byte); a count past the whole: ${v7b.sent / MB} MB, «${v7b.phase}»`);

  // THE SENDER: its own text from src/lib/utils.js, run in a vm over a stand-in hub (the requests read, the answers in the real shapes)
  const U = src('src/lib/utils.js');
  const fnText = (text, head) => { const a = text.indexOf(head), z = text.indexOf('\n}\n', a); if (a < 0 || z < 0) throw new Error(`not found: ${head}`); return text.slice(a, z + 2).replace(/^export (async )?function/, (m, x) => `${x || ''}function`); };
  const nameLine = (U.match(/^const _uploadName = .*$/m) || [''])[0];
  const SENDER = [nameLine, fnText(U, 'export function postWithProgress('), fnText(U, 'export async function uploadFilesBatched(')].join('\n');
  const ZERO_REPLY = anchored(SENDER, "    x.onerror = () => reject(new TypeError('Failed to fetch'));\n", '    x.onerror = () => resolve({ ok: false, status: 0, json: async () => ({}) });\n', 'a cut answered as a status-0 reply');
  const reqOf = (method, url, fd, sizeOf) => { const names = JSON.parse(fd.get('fileNames')); return { method, url, fields: [...fd.entries()].map(([k, v]) => [k, String(v)]), names, bytes: names.reduce((s, n) => s + sizeOf(n), 0) }; };
  // the stand-in XMLHttpRequest: the request's own upload progress (its loaded of the multipart's total), then its answer or its cut
  const xhrClass = (sc, log) => class {
    constructor() { this.upload = {}; this.status = 0; this.responseText = ''; }
    open(m, u) { this.m = m; this.u = u; }
    setRequestHeader() { log.headers++; }
    send(fd) {
      const req = reqOf(this.m, this.u, fd, sc.sizeOf); log.reqs.push(req);
      const a = sc.hub(req), N = req.bytes + 211;   // the multipart's own count: the files' bytes and its boundaries
      (async () => {
        const marks = a.cut != null ? [0.25, a.cut] : a.bg ? [0.25, 0.4] : [0.25, 0.5, 0.75, 1];
        for (const f of marks) { await tick(); this.upload.onprogress?.({ lengthComputable: true, loaded: Math.round(N * f), total: N }); }
        if (a.bg) { for (let i = 0; i < 20; i++) await tick(); for (const f of [0.7, 1]) { await tick(); this.upload.onprogress?.({ lengthComputable: true, loaded: Math.round(N * f), total: N }); } }   // the page in the background: no event for a while
        await tick(); log.probe?.();
        if (a.cut != null) { this.onerror?.(); return; }
        this.status = a.status; this.responseText = a.body; this.onload?.();
      })();
    }
  };
  // today's fetch: node's own Response (fetch's very shape — a body that is no JSON rejects its json())
  const fetchOf = (sc, log) => async (url, o) => {
    const req = reqOf(o.method, url, o.body, sc.sizeOf); log.reqs.push(req);
    const a = sc.hub(req);
    await tick(); log.probe?.();
    if (a.cut != null) throw new TypeError('Failed to fetch');
    return new Response(a.body, { status: a.status, headers: { 'content-type': a.type || 'application/json' } });
  };
  const send = async (code, sc, { post = false, onBytes = null, probe = null } = {}) => {
    const log = { reqs: [], headers: 0, probe };
    const ctx = vm.createContext({ fetch: fetchOf(sc, log), XMLHttpRequest: xhrClass(sc, log), FormData, performance, metric: () => { }, console });
    vm.runInContext(code + '\nglobalThis.__send = uploadFilesBatched; globalThis.__post = postWithProgress;', ctx);
    const r = await ctx.__send(sc.files, { destDir: '/d', host: sc.host, ...(post ? { post: ctx.__post } : {}), ...(onBytes ? { onBytes } : {}) });
    return { r: JSON.stringify(r), reqs: JSON.stringify(log.reqs.map((q) => [q.method, q.url, q.fields])), log };
  };
  const J = (o) => JSON.stringify(o);
  const filesOf = (list) => list.map(([name, size]) => ({ name, size }));
  const scene = (list, hub, extra = {}) => { const files = filesOf(list), sz = new Map(list); return { files, sizeOf: (n) => sz.get(n) || 0, hub, ...extra }; };
  const landed = (names) => ({ status: 200, body: J({ success: true, files: names.map((n) => ({ name: n, path: `/d/${n}` })) }) });
  const stands = (n) => ({ status: 409, body: J({ success: false, error: `«${n}» stands — not replaced`, code: 'upload_target_stands', params: { name: n } }) });
  const SCENES = {
    'landed': scene([['a.txt', 3 * MB], ['b.txt', 2 * MB], ['c.txt', MB]], (q) => landed(q.names)),
    'refused by name after a landed prefix (another machine)': scene([['a.txt', 3 * MB], ['b.txt', 2 * MB], ['c.txt', MB]], (q) => (q.names.length > 1
      ? { status: 409, body: J({ success: false, error: '«b.txt» stands — not replaced', code: 'upload_target_stands', params: { name: 'b.txt' }, landed: [{ name: 'a.txt', path: '/d/a.txt' }], landedOf: 3 }) }
      : landed(q.names)), { host: 'm2' }),
    "a proxy's 504 page (no JSON)": scene([['a.txt', 3 * MB], ['b.txt', 2 * MB]], (q) => (q.names.length > 1 ? { status: 504, body: '<html><body>504 Gateway Time-out</body></html>', type: 'text/html' } : landed(q.names))),
    '413': scene([['big.bin', 5 * MB]], () => ({ status: 413, body: '<html><body>413 Request Entity Too Large</body></html>', type: 'text/html' })),
    'a 5xx in JSON': scene([['a.txt', MB], ['b.txt', MB]], () => ({ status: 500, body: J({ error: 'no space left on device', code: 'ENOSPC' }) })),
    'a cut mid-chunk, the files then standing': scene([['a.txt', 3 * MB], ['b.txt', 2 * MB]], (q) => (q.names.length > 1 ? { cut: 0.5 } : stands(q.names[0]))),
    'the page in the background mid-chunk': scene([['a.txt', 3 * MB], ['b.txt', 2 * MB]], (q) => ({ ...landed(q.names), bg: true })),
    'one file cut': scene([['one.bin', 4 * MB]], () => ({ cut: 0.5 })),
    'two chunks': scene(Array.from({ length: 41 }, (_, i) => [`f${String(i).padStart(2, '0')}.txt`, 1024]), (q) => landed(q.names)),
  };

  console.log('⑧ the reporting sender answers as fetch in every outcome');
  const same = [], redDiff = [];
  for (const [name, sc] of Object.entries(SCENES)) {
    const f = await send(SENDER, sc), x = await send(SENDER, sc, { post: true, onBytes: () => { } }), z = await send(ZERO_REPLY, sc, { post: true });
    same.push(`${name}: ${f.r === x.r && f.reqs === x.reqs ? 'the same' : `DIFFERS — fetch ${f.r} / reqs ${f.reqs} · post ${x.r} / reqs ${x.reqs}`}`);
    if (z.r !== f.r) redDiff.push(`${name}: ${z.r}`);
    if (name === 'one file cut') ok(/Failed to fetch/.test(f.r), `⑧ one file cut: fetch's own words ${f.r}`);
  }
  ok(same.every((l) => / the same$/.test(l)) && redDiff.length === 1 && /one file cut: .*HTTP 0/.test(redDiff[0]),
    `⑧ ${same.length} outcomes, each through fetch and through the reporting sender — ${same.join(' · ')} — RED (a cut answered as a status-0 reply): ${redDiff.join(' · ') || 'no difference'}`);

  console.log('⑨ the bytes');
  const bytesRun = async (M, sc, post) => {
    const total = sc.files.reduce((s, f) => s + f.size, 0), p = M.startProgress({ totalBytes: total, totalFiles: sc.files.length, at: 0 });
    let clock = 0, first = null; const raw = [], seen = [];
    await send(SENDER, sc, { post, onBytes: (s) => { clock += 100; M.record(p, clock, s); raw.push(s); seen.push(p.sent); }, probe: () => { if (first == null) first = M.view(p, clock).pct; } });
    return { total, raw, seen, first, last: seen[seen.length - 1], back: seen.some((v, i) => i && v < seen[i - 1]), rawBack: raw.some((v, i) => i && v < raw[i - 1]) };
  };
  const LOWER = modelCopy([['  const t = Number(at) || 0, s = Math.min(p.total, Math.max(p.sent, Number(sent) || 0));\n', '  const t = Number(at) || 0, s = Math.min(p.total, Number(sent) || 0);\n']], 'the lower count taken');
  const sc9 = SCENES["a proxy's 504 page (no JSON)"], b9 = await bytesRun(UP, sc9, true), b9f = await bytesRun(UP, sc9, false), b9r = await bytesRun(LOWER, sc9, true);
  const two = await bytesRun(UP, SCENES['two chunks'], true);
  ok(b9.first > 0 && b9.rawBack && !b9.back && b9.last === b9.total && b9f.first === 0 && b9r.back,
    `⑨ two files (5 MB), the chunk's answer a 504 page, each file then sent again: the line at ${b9.first} % BEFORE the hub's answer; the sender's own count went back in the re-send (${b9.rawBack}), the line never (${!b9.back}), ending at the whole (${b9.last === b9.total}) — REDs: today's fetch: ${b9f.first} % until the answer; a model taking the lower count goes back (${b9r.back})`);
  ok(two.last === two.total && !two.back && two.raw[two.raw.length - 1] === two.total,
    `⑨ 41 files in two chunks: the last count the whole (${two.raw[two.raw.length - 1]} of ${two.total} bytes), never back`);

  console.log('⑩ the words in en, zh and ja');
  const esbuild = require('esbuild');
  const STUB = { name: 'build-version', setup(bd) { bd.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); bd.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  const PAGE = path.join(ROOT, 'page.mjs');
  await esbuild.build({ stdin: { contents: "export { uploadLineWords } from './src/lib/upload-line.js';", resolveDir: REPO, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: PAGE, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [STUB] });
  const W = {};
  for (const lang of ['en', 'zh', 'ja']) { globalThis.localStorage = { getItem: () => lang, setItem() { }, removeItem() { } }; W[lang] = (await import(pathToFileURL(PAGE).href + '?lang=' + lang)).uploadLineWords; }
  const base = { sent: 12.4 * MB, total: 33 * MB, speed: null, etaMs: null, stallMs: 0, filesDone: 3, files: 8, filesWord: 'answered' };
  const V = {
    sending: { ...base, phase: 'sending', pct: 37, speed: 1.8 * MB, etaMs: 10000 },
    sent: { ...base, phase: 'sending', pct: 37, speed: 1.8 * MB, etaMs: 10000, filesWord: 'sent' },
    stalled: { ...base, phase: 'stalled', pct: 37, stallMs: 12000, files: 1, filesDone: 0 },
    working: { ...base, phase: 'working-out', pct: 0, sent: 0, total: 5 * MB, files: 1, filesDone: 0 },
    writing: { ...base, phase: 'writing', pct: 100, sent: 33 * MB, files: 1, filesDone: 0 },
    done: { ...base, phase: 'done', pct: 100 },
  };
  const WANT = {
    en: { sending: ['3 of 8 files · 37% · 12.4 MB / 33.0 MB · 1.8 MB/s · about 10 sec left', '37% · 1.8 MB/s · about 10 sec left', '3 of 8 files · 12.4 MB / 33.0 MB'], sent: '3 of 8 files sent · 12.4 MB / 33.0 MB', stalled: '37% · no progress for 12 sec', working: '0% · working it out…', writing: ['33.0 MB / 33.0 MB · sent, being written…', 'sent, being written…'] },
    zh: { sending: ['3/8 个文件 · 37% · 12.4 MB / 33.0 MB · 1.8 MB/秒 · 约剩 10 秒', '37% · 1.8 MB/秒 · 约剩 10 秒', '3/8 个文件 · 12.4 MB / 33.0 MB'], sent: '已发送 3/8 个文件 · 12.4 MB / 33.0 MB', stalled: '37% · 已 12 秒 没有进展', working: '0% · 正在估算…', writing: ['33.0 MB / 33.0 MB · 已发送，正在写入…', '已发送，正在写入…'] },
    ja: { sending: ['8 件中 3 件 · 37% · 12.4 MB / 33.0 MB · 1.8 MB/秒 · 残り約 10 秒', '37% · 1.8 MB/秒 · 残り約 10 秒', '8 件中 3 件 · 12.4 MB / 33.0 MB'], sent: '8 件中 3 件を送信済み · 12.4 MB / 33.0 MB', stalled: '37% · 12 秒 進んでいません', working: '0% · 見積もり中…', writing: ['33.0 MB / 33.0 MB · 送信済み、書き込み中…', '送信済み、書き込み中…'] },
  };
  for (const lang of ['en', 'zh', 'ja']) {
    globalThis.localStorage = { getItem: () => lang, setItem() { }, removeItem() { } };
    const w = (k) => W[lang](V[k]), want = WANT[lang];
    const got = { sending: [w('sending').one, w('sending').l1, w('sending').l2], sent: w('sent').l2, stalled: w('stalled').l1, working: w('working').l1, writing: [w('writing').one, w('writing').l1], done: J(w('done')) };
    ok(J(got.sending) === J(want.sending) && got.sent === want.sent && got.stalled === want.stalled && got.working === want.working && J(got.writing) === J(want.writing) && got.done === J({ one: '', l1: '', l2: '' }),
      `⑩ ${lang}: one line «${got.sending[0]}» · two lines «${got.sending[1]}» / «${got.sending[2]}» · «${got.sent}» · «${got.stalled}» · «${got.working}» · «${got.writing[1]}» · ended: nothing`);
  }

  console.log('⑪ the page\'s own cookie and headers');
  const POST = fnText(U, 'export function postWithProgress(');
  ok(!/setRequestHeader|withCredentials/.test(POST) && /x\.open\('POST', url\);/.test(POST),
    '⑪ postWithProgress opens a same-origin POST and sets no header and no credential of its own (the page\'s cookie, Origin and Sec-Fetch-Site as fetch\'s)');

  console.log('⑫ the heavy suite\'s premises');
  const PREMISES = {
    'src/lib/chat-input.js': ['this._uploadToastEl', "'chat-upload-one'", "'chat-upload-two'", "'chat-upload-progress'", 'this._textarea', 'async uploadFiles('],
    'src/lib/file-explorer-uploads.js': ["'file-item file-uploading file-upload-batch'", "'file-upload-batch-one'", "'file-upload-batch-two'", "'upload-active-line'", '_triggerUpload(anchor) {', 'async _uploadFiles(fileList', 'this._activeUploads'],
    'src/lib/file-explorer.js': ['this._uploadBtn = btnUpload;'],
    'public/chat.css': ['.chat-upload-toast.chat-upload-progress { container-type: inline-size; }', '@container (max-width: 520px)'],
    'public/viewers.css': ['container-type: inline-size;', '@container (min-width: 460px)'],
    'scripts/test-upload-progress-chrome.mjs': ["kind === 'chat' ? (r.cw <= 520 ? 'two' : 'one') : (r.cw >= 460 ? 'one' : 'two')"],
  };
  const missing = Object.entries(PREMISES).flatMap(([f, xs]) => { const s = src(f); return xs.filter((x) => !s.includes(x)).map((x) => `${f}: ${x}`); });
  ok(missing.length === 0, `⑫ the ${Object.values(PREMISES).flat().length} names the heavy suite reads stand in the page's code and styles${missing.length ? ` — MISSING: ${missing.join(' · ')}` : ''}`);
} finally {
  delete globalThis.localStorage;
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
}
report();
