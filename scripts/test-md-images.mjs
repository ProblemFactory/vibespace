#!/usr/bin/env node
// A MARKDOWN PREVIEW SHOWS ITS PICTURES (the owner, 2026-11-28; 主开发 r5721) — PURE legs over src/lib/md-images.js (where an
// <img> source points, the route that opens it) + source pins on its two doors (the code editor's preview, the file viewer's
// by-URL markdown). The page itself — the picture PAINTED, its refusal's words, a press opening the viewer — is the heavy
// chrome suite's (scripts/test-chat-mermaid-chrome.mjs ⑬ / ⑭).
// THE FOLLOW (主开发 r5841): a Windows drive's picture through the REAL road (marked's own output, the one sanitizer's hooks,
// the resolver); the unfriendly sources on a POSIX and a Windows file, with a red control; a failed picture asked why by its
// HEAD; the files route refusing a real pipe and a folder by name from its own stat (express over the real router).
import { anchored } from './scratch.mjs'; // FIRST after node's own (§113); anchored(): the red control's edit, by its anchor
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs'; // r5948: a patched copy of src/remote-fs.js beside its real requires

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker(); // THE one assertion helper (a swapped call throws)
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const M = await import(pathToFileURL(path.join(REPO, 'src/lib/md-images.js')).href);
const J = JSON.stringify;
const at = (src, filePath = '/home/u/flow/doc.md') => M.mdImageTarget(src, { filePath });

console.log('— where a picture points (PURE)');
ok(J(at('pic.png')) === J({ kind: 'local', path: '/home/u/flow/pic.png' }) && J(at('./img/a.png')) === J({ kind: 'local', path: '/home/u/flow/img/a.png' }),
  'a RELATIVE picture is the file\'s folder\'s («pic.png», «./img/a.png»)', [at('pic.png'), at('./img/a.png')]);
ok(at('../shots/b.png').path === '/home/u/shots/b.png' && at('../../../../x.png').path === '/x.png' && at('img/../c.png').path === '/home/u/flow/c.png',
  'PARENT folders fold (never above the root)', [at('../shots/b.png'), at('../../../../x.png'), at('img/../c.png')]);
ok(at('/srv/c.png').path === '/srv/c.png' && at('/srv/./d/../c.png').path === '/srv/c.png', 'an ABSOLUTE picture stands as it is (its dots folded)');
ok(at('~/pics/d.png').path === '~/pics/d.png' && at('~/a/../b.png').path === '~/b.png' && at('~').path === '~',
  'a TILDE picture stays the tilde\'s — its machine expands it (the files route\'s own expandTilde, or the paired machine\'s)', [at('~/pics/d.png'), at('~/a/../b.png')]);
ok(at('my%20pic.png').path === '/home/u/flow/my pic.png' && at('a.png?raw=1#top').path === '/home/u/flow/a.png' && at('%E5%9B%BE.png').path === '/home/u/flow/图.png',
  'its address read as a path: escapes decoded, a query and a fragment dropped', [at('my%20pic.png'), at('%E5%9B%BE.png')]);
const W = (s) => M.mdImageTarget(s, { filePath: 'C:\\Users\\u\\flow\\doc.md' });
ok(W('pic.png').path === 'C:\\Users\\u\\flow\\pic.png' && W('..\\x.png').path === 'C:\\Users\\u\\x.png' && W('C:/data/y.png').path === 'C:\\data\\y.png',
  'a PAIRED WINDOWS machine\'s file: its own drive and separators (the host is a parameter, never a branch)', [W('pic.png'), W('C:/data/y.png')]);
ok(['https://x.test/a.png', 'http://x.test/a.png', '//cdn.test/a.png', 'data:image/png;base64,AAAA'].every((s) => at(s).kind === 'keep'),
  'a picture on another origin, protocol-relative or data: is KEPT as the release draws it (this unit fetches nothing new for it)');
ok(at('').why === 'empty' && at('a\u0001b.png').why === 'unsafe' && M.mdImageTarget('pic.png', { filePath: '' }).why === 'no-folder',
  'nothing is requested for an empty source, a control character, or a relative path with no folder (a file served by URL)');
ok(M.folderOf('/home/u/flow/doc.md') === '/home/u/flow' && M.folderOf('/doc.md') === '/' && M.folderOf('') === '' && M.folderOf('https://x/doc.md') === '',
  'folderOf: a path\'s own folder; a URL or nothing has none');

console.log('— THE LAW: a local source in any sanitized text is never asked for by itself (r5882 (1)) — the one sanitizer\'s hooks');
const { marked } = await import('marked');
const SH = await import(pathToFileURL(path.join(REPO, 'src/lib/safe-html.js')).href);
const stand = (nodeName, attrs = {}) => ({ nodeName, attrs: { ...attrs }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } });
// one attribute through the two hooks as DOMPurify runs them (keepAttr false ⇒ DOMPurify removes it; DOMPurify itself needs a
// page — the chrome legs run the whole road); → { kept, aside, alt }
const hook = (tag, attrName, value, attrs = {}) => {
  const n = stand(tag, attrs), ev = { attrName, attrValue: value, keepAttr: true };
  SH.onAttribute(n, ev); SH.afterAttributes(n);
  return { kept: ev.keepAttr, aside: n.attrs['data-md-src'] ?? null, alt: n.attrs.alt ?? null };
};
const LOCALS = ['pic.png', './a.png', '../b.png', '/srv/c.png', '~/d.png', 'C:\\x.png', 'C:%5Cx.png', '\\\\srv\\share\\x.png', '#top', '?q=1',
  '/api/sessions', '/api/file/raw?path=%2Fetc%2Fhostname', '/api/channels/outbox/p1/attachment/0',
  // r5882 cure M2: a scheme with NO pair of slashes is resolved against the hub — local, on both schemes and any case
  'http:x.png', 'https:x.png', 'http:/api/sessions', 'https:/api/file/raw?path=%2Fetc', 'HTTP:Y.PNG', 'Https:/x.png',
  // …and any other scheme takes the unit's road too (removed, set aside, read as «not a path»)
  'javascript:alert(1)', 'cc:/x.png', 'C:x.png', 'mailto:a@b.test'];
const REMOTES = ['https://x.test/a.png', 'http://x.test/a.png', '//cdn.test/a.png', 'data:image/png;base64,AAAA'];
const lawRows = LOCALS.map((v) => ({ v, img: hook('IMG', 'src', v), video: hook('VIDEO', 'src', v), poster: hook('VIDEO', 'poster', v), srcset: hook('SOURCE', 'srcset', `https://x.test/a.png 1x, ${v} 2x`) }));
const lawBad = lawRows.filter((r) => !(r.img.kept === false && r.img.aside === r.v && r.video.kept === false && r.video.aside === null && r.poster.kept === false && r.srcset.kept === false));
ok(lawBad.length === 0, `every LOCAL source (${LOCALS.length}: relative, absolute, ~, a drive, a fragment, a query, the hub's own routes) is removed from src / poster / srcset on every element; an <img>'s is set aside as data-md-src`, lawBad);
const remoteBad = REMOTES.filter((v) => { const r = hook('IMG', 'src', v); return r.kept !== true || r.aside !== null; });
const schemeBad = ['file:///etc/passwd', 'ftp://x.test/a.png'].filter((v) => hook('IMG', 'src', v).aside !== null);
ok(remoteBad.length === 0 && schemeBad.length === 0 && SH.SAFE_HTML_CONFIG.ALLOW_DATA_ATTR === false,
  'REMOTE only by another origin\'s real shape (//…, a scheme WITH its two slashes, data:) keeps the release\'s road (the URI rule, the page\'s img-src); an author\'s own data-md-src never survives (ALLOW_DATA_ATTR false)', { remoteBad, schemeBad });
