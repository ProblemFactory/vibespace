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
//   ⑦ a lower count never takes the line back, nor one past the whole; a percent is never 100 before every byte is sent — RED (a
//      model that takes the lower count): backwards
//   ⑧ r8019 (d) THE REPORTING SENDER ANSWERS AS fetch IN EVERY OUTCOME — landed; refused by name after a landed prefix (another
//      machine); a page that is no JSON (a proxy's 504); 413; a 5xx in JSON; a cut mid-chunk, then the files standing (`there`); the
//      page in the background mid-chunk; one file cut; two chunks; a 302 — the same requests, the same {uploaded, failed, there};
//      a network failure in THE TREE's coded sentence where fetch says each browser's own words (主开发 r8047 (6)) — REDs: a cut
//      answered as a status-0 reply («HTTP 0»), the «ok» range widened to < 400 (r8047 (7): the 302 taken as landed)
//   ⑨ the bytes: the line moves BEFORE the hub's answer and ends at the whole; the per-file fallback's RE-SEND is shown as one
//      (r8047 (1)): the line goes back once, to the bytes answered for, and counts the re-send — never «sent, being written…» while
//      its bytes go out — REDs: today's fetch (the line at 0 % until the answer), the re-send's mark cut
//   ⑩ the words in en, zh and ja through the page's own bundle: one line and the two lines, files answered or «sent», the stall,
//      «working it out…», «sent, being written…», nothing once ended; r15592: after «8 of 8 files sent» the tail is «being written…»
//      alone — RED (the release's one tail): «sent» twice in one line
//   ⑪ (a pin) the reporting sender sets no header and no credential of its own: a same-origin request carries the page's cookie
//      and Origin as fetch's does (the browser's own requests are read in the heavy test-upload-progress-chrome)
//   ⑫ (r7403 (2), the heavy suite's fast twin) every name test-upload-progress-chrome reads stands in the page's code — the chat line's
//      box and its rows' two forms, the explorer's line row and the popover's lines, the calls it makes, the widths its form judge
//      names — and both callers hand their tick their window's own signal
//   ⑬ r8047 (1) THE EXPLORER's SALVAGE WIRING, its own text run over the real sender and model: after a first multipart that sent
//      every byte and was refused, the line goes back to the files answered for («sending again», never «sent, being written…»),
//      counts the re-sent bytes, then the files the hub answers for; its line ends once — a RED for each of its lines (the re-send
//      cut, the bytes not handed, the files not counted, the end not said, the files' word left «sent», the base miscounted)
//   ⑭ r8047 (2) TWO UPLOADS AT ONCE IN ONE CHAT WINDOW: a row each (chat-input.js's own text over a stand-in document): one batch's
//      refusal is never covered by the other's line, a batch's late tick never draws over its end words, a row ends by itself —
//      RED (one row for every batch, the release's one box): the refusal written over; r8059 (B) a failure's words stand 10 s or until
//      a tap, done words 3 s — RED (the release's 3 s for a failure)
//   ⑮ r8047 (3) a line's tick stops at its window's close (lineTicker over the window's abort signal) — RED (the signal not bound)
//   ⑯ r8047 (4) a batch of only empty files: «sent, being written…» at once, never «0 B / 0 B» or «no progress» — RED (the release's
//      rule): «no progress» at 6 s
//   ⑰ r8047 (5) the explorer's line row stays (dimmed) until the listing is drawn again — RED (removed at the answer)
//   ⑲ 主开发 r8078 / r8090 THE TOASTS' PLACE: the upload's line box is named in the tree's own placement lists (the phone's composer
//      top, the desktop's avoid list), and the chat input asks the placement again as its rows change and at its window's close
//      (chat-input.js's own row methods, a spy for the ask) — RED (the window's close not bound): the stack is not asked again
//   ⑱ r8059 (A) «COULDN'T BE READ» STAYS TRUE, told apart BY A FACT (the page's read of the file's first byte after a single file's
//      send got no answer): a file this device cannot read says the file's own sentence («couldn't be read»), a lost connection the
//      connection's — the real sender's text over a stand-in file whose read rejects — REDs: the read cut (the unreadable file said as
//      a lost connection), a read that always fails (a lost connection said as the file's fault)
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it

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
  ok(JSON.stringify(UP.fileSentBytes(sizes, 3.5 * MB)) === JSON.stringify([MB, 2 * MB, 0.5 * MB, 0]) && JSON.stringify(UP.fileSentBytes(sizes, 20 * MB)) === JSON.stringify(sizes) && UP.filesSentOf(sizes, 3.5 * MB) === 2 && UP.filesSentOf(sizes, 3 * MB) === 2 && UP.filesSentOf(sizes, 0) === 0 && UP.filesSentOf(sizes, 10 * MB) === 4 && UP.filesSentOf([0, 5], 0) === 1
    && v5a.filesDone === 3 && v5b.filesDone === 4 && v5b.files === 4 && v5b.total === 10 * MB && v5b.filesWord === 'sent' && UP.startProgress({ filesWord: 'other' }).filesWord === 'answered',
    `⑤ (r8078 (B): each file's own bytes ${JSON.stringify(UP.fileSentBytes(sizes, 3.5 * MB).map((x) => x / MB))} MB) four files of 1–4 MB, 3.5 MB sent: ${UP.filesSentOf(sizes, 3.5 * MB)} sent whole; the files done never fewer (3 then 1 → ${v5a.filesDone}), never past the batch (${v5b.filesDone} of ${v5b.files}); the whole batch's size ${v5b.total / MB} MB`);

  console.log('⑥ all sent, no answer');
  const WRITING_LINE = "  if (p.sent >= p.total) return { ...base, phase: 'writing', pct: 100, goingOn: p.goingOn || null };   // r8424 (2): a reload that found the whole file says so   // every byte sent (a batch of only empty files: at once, r8047 (4))\n";
  const NO_WRITING = modelCopy([[WRITING_LINE, '']], 'its phase cut');
  const w6 = run(UP, { total: 5 * MB, samples: steady(MB, 5000), now: 5200 }).v, r6 = run(NO_WRITING, { total: 5 * MB, samples: steady(MB, 5000), now: 5200 }).v;
  ok(w6.phase === 'writing' && w6.etaMs === null && w6.speed === null && r6.pct === 100 && r6.etaMs > 0,
    `⑥ every byte sent at 5 s, no answer at 5.2 s: «${w6.phase}», no time left — RED (its phase cut): ${r6.pct} % beside «about ${r6.etaMs / 1000} s left»`);

  console.log('⑦ the bytes never go back');
  const p7 = UP.startProgress({ totalBytes: 10 * MB, totalFiles: 1, at: 0 });
  UP.record(p7, 100, 5 * MB); UP.record(p7, 200, 3 * MB); const s7a = p7.sent; UP.record(p7, 300, 9.96 * MB); const v7a = UP.view(p7, 300); UP.record(p7, 400, 50 * MB); const v7b = UP.view(p7, 400);
  const LOWER = modelCopy([['  const t = Number(at) || 0, s = Math.min(p.total, Math.max(p.sent, Number(sent) || 0));\n', '  const t = Number(at) || 0, s = Math.min(p.total, Number(sent) || 0);\n']], 'the lower count taken');
  const p7r = LOWER.startProgress({ totalBytes: 10 * MB, totalFiles: 1, at: 0 }); LOWER.record(p7r, 100, 5 * MB); LOWER.record(p7r, 200, 3 * MB);
  ok(s7a === 5 * MB && v7a.pct === 99 && v7a.phase !== 'writing' && v7b.sent === 10 * MB && v7b.pct === 100 && v7b.phase === 'writing' && p7r.sent === 3 * MB,
    `⑦ 5 MB then a lower 3 MB: ${s7a / MB} MB stands; 99.6 %: ${v7a.pct} % (never 100 before every byte); a count past the whole: ${v7b.sent / MB} MB, «${v7b.phase}» — RED (a model that takes the lower count): ${p7r.sent / MB} MB`);

  // THE SENDER: its own text from src/lib/utils.js, run in a vm over a stand-in hub (the requests read, the answers in the real shapes)
  const U = src('src/lib/utils.js');
  const fnText = (text, head) => { const a = text.indexOf(head), z = text.indexOf('\n}\n', a); if (a < 0 || z < 0) throw new Error(`not found: ${head}`); return text.slice(a, z + 2).replace(/^export (async )?function/, (m, x) => `${x || ''}function`); };
  const nameLine = (U.match(/^const _uploadName = .*$/m) || [''])[0];
  const noAnswerLine = (U.match(/^export const UPLOAD_NO_ANSWER = .*$/m) || [''])[0].replace(/^export /, '');
  const FILE_WORDS = (/^  const UNREADABLE = '([^'\\]*)';/m.exec(U) || [])[1];   // inside uploadFilesBatched: its own text holds the read and the words
  const CUT_WORDS = (/^const UPLOAD_NO_ANSWER = '([^'\\]*)';/.exec(noAnswerLine) || [])[1];   // the tree's own sentence, as the file spells it
  const SENDER = [nameLine, noAnswerLine, fnText(U, 'export function postWithProgress('), fnText(U, 'export async function uploadFilesBatched(')].join('\n');
  const ZERO_REPLY = anchored(SENDER, "    x.onerror = () => reject(Object.assign(new TypeError(UPLOAD_NO_ANSWER), { code: 'upload_no_answer' }));\n", '    x.onerror = () => resolve({ ok: false, status: 0, json: async () => ({}) });\n', 'a cut answered as a status-0 reply');
  const WIDE_OK = anchored(SENDER, 'x.onload = () => resolve({ ok: x.status >= 200 && x.status < 300,', 'x.onload = () => resolve({ ok: x.status >= 200 && x.status < 400,', 'the ok range widened');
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
    'a 302 answer': scene([['a.txt', MB], ['b.txt', MB]], () => ({ status: 302, body: '<html><body>Moved</body></html>', type: 'text/html' })),
  };
  // a network failure's row, said apart: fetch's is the browser's own words, the reporting sender's the tree's coded sentence (r8047 (6))
  const cutRow = (f) => (f && ((f.error === 'Failed to fetch' && !f.code) || (f.code === 'upload_no_answer' && f.error === CUT_WORDS)) ? { name: f.name, cut: true } : f);
  const norm = (s) => { const r = JSON.parse(s); return J({ uploaded: r.uploaded, failed: (r.failed || []).map(cutRow), there: (r.there || []).map(cutRow) }); };

  console.log('⑧ the reporting sender answers as fetch in every outcome');
  const same = [], redDiff = [], wideDiff = [];
  for (const [name, sc] of Object.entries(SCENES)) {
    const f = await send(SENDER, sc), x = await send(SENDER, sc, { post: true, onBytes: () => { } }), z = await send(ZERO_REPLY, sc, { post: true }), wd = await send(WIDE_OK, sc, { post: true });
    same.push(`${name}: ${norm(f.r) === norm(x.r) && f.reqs === x.reqs ? 'the same' : `DIFFERS — fetch ${f.r} / reqs ${f.reqs} · post ${x.r} / reqs ${x.reqs}`}`);
    if (norm(z.r) !== norm(f.r)) redDiff.push(`${name}: ${z.r}`);
    if (norm(wd.r) !== norm(f.r)) wideDiff.push(`${name}: ${wd.r}`);
    if (name === 'one file cut') {
      const ff = JSON.parse(f.r).failed[0] || {}, xf = JSON.parse(x.r).failed[0] || {};
      ok(ff.error === 'Failed to fetch' && xf.code === 'upload_no_answer' && xf.error === CUT_WORDS && !/fetch/i.test(xf.error),
        `⑧ one file cut: fetch says the browser's own «${ff.error}»; the reporting sender the tree's coded sentence (${xf.code}) «${xf.error}», worded by fsErrorText (⑩)`);
    }
  }
  ok(same.every((l) => / the same$/.test(l)) && redDiff.length === 1 && /one file cut: .*HTTP 0/.test(redDiff[0]) && wideDiff.length === 1 && /^a 302 answer: /.test(wideDiff[0]),
    `⑧ ${same.length} outcomes, each through fetch and through the reporting sender — ${same.join(' · ')} — REDs: a cut answered as a status-0 reply: ${redDiff.join(' · ') || 'no difference'}; the «ok» range widened to < 400: ${wideDiff.join(' · ') || 'no difference'}`);

  console.log('⑨ the bytes');
  // the caller's own wiring (chat-input.js): a report marked AGAIN starts a re-send, every other one is a sample
  const bytesRun = async (code, sc, post) => {
    const total = sc.files.reduce((s, f) => s + f.size, 0), p = UP.startProgress({ totalBytes: total, totalFiles: sc.files.length, at: 0 });
    let clock = 0, first = null, againAt = -1; const raw = [], seen = [], views = [];
    await send(code, sc, { post, onBytes: (s, again) => { clock += 100; if (again) { UP.resend(p, clock, s); againAt = views.length; } else UP.record(p, clock, s); raw.push(s); seen.push(p.sent); views.push(UP.view(p, clock)); }, probe: () => { if (first == null) first = UP.view(p, clock).pct; } });
    const backs = seen.filter((v, i) => i && v < seen[i - 1]).length;
    // «sent, being written…» said while the sender's own count is still below the whole: the re-send hidden
    const hidden = views.filter((v, i) => raw[i] < total && v.phase === 'writing').length;
    return { total, raw, seen, views, first, againAt, backs, hidden, last: seen[seen.length - 1], rawBack: raw.some((v, i) => i && v < raw[i - 1]) };
  };
  const NO_AGAIN = anchored(SENDER, "          if (onBytes && !resent) { resent = true; onBytes(answeredBytes, true); }", '', "the re-send's mark cut");
  const sc9 = SCENES["a proxy's 504 page (no JSON)"], b9 = await bytesRun(SENDER, sc9, true), b9f = await bytesRun(SENDER, sc9, false), b9r = await bytesRun(NO_AGAIN, sc9, true);
  const two = await bytesRun(SENDER, SCENES['two chunks'], true);
  const at9 = b9.views[b9.againAt] || {};
  ok(b9.first > 0 && b9.rawBack && b9.againAt > 0 && b9.backs === 1 && at9.again === true && at9.phase !== 'writing' && b9.hidden === 0 && b9.last === b9.total && b9f.first === 0 && b9r.hidden > 0,
    `⑨ two files (5 MB), every byte sent, the answer a 504 page, each file then sent again: the line at ${b9.first} % BEFORE the hub's answer; at the re-send it goes back ONCE (${b9.backs}) to the bytes answered for, «${at9.phase}», marked again (${at9.again}); never «sent, being written…» while the re-sent bytes go out (${b9.hidden} views); ending at the whole (${b9.last === b9.total}) — REDs: today's fetch: ${b9f.first} % until the answer; the re-send's mark cut: «sent, being written…» in ${b9r.hidden} views of the re-send`);
  ok(two.last === two.total && two.backs === 0 && two.againAt === -1 && two.raw[two.raw.length - 1] === two.total,
    `⑨ 41 files in two chunks, nothing re-sent: the last count the whole (${two.raw[two.raw.length - 1]} of ${two.total} bytes), never back`);

  console.log('⑩ the words in en, zh and ja');
  const esbuild = require('esbuild');
  const STUB = { name: 'build-version', setup(bd) { bd.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); bd.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  const PAGE = path.join(ROOT, 'page.mjs');
  const PAGE_EXPORTS = "export { uploadLineWords, lineTicker } from './src/lib/upload-line.js'; export { fsErrorText } from './src/lib/file-explorer-ops.js'; export { uploadOutcomeWords } from './src/lib/refusal-doors.js'; export { t } from './src/lib/i18n.js';";
  await esbuild.build({ stdin: { contents: PAGE_EXPORTS, resolveDir: REPO, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: PAGE, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [STUB] });
  const W = {}, PM = {};
  // r15592's RED: the release's one tail, in a copy of the line
  const TWICE = { name: 'twice', setup(bd) { bd.onLoad({ filter: /[\\/]upload-line\.js$/ }, () => ({ contents: anchored(src('src/lib/upload-line.js'), "v.files > 1 && v.filesWord === 'sent' ? t('being written…') : t('sent, being written…')", "t('sent, being written…')", 'the tail that says it twice'), loader: 'js' })); } };
  const PAGE_RED = path.join(ROOT, 'page-red.mjs'), WRED = {};
  await esbuild.build({ stdin: { contents: "export { uploadLineWords } from './src/lib/upload-line.js';", resolveDir: REPO, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: PAGE_RED, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [STUB, TWICE] });
  for (const lang of ['en', 'zh', 'ja']) { globalThis.localStorage = { getItem: () => lang, setItem() { }, removeItem() { } }; PM[lang] = await import(pathToFileURL(PAGE).href + '?lang=' + lang); W[lang] = PM[lang].uploadLineWords; WRED[lang] = (await import(pathToFileURL(PAGE_RED).href + '?lang=' + lang)).uploadLineWords; }
  const base = { sent: 12.4 * MB, total: 33 * MB, speed: null, etaMs: null, stallMs: 0, filesDone: 3, files: 8, filesWord: 'answered' };
  const V = {
    sending: { ...base, phase: 'sending', pct: 37, speed: 1.8 * MB, etaMs: 10000 },
    sent: { ...base, phase: 'sending', pct: 37, speed: 1.8 * MB, etaMs: 10000, filesWord: 'sent' },
    stalled: { ...base, phase: 'stalled', pct: 37, stallMs: 12000, files: 1, filesDone: 0 },
    working: { ...base, phase: 'working-out', pct: 0, sent: 0, total: 5 * MB, files: 1, filesDone: 0 },
    writing: { ...base, phase: 'writing', pct: 100, sent: 33 * MB, files: 1, filesDone: 0 },
    done: { ...base, phase: 'done', pct: 100 },
    again: { ...base, phase: 'sending', pct: 37, speed: 1.8 * MB, etaMs: 10000, again: true },
    empty: { ...base, phase: 'writing', pct: 100, sent: 0, total: 0, files: 3, filesDone: 0 },
    allSent: { ...base, phase: 'writing', pct: 100, sent: 33 * MB, filesDone: 8, filesWord: 'sent' }, // r15592: the one request of several small files, its answer not come
    allAnswered: { ...base, phase: 'writing', pct: 100, sent: 33 * MB, filesDone: 7 },
  };
  const WANT2 = {
    en: { again: 'sending again · 37% · 1.8 MB/s · about 10 sec left', empty: '0 of 3 files · sent, being written…', cut: CUT_WORDS, allSent: ['8 of 8 files sent · 33.0 MB / 33.0 MB · being written…', 'being written…', '8 of 8 files sent · 33.0 MB / 33.0 MB'], twice: '8 of 8 files sent · 33.0 MB / 33.0 MB · sent, being written…', answered: '7 of 8 files · 33.0 MB / 33.0 MB · sent, being written…' },
    zh: { again: '重新发送中 · 37% · 1.8 MB/秒 · 约剩 10 秒', empty: '0/3 个文件 · 已发送，正在写入…', cut: zhSays('the connection ended before the hub answered — the file may not have arrived; upload it again'), allSent: ['已发送 8/8 个文件 · 33.0 MB / 33.0 MB · 正在写入…', '正在写入…', '已发送 8/8 个文件 · 33.0 MB / 33.0 MB'], twice: '已发送 8/8 个文件 · 33.0 MB / 33.0 MB · 已发送，正在写入…', answered: '7/8 个文件 · 33.0 MB / 33.0 MB · 已发送，正在写入…' },
    ja: { again: '再送信中 · 37% · 1.8 MB/秒 · 残り約 10 秒', empty: '3 件中 0 件 · 送信済み、書き込み中…', cut: 'ハブが応答する前に接続が切れました — ファイルは届いていない可能性があります。もう一度アップロードしてください', allSent: ['8 件中 8 件を送信済み · 33.0 MB / 33.0 MB · 書き込み中…', '書き込み中…', '8 件中 8 件を送信済み · 33.0 MB / 33.0 MB'], twice: '8 件中 8 件を送信済み · 33.0 MB / 33.0 MB · 送信済み、書き込み中…', answered: '8 件中 7 件 · 33.0 MB / 33.0 MB · 送信済み、書き込み中…' },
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
    // r8047: a re-send said as one; a batch of only empty files; a network failure in the tree's own sentence, never a browser's
    const w2 = WANT2[lang], cutSaid = PM[lang].uploadOutcomeWords([], [{ name: 'one.bin', error: CUT_WORDS, code: 'upload_no_answer' }], { t: PM[lang].t, fsErrorText: PM[lang].fsErrorText });
    ok(w('again').l1 === w2.again && w('empty').one === w2.empty && !/0 B/.test(w('empty').one) && String(cutSaid).includes(w2.cut) && !/fetch|NetworkError|Load failed/.test(String(cutSaid)),
      `⑩ ${lang} (r8047): «${w('again').l1}» · «${w('empty').one}» · a cut said «${cutSaid}»`);
    // r15592: several files in ONE request, all sent, the hub still writing — the files' word says «sent», so the tail does not say it again; where
    // the count is of files the hub ANSWERED for, or one file goes alone, the tail is the only one that says it
    const s = w('allSent'), red = WRED[lang](V.allSent).one;
    ok(J([s.one, s.l1, s.l2]) === J(w2.allSent) && w('allAnswered').one === w2.answered && red === w2.twice,
      `⑩ ${lang} (r15592): several files in one request, all sent: «${s.one}» · on two lines «${s.l1}» / «${s.l2}» · by the hub's answers «${w('allAnswered').one}» — RED (the release's words): «${red}»`);
  }

  // r8127 (3a): the tree's ONE size formatter (src/lib/utils.js formatSize) says a size that rounds to 1024.0 of a unit in the next
  const fmtOf = (text) => vm.runInNewContext(`${text.replace(/^export function/, 'function')}\nformatSize`);   // (the line ends with a comment)
  const FMT = (U.match(/^export function formatSize\(b\) \{.*$/m) || [''])[0], FMT_RELEASE = anchored(FMT, "const kb = (b/1024).toFixed(1); if(b<1048576 && Number(kb) < 1024) return kb+' KB';", "if(b<1048576) return (b/1024).toFixed(1)+' KB';", "the release's formatter");   // stale-pins: kept — the release's formatter is this RED copy's replacement, never an anchor
  const f10 = fmtOf(FMT), f10r = fmtOf(FMT_RELEASE), sizes10 = [1023, 1047000, 1048560, 1048575, 1048576, 2097140];
  ok(J(sizes10.map(f10)) === J(['1023 B', '1022.5 KB', '1.0 MB', '1.0 MB', '1.0 MB', '2.0 MB']) && f10r(1048560) === '1024.0 KB',
    `⑩ the size formatter: ${J(sizes10.map(f10))} — RED (the release's): ${f10r(1048560)} for 1 048 560 bytes (the stall's picture)`);

  console.log('⑪ the page\'s own cookie and headers');
  const POST = fnText(U, 'export function postWithProgress(');
  ok(!/setRequestHeader|withCredentials/.test(POST) && /x\.open\('POST', url\);/.test(POST),
    '⑪ postWithProgress opens a same-origin POST and sets no header and no credential of its own (the page\'s cookie, Origin and Sec-Fetch-Site as fetch\'s)');

  console.log('⑫ the heavy suite\'s premises');
  const PREMISES = {
    'src/lib/chat-input.js': ['this._uploadToastEl', "'chat-upload-one'", "'chat-upload-two'", "'chat-upload-progress'", "'chat-upload-row chat-upload-row-line'", "' chat-upload-row-error'", 'this._textarea', 'async uploadFiles(', 'placeToastsSoon();', 'if (this._uploadToastEl) placeToastsSoon();',
      'const stopTick = lineTicker(drawLine, this._getWindowSignal ? this._getWindowSignal() : null);'],
    'src/lib/chat-view.js': ['getWindowSignal: () => this.winInfo?._listenerCtl?.signal || null,'],
    'src/lib/file-explorer-uploads.js': ["'file-item file-uploading file-upload-batch'", "'file-upload-batch-one'", "'file-upload-batch-two'", "'upload-active-line'", '_triggerUpload(anchor) {', 'async _uploadFiles(fileList', 'this._activeUploads',
      'upload.stopTick = lineTicker(() => this._paintUploadLine(upload), this.winInfo && this.winInfo._listenerCtl ? this.winInfo._listenerCtl.signal : null);', "if (upload.prog && upload.status === 'uploading' && !upload.lineEnded) {",
      "'upload-active-fill'", 'upload.popRef = { l1: pl1, l2: pl2, fill };', 'this._paintFileRows(upload);'],
    'src/lib/file-explorer.js': ['this._uploadBtn = btnUpload;'],
    'public/chat.css': ['.chat-upload-toast { container-type: inline-size; }', '@container (max-width: 520px)'],
    'public/viewers.css': ['container-type: inline-size;', '@container (min-width: 460px)'],
    'scripts/test-upload-progress-chrome.mjs': ["kind === 'chat' ? (r.cw <= 520 ? 'two' : 'one') : (r.cw >= 460 ? 'one' : 'two')"],
  };
  const missing = Object.entries(PREMISES).flatMap(([f, xs]) => { const s = src(f); return xs.filter((x) => !s.includes(x)).map((x) => `${f}: ${x}`); });
  ok(missing.length === 0, `⑫ the ${Object.values(PREMISES).flat().length} names the heavy suite reads, and both callers' ticks on their window's signal, stand in the page's code and styles${missing.length ? ` — MISSING: ${missing.join(' · ')}` : ''}`);

  console.log('⑬ the explorer\'s salvage wiring (r8047 (1))');
  // its own text (xhr.onerror in src/lib/file-explorer-uploads.js), run over the REAL sender (uploadFilesBatched + postWithProgress over
  // the stand-in XMLHttpRequest), the REAL model and the REAL retry arithmetic; `this` a stand-in explorer that reads the line it paints
  const EXU_SRC = src('src/lib/file-explorer-uploads.js');
  const h0 = EXU_SRC.indexOf('    xhr.onerror = async () => {'), h1 = EXU_SRC.indexOf('\n    };\n\n    xhr.onabort', h0);
  if (h0 < 0 || h1 < 0) throw new Error('the salvage handler is not where it was');
  const SALVAGE = EXU_SRC.slice(h0, h1 + 7);
  const PLAN = require(path.join(REPO, 'src/upload-plan.js'));
  const salvageRun = async (text) => {
    const files = filesOf([['a.txt', 2 * MB], ['b.txt', MB], ['c.txt', 3 * MB]]), names = files.map((f) => f.name), total = 6 * MB;
    const sc = scene([['a.txt', 2 * MB], ['b.txt', MB], ['c.txt', 3 * MB]], (q) => landed(q.names));
    let clock = 0; const log = { reqs: [], headers: 0 }, paints = [], ends = [];
    const upload = { prog: UP.startProgress({ totalBytes: total, totalFiles: 3, at: 0, filesWord: 'sent' }), sizes: files.map((f) => f.size), domRefs: new Map(), status: 'uploading' };
    UP.record(upload.prog, 1000, total); UP.filesDone(upload.prog, 3);   // the first multipart sent every byte, every file — then the hub refused at b.txt
    upload.retry = PLAN.retryAfter(3, { success: false, error: '«b.txt» stands', code: 'upload_target_stands', params: { name: 'b.txt' }, landed: [{ name: 'a.txt', path: '/d/a.txt', size: 2 * MB }], landedOf: 3 }, names);
    const EX = { _paintUploadLine: (u) => paints.push({ ...UP.view(u.prog, clock), filesWord: u.prog.filesWord }), _endUploadLine: () => ends.push(paints.length), _saveUploadHistory() { }, _updateUploadRing() { }, refresh() { }, _renderItems() { }, _activeUploads: new Map(), currentPath: '/d' };
    const ctx = vm.createContext({ XMLHttpRequest: xhrClass(sc, log), FormData, performance: { now: () => (clock += 50) }, metric: () => { }, console, upload, files, names, isFolder: false, destDir: '/d', host: '', overwrite: false, uploadId: 'u1',
      retryAfter: PLAN.retryAfter, listNames: PLAN.listNames, recordUploadBytes: UP.record, resendUploadBytes: UP.resend, uploadFilesDone: UP.filesDone, t: (k, q) => k.replace(/\{(\w+)\}/g, (_, x) => (q && q[x] != null ? q[x] : `{${x}}`)), showToast: () => { }, fsErrorText: (d) => d.error, setTimeout: () => 0 });
    vm.runInContext(SENDER, ctx);
    const handler = vm.runInContext(`(function () { const xhr = {}; ${text}\n return xhr.onerror; })`, ctx).call(EX);
    await handler();
    const first = paints[0] || {}, last = paints[paints.length - 1] || {};
    const rises = paints.some((v) => v.sent > 3 * MB && v.sent < total);
    return { first, last, rises, ends, paints: paints.length, files: upload.prog.filesDone, word: upload.prog.filesWord, reqs: log.reqs.map((q) => q.names.join()) };
  };
  const s13 = await salvageRun(SALVAGE);
  const S_REDS = {
    'the re-send cut': ['      resendUploadBytes(upload.prog, performance.now(), before, plan.from); this._paintUploadLine(upload);', ''],
    'the bytes not handed': [' onBytes: (sent) => { recordUploadBytes(upload.prog, performance.now(), before + sent); this._paintUploadLine(upload); },', ''],
    'the files not counted': [' uploadFilesDone(upload.prog, plan.from + d); this._paintUploadLine(upload);', ''],
    'the end not said': ["      this._endUploadLine(upload);\n      // B-1db4 (its reads' S)", "      // B-1db4 (its reads' S)"],
    "the files' word left «sent»": ["      upload.prog.filesWord = 'answered';\n", ''],
    'the base miscounted': ['const before = upload.sizes.slice(0, plan.from)', 'const before = upload.sizes.slice(0, 0)'],
  };
  const okSalvage = (r) => r.first.phase !== 'writing' && r.first.again === true && r.first.sent === 3 * MB && r.first.filesDone === 2 && r.rises && r.files === 3 && r.word === 'answered' && r.ends.length === 1 && r.ends[0] === r.paints && J(r.reqs) === J(['c.txt']);
  const sReds = []; for (const [label, [a, b]] of Object.entries(S_REDS)) { const r = await salvageRun(anchored(SALVAGE, a, b, label)); sReds.push(`${label}: ${okSalvage(r) ? 'STILL GREEN' : 'red'}`); }
  ok(okSalvage(s13) && sReds.every((x) => / red$/.test(x)),
    `⑬ a first multipart that sent all 6 MB, then refused at b.txt (a.txt landed): the salvage sends c.txt alone (${J(s13.reqs)}); its first paint «${s13.first.phase}», marked again (${s13.first.again}), back to ${s13.first.sent / MB} MB and ${s13.first.filesDone} files answered for; the re-sent bytes counted (${s13.rises}); ${s13.files} files «${s13.word}» at the end; the line ended once, after its last paint (${J(s13.ends)} of ${s13.paints}) — REDs, one a line: ${sReds.join(' · ')}`);

  console.log('⑭ two uploads at once in one chat window (r8047 (2))');
  // chat-input.js's own row methods, over a stand-in document; the timers are the leg's (a row's 3 s, run by hand)
  const CI_SRC = src('src/lib/chat-input.js');
  const c0 = CI_SRC.indexOf('  _uploadToastBox() {'), c1 = CI_SRC.indexOf('  _uploadToast(msg, isError) {', c0), c2 = CI_SRC.indexOf('\n  }\n', c1);
  if (c0 < 0 || c1 < 0 || c2 < 0) throw new Error('the chat line\'s row methods are not where they were');
  const ROWS = CI_SRC.slice(c0, c2 + 4);
  class FakeNode {
    constructor(tag) { this.tagName = tag; this.children = []; this.parentNode = null; this._cls = new Set(); this._text = ''; const self = this;
      this.classList = { add: (...c) => c.forEach((x) => self._cls.add(x)), remove: (...c) => c.forEach((x) => self._cls.delete(x)), contains: (c) => self._cls.has(c), toggle: (c, f) => { const on = f === undefined ? !self._cls.has(c) : !!f; if (on) self._cls.add(c); else self._cls.delete(c); return on; } }; }
    get className() { return [...this._cls].join(' '); }
    set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get textContent() { return this.children.length ? this.children.map((c) => c.textContent).join('') : this._text; }
    set textContent(v) { for (const c of this.children) c.parentNode = null; this.children = []; this._text = String(v); }
    get firstChild() { return this.children[0] || null; }
    appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); this._text = ''; return c; }
    append(...cs) { for (const c of cs) this.appendChild(c); }
    replaceChildren(...cs) { for (const c of this.children) c.parentNode = null; this.children = []; this._text = ''; for (const c of cs) this.appendChild(c); }
    remove() { if (this.parentNode) { this.parentNode.children = this.parentNode.children.filter((c) => c !== this); this.parentNode = null; } }
  }
  const ERROR_MS = Number((/^const UPLOAD_ERROR_MS = (\d+);/m.exec(CI_SRC) || [])[1]);
  const rowsRun = (text) => {
    const timers = [];
    const ctx = vm.createContext({ document: { createElement: (tag) => new FakeNode(tag) }, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, uploadLineWords: (v) => ({ one: v.one, l1: '', l2: '' }), UPLOAD_ERROR_MS: ERROR_MS, placeToastsSoon: () => { } });   // the toasts' place is ⑲'s and the chrome suite's ⑪   // a row's text = its one form (the two-line form left empty)
    const CI = vm.runInContext(`(class { ${text} })`, ctx);
    const ci = Object.create(CI.prototype); ci._element = new FakeNode('div');
    const box = () => ci._uploadToastEl, rows = () => box().children.map((r) => ({ text: r.textContent, err: r.classList.contains('chat-upload-row-error'), line: r.classList.contains('chat-upload-row-line') }));
    const A = {}, B = {}, out = {};
    ci._uploadLine({ one: 'A 10%' }, A); ci._uploadLine({ one: 'B 5%' }, B); out.two = rows();
    ci._uploadEnd(A, 'A: not uploaded — no space', true);
    ci._uploadLine({ one: 'A 99%' }, A);   // a late tick of the batch that ended
    ci._uploadLine({ one: 'B 50%' }, B); out.after = rows(); out.boxErr = box().classList.contains('chat-upload-toast-error'); out.shown = !box().classList.contains('hidden');
    out.errMs = timers.map((x) => x.ms);   // r8059 (B): a failure's words stand ERROR_MS
    if (A.row && typeof A.row.onclick === 'function') A.row.onclick(); out.tapped = rows();   // a tap on them takes them away at once
    for (const x of timers.splice(0)) x.fn(); out.gone = rows();
    ci._uploadEnd(B, 'B: uploaded, its words', false); out.doneMs = timers.map((x) => x.ms);
    for (const x of timers.splice(0)) x.fn(); out.hidden = box().classList.contains('hidden');
    ci._uploadToast('no working folder', true); out.msg = rows(); out.msgMs = timers.map((x) => x.ms); out.msgBoxErr = box().classList.contains('chat-upload-toast-error'); for (const x of timers.splice(0)) x.fn(); out.msgGone = box().classList.contains('hidden');
    return out;
  };
  const r14 = rowsRun(ROWS), r14r = rowsRun(anchored(ROWS, '    if (batch.row && batch.row.parentNode === el) return batch.row;\n', '    if (el.firstChild) return el.firstChild;\n', 'one row for every batch'));
  const refusalStands = (o) => o.after.some((r) => r.err && r.text === 'A: not uploaded — no space') && o.after.some((r) => r.line && r.text === 'B 50%');
  const r14t = rowsRun(anchored(ROWS, 'setTimeout(leave, isError ? UPLOAD_ERROR_MS : 3000);', 'setTimeout(leave, 3000);', "the release's 3 s for a failure"));
  ok(J(r14.two.map((r) => r.text)) === J(['A 10%', 'B 5%']) && refusalStands(r14) && r14.after.length === 2 && !r14.boxErr && r14.msgBoxErr && r14.shown && ERROR_MS === 10000 && J(r14.errMs) === J([ERROR_MS])
    && J(r14.tapped.map((r) => r.text)) === J(['B 50%']) && J(r14.gone.map((r) => r.text)) === J(['B 50%']) && J(r14.doneMs) === J([3000]) && r14.hidden && r14.msg.length === 1 && r14.msg[0].err && J(r14.msgMs) === J([ERROR_MS]) && r14.msgGone
    && !refusalStands(r14r) && J(r14t.errMs) === J([3000]),
    `⑭ A and B at once: a row each (${J(r14.two.map((r) => r.text))}); A refused: its words stay in its own row (the box's error border only when nothing runs: ${!r14.boxErr && r14.msgBoxErr}) while B's line moves on and A's late tick draws nothing (${J(r14.after.map((r) => r.text))}); a failure's words stand ${r14.errMs} ms or until a tap (after the tap: ${J(r14.tapped.map((r) => r.text))}), done words ${r14.doneMs} ms; B's end empties the box (hidden ${r14.hidden}); a message of its own is a row of its own — REDs: one row for every batch (the release's one box): ${J(r14r.after.map((r) => r.text))}; the release's 3 s for a failure: ${r14t.errMs} ms`);

  console.log('⑮ a line\'s tick stops at its window\'s close (r8047 (3))');
  const tickRun = async (lt) => {
    const live = new Set(); let clears = 0;
    const si = (fn, ms) => { const h = { fn, ms }; live.add(h); return h; }, ci2 = (h) => { clears++; live.delete(h); };
    const ac = new AbortController(); const stop = lt(() => { }, ac.signal, { setInterval: si, clearInterval: ci2 });
    const every = [...live][0] && [...live][0].ms;
    ac.abort(); const afterClose = live.size; stop(); const clearsAfter = clears;
    const ac2 = new AbortController(); ac2.abort(); lt(() => { }, ac2.signal, { setInterval: si, clearInterval: ci2 }); const preAborted = live.size;
    const s3 = lt(() => { }, null, { setInterval: si, clearInterval: ci2 }); const noSignal = live.size; s3();
    return { every, afterClose, clearsAfter, preAborted, noSignal, end: live.size };
  };
  const UL = src('src/lib/upload-line.js');
  const TICK_FREE = anchored(UL, "  if (signal) { if (signal.aborted) stop(); else signal.addEventListener('abort', stop, { once: true }); }\n", '', 'the signal not bound');
  const PAGE_R = path.join(ROOT, 'page-tick-free.mjs');
  await esbuild.build({ stdin: { contents: TICK_FREE, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'upload-line.copy.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: PAGE_R, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [STUB] });
  const t15 = await tickRun(PM.en.lineTicker), t15r = await tickRun((await import(pathToFileURL(PAGE_R).href)).lineTicker);
  ok(t15.every === 1000 && t15.afterClose === 0 && t15.clearsAfter === 1 && t15.preAborted === 0 && t15.noSignal === 1 && t15.end === 0 && t15r.afterClose === 1,
    `⑮ a one-second tick (${t15.every} ms): the window's close stops it (${t15.afterClose} left), the upload's own stop after that clears nothing twice (${t15.clearsAfter}), a window already closed never starts one — RED (the signal not bound): ${t15r.afterClose} tick still running after the close`);

  console.log('⑯ a batch of only empty files (r8047 (4))');
  const RELEASE_WRITING = modelCopy([[WRITING_LINE, "  if (p.total && p.sent >= p.total) return { ...base, phase: 'writing', pct: 100 };\n"]], "the release's rule");   // stale-pins: kept — the earlier form is this RED copy's replacement, never an anchor
  const e16 = run(UP, { total: 0, files: 3, now: 0 }).v, e16b = run(UP, { total: 0, files: 3, now: 6000 }).v, e16r = run(RELEASE_WRITING, { total: 0, files: 3, now: 6000 }).v;
  ok(e16.phase === 'writing' && e16b.phase === 'writing' && e16r.phase === 'stalled',
    `⑯ three empty files: «${e16.phase}» at once and still at 6 s («${e16b.phase}»; its words in ⑩, no «0 B / 0 B») — RED (the release's rule): «${e16r.phase}» at 6 s`);

  console.log('⑰ the explorer\'s line row leaves with the redraw (r8047 (5))');
  const e0 = EXU_SRC.indexOf('  _endUploadLine(upload) {'), e1 = EXU_SRC.indexOf('\n  },', e0);
  if (e0 < 0 || e1 < 0) throw new Error('_endUploadLine is not where it was');
  const ENDLINE = EXU_SRC.slice(e0, e1 + 4);
  const endRun = (text) => { let stops = 0; const list = new FakeNode('div'), row = list.appendChild(new FakeNode('div')); const up = { stopTick: () => { stops++; }, batchRef: { row } }; vm.runInContext(`({ ${text} })`, vm.createContext({}))._endUploadLine(up); return { stops, stays: row.parentNode === list, dim: row.classList.contains('file-upload-done'), ended: up.lineEnded === true }; };
  const e17 = endRun(ENDLINE), e17r = endRun(anchored(ENDLINE, "    if (upload.batchRef) upload.batchRef.row.classList.add('file-upload-done');", '    if (upload.batchRef) { upload.batchRef.row.remove(); upload.batchRef = null; }', 'removed at the answer'));   // stale-pins: kept — the earlier form is this RED copy's replacement, never an anchor
  ok(e17.stops === 1 && e17.stays && e17.dim && e17.ended && !e17r.stays,
    `⑰ at the hub's answer: the tick stops (${e17.stops}), the row stays in the listing, dimmed (${e17.stays}, ${e17.dim}), marked ended so the next drawing of the listing leaves it out (⑫) — RED (removed at the answer): the row gone at once (${!e17r.stays})`);

  console.log('⑲ the toasts\' place (r8078 / r8090)');
  const askRun = (rowsText) => {
    let asks = 0;
    const ctx = vm.createContext({ document: { createElement: (tag) => new FakeNode(tag) }, setTimeout: () => 0, uploadLineWords: (v) => ({ one: v.one, l1: '', l2: '' }), UPLOAD_ERROR_MS: ERROR_MS, placeToastsSoon: () => { asks++; } });
    const CIc = vm.runInContext(`(class { ${rowsText} })`, ctx);
    const ci = Object.create(CIc.prototype); ci._element = new FakeNode('div');
    const ac = new AbortController(); ci._getWindowSignal = () => ac.signal;
    const B = {};
    ci._uploadLine({ one: 'A 10%' }, B); const atLine = asks;
    ci._uploadEnd(B, null); const atEnd = asks;
    ci._uploadLine({ one: 'C 5%' }, {}); const before = asks;
    ac.abort();
    return { atLine, atEnd, atClose: asks - before };
  };
  const NO_CLOSE = anchored(ROWS, "      if (sig) sig.addEventListener('abort', () => placeToastsSoon(), { once: true });\n", '', "the window's close not bound");
  const a19 = askRun(ROWS), a19r = askRun(NO_CLOSE);
  const USRC = src('src/lib/utils.js');
  const lists19 = USRC.includes("export const chromeAvoidEls = () => document.querySelectorAll('.chat-input-area, .chat-attn-dock, .chat-upload-toast:not(.hidden), .window-controls,") && USRC.includes("document.querySelectorAll('.chat-input-area, .chat-attn-dock, .chat-upload-toast:not(.hidden)')");
  ok(lists19 && a19.atLine >= 1 && a19.atEnd > a19.atLine && a19.atClose === 1 && a19r.atClose === 0,
    `⑲ the line box is in both of the placement's lists (${lists19}); the placement asked again when a line stands (${a19.atLine}), when it goes (${a19.atEnd}), at the window's close (${a19.atClose}) — RED (the window's close not bound): ${a19r.atClose} asks at the close`);

  console.log('⑱ «couldn\'t be read» stays true (r8059 (A))');
  // a stand-in File: its bytes read (or not) as a browser's File does; a request that carries an unreadable file fails as a cut
  const fileOf = (name, size, readable = true) => ({ name, size, slice: () => ({ arrayBuffer: () => (readable ? Promise.resolve(new ArrayBuffer(1)) : Promise.reject(Object.assign(new Error('the file could not be read'), { name: 'NotReadableError' }))) }) });
  const readScene = (list) => { const sz = new Map(list.map(([n, s]) => [n, s])); return { files: list.map(([n, s, r]) => fileOf(n, s, r !== false)), sizeOf: (n) => sz.get(n) || 0, hub: (q) => (q.names.includes('gone.bin') || q.names.includes('cut.bin') ? { cut: 0.5 } : landed(q.names)) }; };
  const S18 = { unreadable: readScene([['a.txt', MB], ['gone.bin', MB, false], ['c.txt', MB]]), lost: readScene([['cut.bin', 2 * MB]]) };
  const rowOf = async (code, sc) => JSON.parse((await send(code, sc, { post: true })).r);
  const NO_READ = anchored(SENDER, "const noAnswerWhy = async (f, e) => (e && e.code === 'upload_no_answer' && !(await firstByteReads(f))", "const noAnswerWhy = async (f, e) => (e && e.code === 'upload_no_answer' && false", 'the read cut');
  const ALWAYS_FAILS = anchored(SENDER, "await f.slice(0, 1).arrayBuffer(); return true;", "await f.slice(0, 1).arrayBuffer(); return false;", 'a read that always fails');
  const u18 = await rowOf(SENDER, S18.unreadable), l18 = await rowOf(SENDER, S18.lost), u18r = await rowOf(NO_READ, S18.unreadable), l18r = await rowOf(ALWAYS_FAILS, S18.lost);
  globalThis.localStorage = { getItem: () => 'en', setItem() { }, removeItem() { } };   // the words read the language at each call
  const said = (r) => PM.en.uploadOutcomeWords(r.uploaded, r.failed, { t: PM.en.t, fsErrorText: PM.en.fsErrorText });
  const uf = (u18.failed || [])[0] || {}, lf = (l18.failed || [])[0] || {};
  ok(J(u18.uploaded.map((f) => f.name)) === J(['a.txt', 'c.txt']) && uf.name === 'gone.bin' && uf.code === 'upload_file_unreadable' && uf.error === FILE_WORDS && /couldn't be read \(e\.g\. gone\.bin\)/.test(said(u18))
    && lf.code === 'upload_no_answer' && said(l18).includes(CUT_WORDS)
    && ((u18r.failed || [])[0] || {}).code === 'upload_no_answer' && ((l18r.failed || [])[0] || {}).code === 'upload_file_unreadable',
    `⑱ a file this device cannot read among three: «${said(u18)}» (${uf.code}); a lost connection: «${said(l18)}» (${lf.code}) — REDs: the read cut, the unreadable file said as ${((u18r.failed || [])[0] || {}).code}; a read that always fails, the lost connection said as ${((l18r.failed || [])[0] || {}).code}`);
  for (const lang of ['zh', 'ja']) {
    globalThis.localStorage = { getItem: () => lang, setItem() { }, removeItem() { } };
    const w18 = PM[lang].fsErrorText({ code: 'upload_file_unreadable' });
    ok(!!w18 && w18 !== FILE_WORDS && w18 !== PM[lang].fsErrorText({ code: 'upload_no_answer' }), `⑱ ${lang}: the file's own sentence «${w18}», the connection's apart`);
  }
} finally {
  delete globalThis.localStorage;
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
}
report();