ok(['http:x.png', 'https:/api/x', 'javascript:alert(1)', 'cc:/x.png', 'mailto:a@b.test'].every((v) => M.mdImageTarget(v, { filePath: '/home/u/flow/doc.md' }).why === 'not-a-path') && M.mdImageTarget('https://x.test/a.png').kind === 'keep' && M.mdImageTarget('C:/x.png', { filePath: 'C:\\a\\d.md' }).kind === 'local',
  'M2: the resolver reads «remote» by the same real shape — a scheme with no pair of slashes, or another scheme, names no path («not a path», no request); a drive is still a path');
// r5882 cure M1 + (a): THE LAW's LEG WALKS THE SANITIZER's OWN ATTRIBUTE LIST (DOMPurify's, read from the code it ships with) —
// every attribute it lets live is classified: a browser asks for it BY ITSELF (a row of the law above, or forbidden), or not
const PURIFY = fs.readFileSync(createRequire(import.meta.url).resolve('dompurify').replace(/purify\.cjs\.js$|purify\.js$/, 'purify.es.mjs'), 'utf8');
const shipped = [...((/const html = freeze\(\[([\s\S]*?)\]\);/.exec(PURIFY) || [])[1] || '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
const NOT_SELF_LOADING = new Set('accept action align alt autocapitalize autocomplete autopictureinpicture autoplay bgcolor border capture cellpadding cellspacing checked cite class clear color cols colspan command commandfor controls controlslist coords crossorigin datetime decoding default dir disabled disablepictureinpicture disableremoteplayback download draggable enctype enterkeyhint exportparts face for headers height hidden high href hreflang id inert inputmode integrity ismap kind label lang list loading loop low max maxlength media method min minlength multiple muted name nonce noshade novalidate nowrap open optimum part pattern placeholder playsinline popover popovertarget popovertargetaction preload pubdate radiogroup readonly rel required rev reversed role rows rowspan spellcheck scope selected shape size sizes slot span srclang start step style summary tabindex title translate type usemap valign value width wrap xmlns'.split(' '));
const goes = [...((/const DEFAULT_FORBID_CONTENTS = addToSet\(\{\}, \[([^\]]*)\]\);/.exec(PURIFY) || [])[1] || '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
ok(goes.length > 20 && J(goes.slice().sort()) === J([...SH.INSIDE_GOES].sort()), `what goes with all it holds is DOMPurify's own list of ${goes.length} names, one for one (row B-e95a: what any other refused element holds is taken out of it before DOMPurify asks)`, { goes, ours: [...SH.INSIDE_GOES] });
const forbid = new Set(SH.SAFE_HTML_CONFIG.FORBID_ATTR);
const unclassified = shipped.filter((a) => !SH.SELF_LOADING_ATTRS.includes(a) && !NOT_SELF_LOADING.has(a));
const selfRows = SH.SELF_LOADING_ATTRS.map((a) => ({ a, forbidden: forbid.has(a), removed: !forbid.has(a) && hook(a === 'srcset' ? 'SOURCE' : a === 'poster' ? 'VIDEO' : 'IMG', a, a === 'srcset' ? '/api/x 1x' : '/api/x').kept === false }));
ok(shipped.length > 100 && unclassified.length === 0 && selfRows.every((r) => r.forbidden || r.removed) && forbid.has('background'),
  `THE WALK: DOMPurify's ${shipped.length} attributes, each classified — ${SH.SELF_LOADING_ATTRS.join(' / ')} load by themselves and each is removed when local or forbidden (background: FORBID_ATTR — M1), the rest never ask; an attribute a new version adds is unclassified, red by name`, { unclassified, selfRows });
const named = hook('IMG', 'src', 'shots/a%20b.png'), worded = hook('IMG', 'src', 'shots/a.png', { alt: 'the flow' }), cls = hook('IMG', 'class', 'md-local-img');
ok(named.alt === 'a b.png' && worded.alt === 'the flow' && cls.kept === false,
  'a set-aside picture with no words takes its file\'s name (a door with no reader shows a word, never an empty box — r5882 (6)); its own words stay; a product class never survives', { named, worded, cls });
ok(M.imgSource(stand('IMG', { 'data-md-src': '/x.png' })) === '/x.png' && M.imgSource(stand('IMG', { src: 'https://x.test/a.png', 'data-md-src': '/x.png' })) === 'https://x.test/a.png' && M.imgSource(stand('IMG')) === null,
  'imgSource: the src, else the set-aside source (only the sanitizer writes it), else none');
// r5883 (2): THE NOTED VALUE IS CHECKED AS EVERY OTHER VALUE IS — no character DOMPurify's own checks refuse; a drive's, no
// character a file name cannot hold; written or encoded
const SHAPE_REFUSED = ['C:\\a<b.png', 'C:\\a>b.png', 'C:\\a"b.png', 'C:\\a|b.png', 'C:\\a*b.png', 'C:\\a?b.png', 'C:\\a:b.png', 'C:%5Ca%3Cb.png', 'C:%5C--%3E.png', 'C:\\x</style>.png', 'C:\\a\u0007.png', 'C:\\' + 'a'.repeat(5000) + '.png', 'C:%5Cbad%E0%A4%A.png',
  'a<b.png', 'x%3E.png', '--%3E.png', 'a"b.png', 'shots/%22q.png', 'a%0Ab.png', 'bad%E0%A4%A.png'];
const SHAPE_KEPT = ['C:\\shots\\a b.png', 'C:%5Cmy%20shots%5Cb.png', 'D:/x/y.png', 'e:\\#1\\é.png', 'shots/a b.png', 'a?b.png', '~/x|y.png'];
const shapeBad = [...SHAPE_REFUSED.filter((v) => { const r = hook('IMG', 'src', v); return r.kept !== false || r.aside !== null || (SH.DRIVE_SRC.test(v) && SH.driveShape(v)); }),
  ...SHAPE_KEPT.filter((v) => { const r = hook('IMG', 'src', v); return r.kept !== false || r.aside !== v || (SH.DRIVE_SRC.test(v) && !SH.driveShape(v)); })];
ok(shapeBad.length === 0, `asideShape / driveShape: ${SHAPE_REFUSED.length} local sources holding a character DOMPurify's own checks refuse, or a drive's holding one no file name can (written or decoded, a comment's end, a closing tag, over 4 KB, a broken escape), are removed and never noted; ${SHAPE_KEPT.length} are noted`, shapeBad.map((v) => v.slice(0, 40)));
// r5883 (3) MUTATION RED: the hook's image branch cut (a bundle of the patched sanitizer: its DOMPurify resolved from src/lib) ⇒
// the real road's picture loses its noted source — caught by name
{
  const esbuild = createRequire(import.meta.url)('esbuild');
  const shSrc = read('src/lib/safe-html.js');
  const IMG_BRANCH = "    if (s !== undefined) { setAside.delete(node); node.setAttribute('data-md-src', s); if (!String(node.getAttribute('alt') || '').trim()) node.setAttribute('alt', nameOfSource(s)); }\n";
  const TMPS = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mdimg-sh-'));
  try {
    const cut = anchored(shSrc, IMG_BRANCH, '', 'the hook\'s image branch cut');
    const out = path.join(TMPS, 'sh.mjs');
    await esbuild.build({ stdin: { contents: cut, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'safe-html.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent' });
    const SHM = await import(pathToFileURL(out).href);
    const notedOf = (MOD, v) => { const n = stand('IMG'); MOD.onAttribute(n, { attrName: 'src', attrValue: v, keepAttr: true }); MOD.afterAttributes(n); return n.attrs['data-md-src'] ?? null; };
    const real = notedOf(SH, 'C:%5Cshots%5Ca.png'), noted = notedOf(SHM, 'C:%5Cshots%5Ca.png');
    ok(cut !== shSrc && real === 'C:%5Cshots%5Ca.png' && noted === null, 'MUTATION RED: a sanitizer whose image branch is cut notes no local source — the real road\'s row would be red', { real, noted });
  } finally { fs.rmSync(TMPS, { recursive: true, force: true }); }
}
console.log('— a Windows drive picture by THE REAL ROAD: the parser, the one sanitizer\'s hooks, the resolver (r5841 (1))');
const road = (md, filePath) => {
  const html = marked.parse(md), m = /<img[^>]*\ssrc="([^"]*)"/.exec(html), src = m ? m[1].replace(/&amp;/g, '&') : null;
  const img = stand('IMG');
  if (src != null) SH.onAttribute(img, { attrName: 'src', attrValue: src, keepAttr: true });
  SH.afterAttributes(img);
  const raw = M.imgSource(img);
  return { html: html.trim(), src, aside: img.attrs['data-md-src'] ?? null, tg: raw == null ? null : M.mdImageTarget(raw, { filePath }) };
};
const WF = 'C:\\Users\\u\\flow\\doc.md';
const r1 = road('![shot](C:\\shots\\a.png)', WF), r2 = road('![shot](C:/shots/a.png)', WF), r3 = road('![shot](<D:\\my shots\\b.png>)', WF);
ok(r1.src === 'C:%5Cshots%5Ca.png' && r1.aside === r1.src && J(r1.tg) === J({ kind: 'local', path: 'C:\\shots\\a.png' }),
  'marked writes «C:\\shots\\a.png» as «C:%5Cshots%5Ca.png»; the one sanitizer sets it aside (data-md-src); the resolver reads the drive (C:\\shots\\a.png) — the release said «it names no picture»', r1);
ok(J(r2.tg) === J({ kind: 'local', path: 'C:\\shots\\a.png' }) && J(r3.tg) === J({ kind: 'local', path: 'D:\\my shots\\b.png' }), 'the forward-slash form and a bracketed one with a space read the same road', [r2, r3]);

console.log('— the chat\'s pictures (r5882): a picture\'s ending only, the conversation\'s folder, 12 a message');
ok(['a.png', 'A.PNG', 'b.jpeg', 'c.JPG', 'x/y.webp', 'g.gif', 'b.bmp', 'v.avif'].every((n) => M.pictureEnding(n)) && !['a.svg', 'a.png.txt', 'png', 'notes.txt', '/api/sessions', ''].some((n) => M.pictureEnding(n)) && M.pictureEnding(M.mdImageTarget('a.PNG?raw=1#x', { folder: '/p' }).path),
  'THE ENDING GATE reads the last segment after the decode, case folded; a query or a hash is no part of it; no svg (r5882 (2))');
ok(M.mdImageTarget('shots/a.png', { folder: '/home/u/proj' }).path === '/home/u/proj/shots/a.png' && M.mdImageTarget('a.png', { folder: '/home/u/proj/' }).path === '/home/u/proj/a.png' && M.mdImageTarget('a.png', { folder: '/' }).path === '/a.png' && M.mdImageTarget('a.png', { folder: 'C:\\Users\\u' }).path === 'C:\\Users\\u\\a.png' && M.CHAT_PICTURES_MAX === 12,
  'a conversation\'s folder is given whole (its record\'s cwd: POSIX, its root, a drive); N is 12');
{ // mountChatPictures over a stand-in page: the cap, the peer, the gate, the once-a-message word of a paired machine
  const realDoc = globalThis.document, opened = [];
  const el = (tag, attrs = {}) => { const e = { tagName: tag.toUpperCase(), attrs: { ...attrs }, dataset: {}, listeners: {}, isConnected: true, textContent: '', inLink: false, replacedBy: null,
    classList: { set: new Set(), add(...cs) { cs.forEach((c) => this.set.add(c)); }, contains(c) { return this.set.has(c); } },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }, closest(sel) { return sel === 'a' && this.inLink ? {} : null; }, replaceWith(n) { this.replacedBy = n; this.isConnected = false; } }; return e; };
  const rootOf = (imgs) => ({ querySelectorAll: () => imgs.filter((i) => 'data-md-src' in i.attrs) });
  const app = { openFile: (p, name, o) => opened.push([p, name, o]) }, tt = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => v[k]) : s);
  globalThis.document = { createElement: (tag) => el(tag) };
  try {
    const many = Array.from({ length: 14 }, (_, i) => el('img', { 'data-md-src': `shots/p${i + 1}.png` }));
    many.push(el('img', { 'data-md-src': '/api/sessions' }), el('img', { 'data-md-src': 'notes.txt' }));
    M.mountChatPictures(rootOf(many), { folder: '/home/u/proj', app, t: tt });
    const drawn = many.filter((i) => i.classList.contains('md-local-img')), capped = many.filter((i) => i.replacedBy && i.replacedBy.classList.contains('md-image-capped'));
    capped[0]?.replacedBy.listeners.click?.[0]({ preventDefault() {} });
    const gate = many.slice(14).map((i) => i.replacedBy && i.replacedBy.textContent);
    ok(drawn.length === 12 && drawn.every((i) => i.loading === 'lazy' && /^\/api\/file\/raw\?path=%2Fhome%2Fu%2Fproj%2Fshots%2Fp\d+\.png$/.test(i.src)) && capped.length === 2 && capped.every((i) => /p1[34]\.png — more pictures than one message draws \(12\)/.test(i.replacedBy.textContent)) && J(opened[0]) === J(['/home/u/proj/shots/p13.png', 'p13.png', {}]),
      'at most 12 a message, each lazy, from the conversation\'s folder; the rest name themselves and one reason, and a press opens one in the viewer — no control reveals «the rest» as a group (r5882 (3))', { drawn: drawn.length, capped: capped.map((i) => i.replacedBy.textContent), opened });
    ok(gate.every((x) => /its name does not end as a picture's does/.test(x || '')) && many.slice(14).every((i) => !i.src),
      'a hub route or a text file named as a picture is not asked for: its name and the reason (the ending gate)', gate);
    const peer = [el('img', { 'data-md-src': 'pic.png' })], other = [el('img', { 'data-md-src': 'pic.png' })];
    M.mountChatPictures(rootOf(peer), { folder: '/home/u/proj', app, t: tt, refuse: 'peer' });
    M.mountChatPictures(rootOf(other), { folder: '/home/u/proj', app, t: tt, refuse: 'not-agent' });
    ok(!peer[0].src && /pictures on a disk are shown only in this conversation's agent's own messages/.test(peer[0].replacedBy?.textContent || '') && !other[0].src && /pictures on a disk are shown only in this conversation's agent's own messages/.test(other[0].replacedBy?.textContent || ''),
      'a peer\'s message, and any row the agent did not write, draws none and says ONE sentence true on every such row (r6161 (4))', [peer[0].replacedBy?.textContent, other[0].replacedBy?.textContent]);
    ok(SH.isLocalSource('C://x.png') && SH.isLocalSource('c://shots/a.png') && M.mdImageTarget('C://x.png', { filePath: 'C:\\a\\d.md' }).kind === 'local' && M.mdImageTarget('C://x.png', { filePath: 'C:\\a\\d.md' }).path === 'C:\\x.png' && !SH.isLocalSource('https://x.test/a.png'),
      'r6161 (1): a DRIVE with two slashes (C://x.png) is a drive path in both judges — never another site, never a picture that vanishes with no note');
    ok(['assistant'].every((r) => M.pictureOrigin({ role: r }) === 'agent') && M.pictureOrigin({ role: 'user' }) === 'not-agent' && M.pictureOrigin({ role: 'tool' }) === 'not-agent' && M.pictureOrigin({ role: 'system' }) === 'not-agent'
      && M.pictureOrigin({ role: 'user', originKind: 'peer-message' }) === 'peer' && M.pictureOrigin({ role: 'user', peerFrom: 'VibeSpace' }) === 'peer' && M.pictureOrigin(null) === 'not-agent',
      'r5882 cure (b): PICTURES MOUNT ONLY IN TEXT THE CONVERSATION\'s OWN AGENT WROTE — an assistant row; a peer\'s card or a job\'s report («peer»); the person\'s side (mail, a channel, a job\'s output), a tool\'s output, a system row, no record: «not-agent»');
    const capKey = [];
    const cap13 = Array.from({ length: 13 }, (_, i) => el('img', { 'data-md-src': `k${i + 1}.png` }));
    M.mountChatPictures(rootOf(cap13), { folder: '/p', app: { openFile: (pp) => capKey.push(pp) }, t: tt });
    cap13[12].replacedBy.listeners.keydown?.[0]({ key: 'Enter', preventDefault() {} });
    ok(J(capKey) === J(['/p/k13.png']) && cap13[12].replacedBy.attrs.role === 'button' && cap13[12].replacedBy.tabIndex === 0, 'the capped picture\'s keyboard road: role button, in the tab order, Enter opens it in the viewer', capKey);
    const far = [el('img', { 'data-md-src': 'a.png' }), el('img', { 'data-md-src': 'b.png' })], realFetch2 = globalThis.fetch; let fetched = 0;
    globalThis.fetch = async () => { fetched++; return { status: 404, ok: false, headers: { get: () => null } }; };
    try {
      M.mountChatPictures(rootOf(far), { folder: '/home/u/proj', host: 'h-7', app, t: tt });
      far.forEach((i) => i.listeners.error[0]());
    } finally { globalThis.fetch = realFetch2; }
    const words = far.map((i) => i.replacedBy && i.replacedBy.textContent);
    ok(far.every((i) => /&host=h-7$/.test(i.src) && i.classList.contains('md-chat-pic')) && fetched === 0 && /a\.png — the pictures of this message could not be read on that machine/.test(words[0] || '') && words[1] === 'Picture not shown: b.png' && far.every((i) => i.replacedBy && i.replacedBy.classList.contains('md-image-boxed')),
      'a paired machine\'s conversation: its machine named in the address; a link that is down is said ONCE a message, not once a picture; nothing asked why there (r5882 (4))', words);
  } finally { globalThis.document = realDoc; }
}
const cr = read('src/lib/chat-renderers.js'), cv = read('src/lib/chat-view.js');
const streamFn = cv.slice(cv.indexOf('  _renderStreamingText(id) {'), cv.indexOf('\n  }\n', cv.indexOf('  _renderStreamingText(id) {')));
ok(/this\.addDiagrams\(el\);[^\n]*\n\s+this\.addPictures\(el\);/.test(cr) && /if \(el\._rawMsg\?\.status === 'streaming' \|\| el\.closest\?\.\('\.chat-msg'\)\?\._rawMsg\?\.status === 'streaming'\) return;/.test(cr) && /const ctx = this\._sessionCtx\(\);/.test(cr) && streamFn.length > 100 && !/addPictures|addWrapToggles/.test(streamFn),
  'PIN: the chat draws a message\'s pictures at every site that draws it closed (addWrapToggles), never in a streaming frame nor for a message still streaming, from the session\'s own record (r5882 (5))');
ok(/const origin = el\.classList\?\.contains\('chat-peer-message'\) \|\| el\.closest\?\.\('\.chat-peer-message'\) \? 'peer' : pictureOrigin\(msg\);/.test(cr) && /refuse: origin === 'agent' \? '' : origin \}\);/.test(cr) && /\.chat-text img\.md-chat-pic \{ display: block; height: 200px;/.test(read('public/chat.css')),
  'PIN: the chat mounts by the row\'s ORIGIN (r5882 cure (b)); a chat picture holds a fixed 200 px box before it loads (cure (c))');
ok(/chat-peer-message/.test(cr.slice(cr.indexOf('  addPictures(el) {'), cr.indexOf('  addPictures(el) {') + 900)), 'PIN: a peer card is told apart (its pictures say why)');

console.log('— unfriendly sources on a POSIX and a Windows file: nothing begins with two separators (r5841 (4))');
const UNFRIENDLY = ['\\\\srv\\share\\x.png', '%5C%5Csrv%5Cshare%5Cx.png', '/\\srv\\share\\x.png', '\\/srv/x.png', '\\\\?\\C:\\x.png', '\\\\.\\COM1', 'CON', 'con.png', 'LPT1.txt', '~root/x.png', 'a%00b.png', 'a%0Ab.png', '%2E%2E/%2E%2E/%2E%2E/%2E%2E/x.png', '..\\..\\..\\..\\x.png'];
const FILES = { posix: '/home/u/flow/doc.md', windows: WF };
const sweep = (MM) => Object.entries(FILES).flatMap(([k, filePath]) => UNFRIENDLY.map((src) => ({ k, src, r: MM.mdImageTarget(src, { filePath }) })));
const twoSep = (rows) => rows.filter((x) => x.r.kind === 'local' && /^[\\/]{2}/.test(x.r.path));
const rows = sweep(M), by = (k, src) => rows.find((x) => x.k === k && x.src === src).r;
ok(twoSep(rows).length === 0, `no result of ${rows.length} begins with two separators (a network path folds into the file's own folder, or the root)`, twoSep(rows));
ok(by('posix', '/\\srv\\share\\x.png').path === '/srv/share/x.png' && by('posix', '\\\\srv\\share\\x.png').path === '/home/u/flow/srv/share/x.png' && by('windows', '%5C%5Csrv%5Cshare%5Cx.png').path === 'C:\\Users\\u\\flow\\srv\\share\\x.png',
  'the backslash pair and its encoded form fold into the file\'s folder; a slash and a backslash into the root', [by('posix', '/\\srv\\share\\x.png'), by('windows', '%5C%5Csrv%5Cshare%5Cx.png')]);
ok(['CON', 'con.png', 'LPT1.txt', '\\\\.\\COM1'].every((src) => by('windows', src).why === 'device') && by('posix', 'CON').path === '/home/u/flow/CON',
  'a Windows device name (CON, con.png, LPT1.txt, the device form) is never a picture on a Windows file; on a POSIX one CON is a name like any', ['CON', 'con.png', 'LPT1.txt', '\\\\.\\COM1'].map((src) => by('windows', src)));
ok(['a%00b.png', 'a%0Ab.png'].every((src) => by('posix', src).why === 'unsafe' && by('windows', src).why === 'unsafe'), 'an encoded NUL or newline is refused AFTER the decode too — the «unsafe» words, never a path holding a control character');
ok(by('posix', '~root/x.png').path === '/home/u/flow/~root/x.png' && by('posix', '%2E%2E/%2E%2E/%2E%2E/%2E%2E/x.png').path === '/x.png' && by('windows', '..\\..\\..\\..\\x.png').path === 'C:\\x.png',
  'a tilde with a user name is a folder named so (no other home is read); encoded dots fold, never above the root', [by('posix', '~root/x.png'), by('windows', '..\\..\\..\\..\\x.png')]);
// RED CONTROL: a copy whose fold splits on «/» only (a backslash kept in a segment) ⇒ a result beginning with two separators, caught
const miSrc = read('src/lib/md-images.js'), FOLD = 'for (const seg of String(rest).split(/[\\\\/]+/))';
const TMPM = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mdimg-'));
try {
  const mut = anchored(miSrc, FOLD, "for (const seg of String(rest).split('/'))", 'a fold that keeps a backslash');
  fs.writeFileSync(path.join(TMPM, 'mi.mjs'), mut);
  const bad = twoSep(sweep(await import(pathToFileURL(path.join(TMPM, 'mi.mjs')).href)));
  ok(mut !== miSrc && bad.length > 0, 'RED CONTROL: a copy whose fold keeps a backslash ⇒ a result beginning with two separators, caught by name', bad.map((x) => `${x.k} ${x.src} → ${x.r.path}`));
} finally { fs.rmSync(TMPM, { recursive: true, force: true }); }

console.log('— the route that opens it: the SAME permission as opening the file');
ok(M.mdImageUrl('/home/u/a b.png') === '/api/file/raw?path=%2Fhome%2Fu%2Fa%20b.png' && M.mdImageUrl('~/d.png', 'h-7') === '/api/file/raw?path=~%2Fd.png&host=h-7',
  'the picture is read through /api/file/raw (its machine by ?host=) — the image viewer\'s own road', [M.mdImageUrl('/home/u/a b.png'), M.mdImageUrl('~/d.png', 'h-7')]);
const fv = read('src/lib/file-viewer.js');
ok(/img\.src = src \|\| `\/api\/file\/raw\?path=\$\{encodeURIComponent\(filePath\)\}\$\{hq\}/.test(fv), 'PIN: the image viewer opens a picture by that same route (nothing new becomes readable)');

console.log('— the two doors (source pins)');
const ce = read('src/lib/code-editor.js'), mi = read('src/lib/md-images.js');
ok(ce.includes("mountMdImages(this._previewBody, sanitizeHtml(marked.parse(src)), { filePath: this.filePath, host: this._host, app: this.app, t });") && !ce.includes('this._previewBody.innerHTML = sanitizeHtml(marked.parse(src))'), // stale-pins: kept (the release's line is asserted GONE)
  'the code editor\'s Markdown preview draws through THE one sanitizer and then mountMdImages, with its file\'s path and machine');
ok(fv.includes('mountMdImages(body, sanitizeHtml(marked.parse(text)), { local: false, t });'), 'the file viewer\'s by-URL markdown draws no picture from a disk (local: false)');
ok(/document\.createElement\('template'\)/.test(mi) && /img\.src = url;/.test(mi) && !/setAttribute\('src'/.test(mi) && !/\.innerHTML\s*=/.test(mi.replace(/tpl\.innerHTML = /, '')),
  'mountMdImages parses the sanitized markup INERT (a template) and sets a local picture\'s source as the element\'s PROPERTY — never written into markup');
ok(/\.markdown-preview img \{ max-width: 100%; height: auto; \}/.test(read('public/viewers.css')), 'a picture is sized to the pane (max-width 100%)');
ok(/app\?\.openFile\?\.\(tg\.path, name, host \? \{ host \} : \{\}\)/.test(mi), 'a press opens the product\'s own viewer (app.openFile: an image opens in the image viewer)');
ok(/img\.loading = 'lazy'; \/\/ asked for when it comes into view/.test(mi) && mi.indexOf("img.loading = 'lazy';") < mi.indexOf('img.src = url;') && !/fetch\(url\)/.test(mi),
  'a local picture is asked for when it comes into view (loading=lazy, set before its source); a failed one is never fetched with a second GET (r5841 (2))');
ok(/if \(raw == null && img\.hasAttribute\('srcset'\)\) continue;/.test(mi) && /if \(!img\.closest\('a'\)\) img\.addEventListener\('click'/.test(mi),
  'a picture by its source set only keeps the release\'s road; a picture inside a link keeps its link (no viewer press on it) (r5841 (4))');

console.log('— a failed picture is asked WHY by the HEAD of its address (r5841 (2))');
const realFetch = globalThis.fetch, calls = [];
const why = async (status, type = '', host = '') => {
  globalThis.fetch = async (u, o = {}) => { calls.push([u, o.method || 'GET']); return { status, ok: status >= 200 && status < 300, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? type : null) } }; };
  return M.whyFailed('/api/file/raw?path=x', host);
};
let ws = [];
try { ws = [await why(404), await why(415), await why(200, 'image/heic'), await why(200, 'text/plain; charset=UTF-8'), await why(503), await why(200, 'image/png', 'h-7')]; }
finally { globalThis.fetch = realFetch; }
ok(J(ws) === J([{ why: 'not-found' }, { why: 'not-regular' }, { why: 'cannot-show' }, { why: 'not-picture' }, { why: 'read', detail: '503' }, { why: 'read' }]) && calls.length === 5 && calls.every(([, m]) => m === 'HEAD'),
  'its HEAD names why — no such file, not a regular file, a format that cannot be shown here, not a picture, the route\'s status; a paired machine is not asked (its road streams the whole file even for a head)', { ws, calls });

console.log('— r10878 (3) N5: a picture OF A FILE that could not be shown asks its file\'s info — a file simply gone is said «not found», never a cut');
{
  // the viewer's own handler, read from src/lib/file-viewer.js and run with a stand-in fetch; RED: the release's handler (one line, the cut always)
  const N5_BODY = (fv.match(/\n    img\.addEventListener\('error', async \(\) => \{\n([\s\S]*?)\n    \}, \{ once: true \}\);/) || [])[1] || '';
  const GONE = 'This picture was not found: its file is no longer there.', CUT = 'This picture could not be shown: its transfer was cut, or this browser cannot read it. Open it again to try once more.';
  const N5_RELEASE = `      FileViewer._sayNotLoaded(imgWrap, t('${CUT}'));`;
  const sayOf = async (body, filePath, answer) => {
    const asked = [], said = [];
    const stub = async (u) => { asked.push(u); if (answer === 'throws') throw new Error('offline'); return { ok: answer.status < 300, status: answer.status, json: async () => answer.body || {} }; };
    await new Function('fetch', 'filePath', 'hq', 'FileViewer', 'imgWrap', 't', `return (async () => {\n${body}\n})();`)(stub, filePath, '&host=h-7', { _sayNotLoaded: (w, words) => said.push(words) }, {}, (k) => k);
    return { asked, said: said.join(' | ') };
  };
  const n5 = await Promise.all([sayOf(N5_BODY, '/p/a b.png', { status: 404 }), sayOf(N5_BODY, '/p/a.png', { status: 400, body: { error: 'stat /p/a.png: ENOENT', code: 'file_not_there' } }),
    sayOf(N5_BODY, '/p/a.png', { status: 502, body: { error: 'device offline' } }), sayOf(N5_BODY, '/p/a.png', 'throws'), sayOf(N5_BODY, '', { status: 404 }), sayOf(N5_BODY, '/p/a.png', { status: 200 })]);
  const n5r = await sayOf(N5_RELEASE, '/p/a b.png', { status: 404 });
  ok(!!N5_BODY && n5[0].said === GONE && n5[0].asked.join() === '/api/file/info?path=%2Fp%2Fa%20b.png&host=h-7' && n5[1].said === GONE
    && n5[2].said === CUT && n5[3].said === CUT && n5[4].said === CUT && n5[4].asked.length === 0 && n5[5].said === CUT && n5r.said === CUT,
    `the file's info answers «gone» (404, or file_not_there from a paired machine): «${n5[0].said}»; a refusal of another kind, no answer, a file that stands, or a picture with no file (an address, nothing asked): the cut's words — RED (the release's handler, a copy): «${n5r.said}»`, n5);
  const zhN = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, jaN = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  ok(!!(zhN && zhN[GONE]) && !!(jaN && jaN[GONE]), 'its words in zh + ja', { zh: zhN && zhN[GONE], ja: jaN && jaN[GONE] });
}

console.log('— the files route serves a REGULAR file only, refused by name from its own stat (r5841 (3))');
const require = createRequire(import.meta.url);
const express = require('express');
const filesRouter = require(path.join(REPO, 'src/routes/files.js'));
const POOL = new (require(path.join(REPO, 'src/safe-fs.js')).SafeFs)({ poolSize: 1, name: 'test-md-images' });
const TR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mdimg-route-'));
const pipe = path.join(TR, 'pipe.png'), dirP = path.join(TR, 'shots'), png = path.join(TR, 'real.png');
fs.mkdirSync(dirP); fs.writeFileSync(png, Buffer.from('89504e470d0a1a0a', 'hex'));
let made = false; try { execFileSync('mkfifo', [pipe]); made = fs.statSync(pipe).isFIFO(); } catch { made = false; }
const app = express(); app.set('env', 'test'); app.locals.safeFs = POOL; app.use(filesRouter);
const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
// a bound of its own: the release opened the pipe and never answered (one of the pool's threads held for good) — «no answer»
const ask = async (p, method = 'GET') => {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
  try { const r = await fetch(`${base}/api/file/raw?path=${encodeURIComponent(p)}`, { method, signal: ac.signal }); return { status: r.status, body: method === 'HEAD' ? '' : await r.text() }; }
  catch (e) { return { status: e && e.name === 'AbortError' ? 'no answer' : 'threw ' + String((e && e.message) || e) }; }
  finally { clearTimeout(tm); }
};
try {
  const rp = await ask(pipe), rh = await ask(pipe, 'HEAD'), rd = await ask(dirP), rf = await ask(png);
  ok(made && rp.status === 415 && /Not a regular file \(a pipe\): pipe\.png/.test(rp.body) && rh.status === 415,
    'a PIPE named as a picture is refused by name (415, «a pipe») from the stat, before anything opens it; a HEAD the same', { made, rp, rh });
  ok(rd.status === 415 && /\(a folder\)/.test(rd.body) && rf.status === 200, 'a folder is refused the same; a regular file is still served (the control: the refusal is the kind\'s, not every path\'s)', { rd, rf: rf.status });

console.log('— a paired machine\'s picture under the tilde is read from THAT machine\'s home, on both roads (r5948 (1))');
{
  const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
  const RHOME = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mdimg-home-')), PIC = Buffer.from('89504e470d0a1a0a00007e7e', 'hex');
  fs.mkdirSync(path.join(RHOME, 'pics')); fs.writeFileSync(path.join(RHOME, 'pics', 'd.png'), PIC);
  const HOMED = { ...process.env, HOME: RHOME };
  // the ssh road: `_spawn` runs the same command locally under that machine's HOME (the real road quotes the path whole)
  const sshOf = (Cls) => { const rf = new Cls({ get: (id) => ({ id, name: 'box', transport: 'ssh' }), dataPlaneOn: () => false, sshArgs: () => [] });
    rf._spawn = (id, cmd) => { const c = spawn('sh', ['-c', cmd.startsWith('cat ') ? 'exec ' + cmd : cmd], { env: HOMED }); c.on('error', () => { }); return c; };
    rf._run = async (id, cmd) => execFileSync('sh', ['-c', cmd], { env: HOMED }); return rf; };
  // the device road: a POSIX device whose runStream runs the command with its argv as given (one argument: no shell, no tilde)
  const dm = { runStream: (cmd, args, { onData, paced }) => new Promise((resolve) => { const c = spawn(cmd, args, { env: HOMED }); c.stdout.on('data', (b) => (paced ? paced.take(b) : onData(b)));   /* B-a1c5: the paced form or the old one */ c.stderr.on('data', () => { }); c.on('close', (code) => resolve({ code })); }),
    runCmd: async (cmd, args) => ({ stdout: execFileSync(cmd, args, { env: HOMED }).toString(), code: 0 }) };
  const dialOf = (Cls) => new Cls({ get: (id) => ({ id, name: 'dev', transport: 'dial' }), dataPlaneOn: () => true, deviceBounded: async () => dm });
  const app2 = express(); app2.set('env', 'test'); app2.locals.safeFs = POOL; let rfNow = null; app2.locals.getRemoteFs = () => rfNow; app2.use(filesRouter);
  const srv2 = http.createServer(app2); await new Promise((r) => srv2.listen(0, '127.0.0.1', r));
  const read2 = async (rf, p) => { rfNow = rf; const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
    try { const r = await fetch(`http://127.0.0.1:${srv2.address().port}/api/file/raw?path=${encodeURIComponent(p)}&host=h-7`, { signal: ac.signal }); return { status: r.status, bytes: Buffer.from(await r.arrayBuffer()) }; }
    catch (e) { return { status: e && e.name === 'AbortError' ? 'no answer' : 'threw ' + String((e && e.message) || e), bytes: Buffer.alloc(0) }; } finally { clearTimeout(tm); } };
  const RFS = read('src/remote-fs.js'), M2 = mutantCopies('mdimg-tilde', REPO);
  try {
    const ssh = await read2(sshOf(RemoteFs), '~/pics/d.png'), dial = await read2(dialOf(RemoteFs), '~/pics/d.png'), abs = await read2(sshOf(RemoteFs), path.join(RHOME, 'pics', 'd.png'));
    ok(ssh.status === 200 && ssh.bytes.equals(PIC) && dial.status === 200 && dial.bytes.equals(PIC) && abs.status === 200 && abs.bytes.equals(PIC),
      'a picture under the tilde on a paired machine is FOUND — over ssh (its own $HOME, once) and over the device link (its home by _devAbs) — as its absolute path is', { ssh: ssh.status, dial: dial.status, abs: abs.status });
    // RED CONTROL: the release's road (the tilde step cut): the ssh road looks in a folder named ~, the device's cat too
    const { RemoteFs: Pre } = M2.load('src/remote-fs.js', anchored(RFS, 'if (!opts.tildeDone && ', 'if (false && !opts.tildeDone && ', 'the tilde step cut'), 'notilde');
    const sshPre = await read2(sshOf(Pre), '~/pics/d.png'), dialPre = await read2(dialOf(Pre), '~/pics/d.png');
    ok(sshPre.status === 404 && dialPre.status === 404, 'RED CONTROL: without the tilde step both roads answer 404 for the same picture (the note said «could not be read»)', { sshPre: sshPre.status, dialPre: dialPre.status });

    // 主开发 r6231: AN SSH MACHINE's HOME IS ITS OUTPUT's LAST LINE, KEPT ONLY WHEN IT IS AN ABSOLUTE PATH — the pure rule, then
    // a stand-in machine whose login file prints a banner before every command's own output
    const { homeFromOutput: HO } = require(path.join(REPO, 'src/remote-fs.js'));
    const HO_ROWS = [['/home/u\n', '/home/u'], ['Welcome to box\nLast login: Sun\n/home/u\n', '/home/u'], ['Welcome\r\n/home/u\r\n', '/home/u'], [Buffer.from('motd\n/srv/u\n'), '/srv/u'],
      ['Welcome to box\n\n', null], ['Welcome to box\n', null], ['/etc/motd says hi\n\n', null], ['~\n', null], ['C:\\Users\\u\n', null], ['"$HOME"\n', null], ['/home/u\x1b[0m\n', null], ['', null], [null, null]];
    const hoBad = HO_ROWS.filter(([o, want]) => HO(o) !== want).map(([o]) => JSON.stringify(String(o)));
    ok(hoBad.length === 0, `the home is the output's LAST line, kept only when an absolute path (${HO_ROWS.length} rows: a banner first, CRLF, an empty $HOME under a banner, a word, a drive, the unexpanded name, a control character)`, hoBad);
    const BANNER = Buffer.from('Welcome to box\nLast login: Sun Nov 29 from the office\n');
    const bannerOf = (Cls, env) => { const rf = sshOf(Cls); rf._asked = 0;
      rf._run = async (id, cmd) => { if (String(cmd).includes('echo "$HOME"')) rf._asked++; return Buffer.concat([BANNER, execFileSync('sh', ['-c', cmd], { env })]); }; return rf; };
    const bk = bannerOf(RemoteFs, HOMED), bk1 = await read2(bk, '~/pics/d.png'), bk2 = await read2(bk, '~/pics/d.png');
    ok(bk._asked === 1 && bk1.status === 200 && bk1.bytes.equals(PIC) && bk2.status === 200 && bk._homes.get('h-7') === RHOME,
      'a machine whose login file prints a banner first: its home is the LAST line, the picture under the tilde FOUND, asked once and kept (witness: the banner went out with the one answer)', { asked: bk._asked, first: bk1.status, second: bk2.status, kept: bk._homes.get('h-7') });
    const bn = bannerOf(RemoteFs, { ...HOMED, HOME: '' }), bn1 = await read2(bn, '~/pics/d.png'), bn2 = await read2(bn, '~/pics/d.png');
    ok(bn._asked === 2 && !bn._homes.has('h-7') && bn1.status === 404 && bn2.status === 404,
      'a banner over an EMPTY home: nothing is kept (asked again at the next read) and the path is read as written — a banner\'s line is never the home', { asked: bn._asked, kept: bn._homes.get('h-7'), first: bn1.status });
    // RED CONTROL: the smalls' own form (the whole output trimmed) caches the banner as the home for good and finds nothing
    const { RemoteFs: Trim } = M2.load('src/remote-fs.js', anchored(RFS, `homeFromOutput(await this._run(id, RC.remoteCommand('echo "$HOME"'), { timeoutMs: 15000 }))`, `String(await this._run(id, RC.remoteCommand('echo "$HOME"'), { timeoutMs: 15000 })).trim()`, 'the whole output trimmed'), 'bannertrim');
    const bt = bannerOf(Trim, HOMED), bt1 = await read2(bt, '~/pics/d.png');
    ok(bt._asked === 1 && bt1.status === 404 && /^Welcome to box/.test(String(bt._homes.get('h-7') || '')),
      'RED CONTROL: with the whole output trimmed the banner is cached as the home for good and the picture is not found', { asked: bt._asked, status: bt1.status, kept: bt._homes.get('h-7') });
    // 主开发 r6823 (the release's pick: test-windows-device-fs §4, read on the first machine only — the hosted runner skips it):
    // AN OLD WINDOWS AGENT (no fs-portable, no `sh`) and a path under the tilde — the Windows gate FIRST: refused 409 by name
    // after its ONE probe a link, never asked its shell for the home folder (an older agent is never asked what its
    // capabilities say it cannot do)
    const fakeRes = () => { const r = { code: 200, body: null, headers: {}, headersSent: false }; r.done = new Promise((res) => { r.end = () => { r.headersSent = true; res(); }; });
      r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; r.end(); return r; };
      r.setHeader = (k, v) => { r.headers[String(k).toLowerCase()] = v; }; r.removeHeader = (k) => { delete r.headers[String(k).toLowerCase()]; }; return r; };
    const oldWinOf = (Cls) => { const asked = [];
      const INFO = { platform: 'win32', capabilities: ['run-cmd'], daemonVersion: '0.9.0' };   // ONE hello a link (the probe's cache is keyed by it, as a real link's)
      const odm = { status: () => ({ info: INFO }),
        runCmd: async (cmd, args) => { asked.push([cmd, ...args].join(' ')); throw Object.assign(new Error('this needs a POSIX shell (sh), and this Windows machine has none'), { code: 'windows_no_shell' }); } };
      return { asked, rf: new Cls({ get: (id) => ({ id, name: 'WIN-OLD', transport: 'dial' }), dataPlaneOn: () => true, deviceBounded: async () => odm }) }; };
    const ow = oldWinOf(RemoteFs), ow1 = fakeRes(), ow2 = fakeRes();
    ow.rf.downloadTo('h-7', '~/pics/d.png', ow1, { attachment: true }); await ow1.done;
    ow.rf.downloadTo('h-7', '~/pics/d.png', ow2, { attachment: true }); await ow2.done;
    ok(ow1.code === 409 && /too old to browse files on Windows/.test(String(ow1.body && ow1.body.error)) && !ow1.headers['content-disposition'] && ow2.code === 409 && JSON.stringify(ow.asked) === JSON.stringify(['sh -c exit 0']),
      'r6823: an OLD Windows agent (no fs ops, no sh) asked for a picture under the tilde — refused 409 by name, no name, after its ONE probe a link (twice asked, once probed); never asked its shell for the home', { first: [ow1.code, ow1.body], second: ow2.code, asked: ow.asked });
    // RED CONTROL: the release pick's form (the gate after the tilde): the old agent is asked `sh -c echo "$HOME"` and the answer is 502
    const { RemoteFs: NoGate } = M2.load('src/remote-fs.js', anchored(RFS, '      await this._win(id);\n      return this._devAbs(id, dm, s);', '      return this._devAbs(id, dm, s);', 'the gate after the tilde'), 'tilde-before-gate');
    const og = oldWinOf(NoGate), og1 = fakeRes();
    og.rf.downloadTo('h-7', '~/pics/d.png', og1, { attachment: true }); await og1.done;
    ok(og1.code === 502 && og.asked.includes('sh -c echo "$HOME"'), 'RED CONTROL: with the tilde resolved before the Windows gate the old agent IS asked its shell for the home and the answer is 502 (the pick\'s four red legs)', { code: og1.code, asked: og.asked });
    // r10878 (3) N5: THE INFO ROUTE OF A PAIRED MACHINE — its agent's «no such file» (the ENOENT words) is typed file_not_there, as this
    // machine's own road types it; any other failure keeps its words alone. RED (the release's catch, a copy): untyped
    const INFO_FAIL = { info: async (host, p) => { throw new Error(/sshgone/.test(p) ? `stat: cannot stat '${p}': No such file or directory` : /gone/.test(p) ? `stat ${p}: ENOENT: no such file or directory` : 'device offline'); } };   // r11638 Z3: the ssh road's own words beside the agent's
    const info2 = async (port, p) => { const r = await fetch(`http://127.0.0.1:${port}/api/file/info?path=${encodeURIComponent(p)}&host=h-7`); return { status: r.status, body: await r.json().catch(() => ({})) }; };
    rfNow = INFO_FAIL;
    const ig = await info2(srv2.address().port, '/p/gone.png'), io = await info2(srv2.address().port, '/p/other.png'), isw = await info2(srv2.address().port, '/p/sshgone.png');
    const N5_CATCH = "catch (e) { return res.status(400).json({ ...fsErrorBody(e), ...(/\\bENOENT\\b|No such file or directory/.test(String(e && e.message)) ? { code: 'file_not_there' } : {}) }); } }";
    const preRouter = M2.load('src/routes/files.js', anchored(read('src/routes/files.js'), N5_CATCH, 'catch (e) { return res.status(400).json(fsErrorBody(e)); } }', 'the info catch untyped'), 'info-untyped');
    const app3 = express(); app3.set('env', 'test'); app3.locals.safeFs = POOL; app3.locals.getRemoteFs = () => INFO_FAIL; app3.use(preRouter);
    const srv3 = http.createServer(app3); await new Promise((r) => srv3.listen(0, '127.0.0.1', r));
    let igr = null; try { igr = await info2(srv3.address().port, '/p/gone.png'); } finally { srv3.closeAllConnections?.(); await new Promise((r) => srv3.close(() => r())); }
    ok(ig.status === 400 && ig.body.code === 'file_not_there' && /ENOENT/.test(String(ig.body.error)) && isw.body.code === 'file_not_there' && io.status === 400 && io.body.code !== 'file_not_there' && io.body.error === 'device offline'
      && !!igr && igr.status === 400 && igr.body.code !== 'file_not_there',
      `a paired machine's «no such file» is typed file_not_there (${ig.body.code}), the ssh road's own words too (${isw.body.code}); another failure keeps its words alone («${io.body.error}») — RED (the release's catch, a copy): untyped (${igr && igr.body.code})`, { ig, isw, io, igr });
    // r11638 Z3: THIS MACHINE's OWN ROAD says the same code for a missing file (the same missing picture says one thing on every road) —
    // RED (the release's local catch, a copy): untyped
    {
      const LOCAL_CATCH = "  } catch (err) { res.status(err.status || 400).json({ error: err.message, ...(err && err.code === 'ENOENT' ? { code: 'file_not_there' } : {}) }); }";
      const preLocal = M2.load('src/routes/files.js', anchored(read('src/routes/files.js'), LOCAL_CATCH, '  } catch (err) { res.status(err.status || 400).json({ error: err.message }); }', 'the local info catch untyped'), 'info-local-untyped');
      const local = async (port) => { const r = await fetch(`http://127.0.0.1:${port}/api/file/info?path=${encodeURIComponent(path.join(RHOME, 'no-such-picture.png'))}`); return { status: r.status, body: await r.json().catch(() => ({})) }; };
      const il = await local(srv2.address().port);
      const app4 = express(); app4.set('env', 'test'); app4.locals.safeFs = POOL; app4.use(preLocal);
      const srv4 = http.createServer(app4); await new Promise((r) => srv4.listen(0, '127.0.0.1', r));
      let ilr = null; try { ilr = await local(srv4.address().port); } finally { srv4.closeAllConnections?.(); await new Promise((r) => srv4.close(() => r())); }
      ok(il.status >= 400 && il.body.code === 'file_not_there' && !!ilr && ilr.status >= 400 && ilr.body.code !== 'file_not_there',
        `this machine's own «no such file» says the same code (${il.status} ${il.body.code}) — RED (the release's local catch, a copy): ${ilr && ilr.body.code}`, { il, ilr });
    }
  } finally { srv2.closeAllConnections?.(); await new Promise((r) => srv2.close(() => r())); fs.rmSync(RHOME, { recursive: true, force: true }); }
}

} finally { srv.closeAllConnections?.(); await new Promise((r) => srv.close(() => r())); POOL.close(); fs.rmSync(TR, { recursive: true, force: true }); }

console.log('— the Doc window reads a picture by THE one resolver (r5724: no second copy)');
const DWM = await import(pathToFileURL(path.join(REPO, 'src/lib/doc-window-model.js')).href);
ok(DWM.localImagePath('~/x.png', '/home/u/flow/doc.md') === '~/x.png' && DWM.localImagePath('img/a.png', '/p/docs/A.md') === '/p/docs/img/a.png' && DWM.localImagePath('https://e.test/a.png', '/p/A.md') === '',
  'the Doc window\'s localImagePath (its reading pane, its export) IS mdImageTarget: a tilde is the tilde\'s now (the release read «~/x.png» as a folder beside the file)', DWM.localImagePath('~/x.png', '/home/u/flow/doc.md'));
const dwm = read('src/lib/doc-window-model.js'), dwu = read('src/lib/doc-window-ui.js');
ok(/import \{ mdImageTarget \} from '\.\/md-images\.js';/.test(dwm) && /const tg = mdImageTarget\(src, \{ filePath: docPath \}\);/.test(dwm), 'PIN: localImagePath delegates to the one resolver');
ok(/import \{ mdImageTarget, mdImageUrl, imgSource, whyFailed, mdImageWhy \} from '\.\/md-images\.js';/.test(dwu) && /const raw = node\.attrs\.src, tg = raw \? mdImageTarget\(raw, \{ filePath: path \}\) : \{ kind: 'none' \};\n\s+const kept = tg\.kind === 'keep' \? safeImageSrc\(raw\) : null;/.test(dwu) && !/joinRel|const dirOf/.test(dwu) && !/'\/api\/file\/raw/.test(dwu),
  'PIN: the Doc window\'s figure view resolves by the same resolver FIRST (safeImageSrc only on the remote road: r5841 (1)) and builds every picture\'s address by mdImageUrl (its own joinRel / dirOf copy gone)');
ok((dwu.match(/querySelectorAll\('img\[src\], img\[data-md-src\]'\)/g) || []).length === 2 && (dwu.match(/localImagePath\(imgSource\(img\), path\)/g) || []).length === 2 && !/\.loading = 'lazy'|setAttribute\('loading', 'lazy'\)/.test(dwu), // stale-pins: kept (the Doc window's lazy lines are asserted GONE — r6016)
  'PIN: the Doc window\'s reading view and its export read a local picture too (the source the one sanitizer set aside); its figure and a raw block\'s picture are asked AT THE OPEN, as at the release (r6016: a late picture moved the text under a click) — the preview alone is lazy');
ok(/else if \(kept && !kept\.startsWith\('\/\/'\)\) img\.src = kept; else \{ fig\.classList\.add\('doc-img-broken'\);/.test(dwu),
  'PIN: the Doc window\'s figure never fetches a protocol-relative picture (//host/x.png: the dashed box, as the release showed it; nothing new from another origin)');

ok(/const say = \(p, reason\) => \{ let w = fig\.querySelector\('\.doc-img-why'\);/.test(dwu) && /whyFailed\(mdImageUrl\(tg\.path, host\), host\)\.then\(\(w\) => \{ if \(fig\.isConnected\) say\(tg\.path, mdImageWhy\(t, w\.why, w\.detail\)\); \}\);/.test(dwu) && /if \(raw\) say\(raw, mdImageWhy\(t, tg\.kind === 'none' \? tg\.why : 'read'\)\);/.test(dwu),
  'PIN: the Doc window says WHY too (r5948 (2)) — a picture not shown names its path and one reason in its figure, the preview\'s words: at once for nothing to read, by the HEAD when it fails, never another origin asked again');
console.log('— its words in zh + ja');
const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
const keys = [...mi.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
const missing = keys.filter((k) => !(zh && zh[k]) || !(ja && ja[k]));
ok(keys.length >= 8 && missing.length === 0, `every word the preview says of a picture (${keys.length}) has zh + ja`, missing);

report();
