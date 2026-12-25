#!/usr/bin/env node
// test-channel-api-group — ONE CARD FOR MANY (主开发 r5730 / r5731, the owner's yes r5735; lane bl-proposals; PURE
// src/channel-api-group.js): the raw-API calls that wait, drawn as ONE card a conversation and connected account.
//   ① THE KEYS (r5731's law): the conversation and the account make the card — nothing only one vendor has (two folders,
//      two recipients, two vendors' calls of one pair: ONE card); a decided call is no line
//   ② THE LINES: in the order they came, each with its class (the hub's judge); a delete and a sensitive path ASK ALONE (on
//      the card, never in the cover); the hour's classes (an upload, a large body) — a write gets none
//   ③ THE WORDS: the bulk press says what it covers, counted by class, in en / zh / ja (the real dictionaries)
//   ④ THE BOUND: at most PRESS_MAX (25, the owner's word) lines in one press
//   ⑤ THE JUDGE: what runs is what was shown — a changed line, one that came after the draw, an asks-alone line, another
//      pair's, a gone one, another class under an hour: none runs, each said by its name
//   ⑧ row B-60d4: a storage's command its line cannot show whole (or its folder, or where it lands) asks alone, at the judge too
//   ⑥ RED CONTROLS (patched copies): a destination in the key, the digest check cut, the asks-alone rule cut, a press that
//      takes every waiting line — each turns its leg red
import { anchored } from './scratch.mjs';   // §113: the first import after node's own
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = require(path.join(ROOT, 'src/channel-api-group.js'));
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof name !== 'string' || !name) throw new TypeError('ok(condition, name): the name is a string — a swapped call'); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}`); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 600)); } };

const T0 = Date.UTC(2026, 10, 28, 9);
let seq = 0;
const call = (o = {}) => ({ id: `api-${String(++seq).padStart(12, '0')}`, status: 'pending', cred: 'docs-1', credLabel: 'Team chat & docs', conv: 'conv-1', at: T0 + seq,
  principal: { kind: 'agent', id: 'conv-1', name: 'Report helper' }, method: 'POST', host: 'open.feishu.cn', path: '/open-apis/drive/v1/files/upload_all',
  query: [], headers: {}, body: null, bodyBytes: 2400000, digest: `d${seq}`.padEnd(64, '0'), sensitive: 'upload', ...o });
const uploads = (n, o = {}) => Array.from({ length: n }, () => call(o));

console.log('① the keys: a conversation and an account');
{
  const a = call({ body: '--b\r\nContent-Disposition: form-data; name="parent_node"\r\n\r\nfolderA\r\n--b--' });
  const b = call({ body: '--b\r\nContent-Disposition: form-data; name="parent_node"\r\n\r\nfolderB\r\n--b--' });
  const mail = call({ host: 'gmail.googleapis.com', path: '/gmail/v1/users/me/messages/send', sensitive: null, bodyBytes: 3000 });
  const cards = G.cardsOf([a, b, mail]);
  ok(cards.length === 1 && cards[0].lines.length === 3, '① two uploads to two folders and a mail of ONE conversation and account are ONE card — no folder, no vendor in the key', cards.map((c) => c.lines.length));
  const other = G.cardsOf([call(), call({ cred: 'mail-1', credLabel: 'Shared mailbox' }), call({ conv: 'conv-2' })]);
  ok(other.length === 3 && new Set(other.map((c) => c.key)).size === 3, '① another account, another conversation: another card each', other.map((c) => c.key));
  const decided = G.cardsOf([call({ status: 'ran' }), call({ status: 'rejected', decidedBy: 'user' }), call()]);
  ok(decided.length === 1 && decided[0].lines.length === 1, '① a decided call is no line of the card (only the waiting ones)', decided.map((c) => c.lines.length));
}

console.log('② the lines: their classes, the asks-alone ones, the hour');
{
  const list = [...uploads(10), call({ sensitive: 'delete', method: 'DELETE', bodyBytes: 0 }), call({ sensitive: null, bodyBytes: 900 }), call({ sensitive: 'path', bodyBytes: 0 })];
  const [m] = G.cardsOf(list);
  ok(m.lines.map((l) => l.id).join() === list.map((p) => p.id).join(), '② the lines in the order the calls came', m.lines.map((l) => l.id));
  ok(m.counts.upload === 10 && m.counts.delete === 1 && m.counts.write === 1 && m.counts.path === 1, '② each line has its class — the hub\'s judge (an unflagged call is a write)', m.counts);
  ok(m.alone.length === 2 && m.cover.length === 11 && !m.cover.some((c) => m.alone.includes(c.id)) && m.coverCounts.upload === 10 && m.coverCounts.write === 1 && !m.coverCounts.delete,
    '② a delete and a sensitive path ASK ALONE: lines of the card, never in the cover', { alone: m.alone, cover: m.cover.length, coverCounts: m.coverCounts });
  ok(m.cover.every((c, i) => c.shown === list.filter((p) => !['delete', 'path'].includes(p.sensitive))[i].digest), '② the cover carries each line\'s digest as drawn (the press sends what was shown)');
  ok(JSON.stringify(m.hour) === '["upload"]' && G.cardsOf([call({ sensitive: null })])[0].hour.length === 0 && JSON.stringify(G.cardsOf([call({ sensitive: 'large-body' })])[0].hour) === '["large-body"]',
    '② the hour is offered for the classes that never offer «Always» (an upload, a large body) — a write gets none', m.hour);
  ok(m.lines[0].size === '2.3 MB' && m.lines[0].row && m.lines[0].row.what && typeof m.sig === 'string', '② a line carries its size and its row\'s words (the card model\'s own)', m.lines[0].size);
}

console.log('③ the words: what the bulk press covers, by class');
{
  const [m] = G.cardsOf([...uploads(10), call({ sensitive: null, bodyBytes: 900 })]);
  ok(G.bulkWords(m) === 'Approve these 11: 10 uploads, 1 write call', '③ en: «Approve these 11: 10 uploads, 1 write call»', G.bulkWords(m));
  const zh = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-ja.js')).href)).default;
  const tOf = (d) => (k, p) => String(d[k] !== undefined ? d[k] : k).replace(/\{(\w+)\}/g, (x, n) => (p && p[n] !== undefined ? String(p[n]) : x));
  ok(G.bulkWords(m, { t: tOf(zh), lang: 'zh' }) === '批准这 11 个：10 个上传、1 个写入请求', '③ zh, from the dictionary', G.bulkWords(m, { t: tOf(zh), lang: 'zh' }));
  ok(G.bulkWords(m, { t: tOf(ja), lang: 'ja' }) === 'この 11 件を承認：アップロード 10 件、書き込みリクエスト 1 件', '③ ja, from the dictionary', G.bulkWords(m, { t: tOf(ja), lang: 'ja' }));
  const keys = [...Object.values(G.WORDS), ...Object.values(G.HOUR_WORDS), ...Object.values(G.COUNT_WORDS).flat()];
  const missing = keys.filter((k) => zh[k] === undefined || ja[k] === undefined);
  ok(missing.length === 0, `③ every word of the card (${keys.length}) has its zh and ja row`, missing);
  ok(G.bulkWords(G.cardsOf([call({ sensitive: 'delete' })])[0]) === null, '③ a card whose every line asks alone has no bulk press');
}

console.log('④ the bound');
{
  const [m] = G.cardsOf(uploads(30));
  ok(G.PRESS_MAX === 25 && m.cover.length === 25 && m.lines.length === 30, '④ one press covers at most 25 lines (the owner\'s word); the card still lists every line', { cover: m.cover.length, lines: m.lines.length });
}

console.log('⑤ the judge: what runs is what was shown');
const judgeScene = (J) => {
  const shown = uploads(4);
  const [m] = G.cardsOf(shown);
  const changed = { ...shown[1], digest: 'e'.repeat(64) };
  const later = call(), del = call({ sensitive: 'delete' }), foreign = call({ cred: 'mail-1' }), gone = { ...shown[3], status: 'ran' };
  const items = [...m.cover, { id: del.id, shown: del.digest }, { id: foreign.id, shown: foreign.digest }, { id: m.cover[0].id, shown: m.cover[0].shown }];
  return J.judgeCover({ conv: 'conv-1', cred: 'docs-1', items }, [shown[0], changed, shown[2], gone, later, del, foreign]);
};
{
  const r = judgeScene(G), ids = (xs) => xs.length;
  ok(r.run.length === 2 && r.changed.length === 1 && r.gone.length === 1 && r.alone.length === 1 && r.foreign.length === 1 && r.after.length === 1,
    '⑤ runs ONLY the lines shown and unchanged — a changed one, a gone one, a delete, another account\'s: each by its name; the line that came after the draw is not in the press', { run: ids(r.run), changed: ids(r.changed), gone: ids(r.gone), alone: ids(r.alone), foreign: ids(r.foreign), after: ids(r.after) });
  ok(new Set(r.run).size === r.run.length, '⑤ an id pressed twice runs once');
  const mix = [call(), call({ sensitive: 'large-body' })];
  const h = G.judgeCover({ conv: 'conv-1', cred: 'docs-1', cls: 'upload', items: mix.map((p) => ({ id: p.id, shown: p.digest })) }, mix);
  ok(h.run.length === 1 && h.other.length === 1, '⑤ under an hour for ONE class, a line of another class does not run', h);
  const many = uploads(30);
  const o = G.judgeCover({ conv: 'conv-1', cred: 'docs-1', items: many.map((p) => ({ id: p.id, shown: p.digest })) }, many);
  ok(o.run.length === 25 && o.over.length === 5, '⑤ a press of more than 25 runs 25, the rest said', { run: o.run.length, over: o.over.length });
}

console.log('⑦ r5809: a call is classed by what it DOES; a missing digest; past the bound is not «after»');
{
  const ov = (v, o = {}) => call({ sensitive: null, headers: { 'X-HTTP-Method-Override': v }, ...o });
  ok(G.classOf(ov('DELETE')) === 'delete' && G.classOf(call({ method: 'DELETE', sensitive: null })) === 'delete' && G.classOf(ov('GET')) === 'other' && G.classOf(ov('PATCH')) === 'write' && G.classOf(call({ sensitive: 'frobnicate' })) === 'other',
    '⑦ a POST overriding to DELETE is a delete; a DELETE the judge left unflagged is a delete; an override the table does not know, or a class this grouping does not know, asks alone — never a write');
  const [m] = G.cardsOf([call(), ov('DELETE'), ov('GET')]);
  ok(m.cover.length === 1 && m.alone.length === 2, '⑦ …so neither rides the bulk press (the cover holds the one upload)', { cover: m.cover.length, alone: m.alone.length });
  const nd = call({ digest: null }), nd2 = call({ digest: undefined });
  const shownOf = (s) => G.judgeCover({ conv: 'conv-1', cred: 'docs-1', items: [{ id: nd.id, shown: s }, { id: nd2.id, shown: s }] }, [nd, nd2]);
  ok([null, '', 'undefined'].every((s) => shownOf(s).changed.length === 2 && shownOf(s).run.length === 0), '⑦ a record with no digest, pressed with no / an empty / the word «undefined» as its shown digest: changed, never run');
  const drawn = uploads(30), late = call();
  const [d] = G.cardsOf(drawn);
  const j = G.judgeCover({ conv: 'conv-1', cred: 'docs-1', items: d.cover, seen: d.seen }, [...drawn, late]);
  ok(j.run.length === 25 && j.over.length === 5 && j.after.length === 1 && j.after[0] === late.id, '⑦ 30 drawn, 25 pressed: the 5 drawn past the bound are «past the most one press covers», only the one that came after is «after»', { over: j.over.length, after: j.after.length });
}

console.log('⑧ row B-60d4: a storage\'s command its line cannot show whole asks alone');
const stor = (line, o = {}) => call({ method: 'RCLONE', host: 'mount:s1', path: line, sensitive: null, body: null, bodyBytes: 0, headers: { 'x-rclone-cwd': '/work/here' }, ...o });
const wholeScene = (J) => {
  const at = (n) => `copy ./a/${'x'.repeat(n - 14)} VS:b`, L = { fits: stor(at(160)), past: stor(at(161)), ended: stor('copy ./a VS:b\nin /somewhere/else'), folder: stor('copy ./a VS:b', { headers: { 'x-rclone-cwd': `/work/${'d'.repeat(200)}` } }), lands: stor('copy VS:b ./a', { headers: { 'x-rclone-cwd': '/work/here', 'x-rclone-lands': `/work/${'d'.repeat(200)}` } }) };
  const list = Object.values(L), [m] = J.cardsOf(list), nameOf = (id) => Object.keys(L).find((k) => L[k].id === id), v = J.viewOf(m, { now: T0 });
  // …and a press that names every one of them (an older page, which drew them as the card's own)
  const j = J.judgeCover({ conv: 'conv-1', cred: 'docs-1', items: list.map((p) => ({ id: p.id, shown: p.digest })) }, list);
  return { len: [L.fits.path.length, L.past.path.length], cover: m.cover.map((c) => nameOf(c.id)).join(), alone: m.alone.map(nameOf).join(), run: j.run.map(nameOf).join(), judged: j.alone.map(nameOf).join(), line: v.lines[0], chips: v.lines.map((l) => !!l.chip) };
};
{
  const r = wholeScene(G);
  ok(r.len.join() === '160,161' && r.cover === 'fits' && r.alone === 'past,ended,folder,lands' && r.run === 'fits' && r.judged === 'past,ended,folder,lands',
    '⑧ of five commands the press for many covers the one its line shows whole (160 characters): one of 161, one with a line end in it, one whose folder and one whose landing place is longer ask alone, on the card and at the judge', r);
  ok(r.line.words.includes(`rclone copy ./a/${'x'.repeat(146)} VS:b`) && !/cut;/.test(r.line.words) && JSON.stringify(r.line.under) === '["in /work/here"]' && r.chips.join() === 'false,true,true,true,true',
    '⑧ …its line holds the command to its last word, and the folder it runs in under it; the others say that they ask alone', { words: r.line.words, under: r.line.under, chips: r.chips });
  const zhDict = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-zh.js')).href)).default, tz = (k, p) => String(zhDict[k] !== undefined ? zhDict[k] : k).replace(/\{(\w+)\}/g, (x, n) => (p && p[n] !== undefined ? String(p[n]) : x));
  const cjk = G.viewOf(G.cardsOf([stor('copy ./资料 备份:月报')])[0], { now: T0, t: tz, lang: 'zh' }).lines[0].words;
  ok(cjk.includes('copy ./资料 备份:月报'), '⑧ the space between two names in Chinese characters stays: it parts them (the words of a vendor\'s call lose theirs)', cjk);
  // the words that stand before the folder and the landing place are the card's own: said in the page's language, the paths as they are
  const jaDict = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-ja.js')).href)).default, tj = (k, p) => String(jaDict[k] !== undefined ? jaDict[k] : k).replace(/\{(\w+)\}/g, (x, n) => (p && p[n] !== undefined ? String(p[n]) : x));
  const pull = stor('copy VS:b ./a', { headers: { 'x-rclone-cwd': '/work/in here', 'x-rclone-lands': '/srv/lands at/a or /data/a; the files it replaces go to /srv/old' } }), under = (t, lang) => G.viewOf(G.cardsOf([pull])[0], { now: T0, ...(t ? { t, lang } : {}) }).lines[0].under.join('|');
  const said = { en: under(), zh: under(tz, 'zh'), ja: under(tj, 'ja') };
  ok(said.en === 'in /work/in here|lands at /srv/lands at/a or /data/a; the files it replaces go to /srv/old' && said.zh === '在 /work/in here 里运行|保存到 /srv/lands at/a 或 /data/a；被替换的文件移到 /srv/old' && said.ja === '/work/in here で実行|保存先: /srv/lands at/a または /data/a。置き換えられるファイルの移動先: /srv/old', '⑧ the folder and the landing place under a command are said in the page\'s language to the line\'s end (en, zh, ja); the paths stand as they are', said);
  const plain = G.viewOf(G.cardsOf([call(), call({ sensitive: null, bodyBytes: 900 })])[0], { now: T0 });
  ok(plain.lines.every((l) => l.under.length === 0 && !l.alone), '⑧ a vendor\'s call has no such line and is covered as before', plain.lines.map((l) => [l.under, l.alone]));
}

console.log('⑥ red controls (patched copies)');
{
  const SRC = fs.readFileSync(path.join(ROOT, 'src/channel-api-group.js'), 'utf8'), M = mutantCopies('channel-api-group', ROOT);
  const KeyDest = M.load('src/channel-api-group.js', anchored(SRC, "String((p && p.cred) || '')]);", "String((p && p.cred) || ''), String((p && p.body) || '')]);", 'a destination in the key'), 'key-dest');
  const a = call({ body: 'parent_node=folderA' }), b = call({ body: 'parent_node=folderB' });
  ok(KeyDest.cardsOf([a, b]).length === 2, 'RED ① a vendor\'s notion in the key (the body\'s folder): two cards for one conversation and account');
  const NoDigest = M.load('src/channel-api-group.js', anchored(SRC, "if (!it.shown || !p.digest || String(it.shown) !== String(p.digest)) { out.changed.push(id); continue; }", '', 'the digest check cut'), 'no-digest');
  ok(judgeScene(NoDigest).run.length === 3, 'RED ⑤ the digest check cut: a line that changed after it was shown RUNS');
  const NoAlone = M.load('src/channel-api-group.js', anchored(SRC, 'const asksAlone = (cls) => ALONE.includes(cls);', 'const asksAlone = (cls) => false;', 'the asks-alone rule cut'), 'no-alone');
  ok(judgeScene(NoAlone).run.length === 3 && G.cardsOf([call({ sensitive: 'delete' })])[0].cover.length === 0 && NoAlone.cardsOf([call({ sensitive: 'delete' })])[0].cover.length === 1,
    'RED ② ⑤ the asks-alone rule cut: a delete rides the bulk press and RUNS');
  const NoEmpty = M.load('src/channel-api-group.js', anchored(SRC, "if (!it.shown || !p.digest || String(it.shown) !== String(p.digest))", "if (String(it.shown) !== String(p.digest))", 'only the missing-digest guard cut'), 'no-empty');
  const nd = call({ digest: undefined });
  ok(NoEmpty.judgeCover({ conv: 'conv-1', cred: 'docs-1', items: [{ id: nd.id, shown: 'undefined' }] }, [nd]).run.length === 1, 'RED ⑦ only the missing-digest guard cut: a record with NO digest RUNS on the word «undefined»');
  const NoOverride = M.load('src/channel-api-group.js', anchored(SRC, "  for (const [k, v] of Object.entries(h)) if (OVERRIDE_HEADERS.includes(String(k).toLowerCase())) return String(v == null ? '' : v).trim().toUpperCase();\n", '', 'the override reading cut'), 'no-override');   // the header never read: the call is its method alone
  ok(NoOverride.classOf(call({ sensitive: null, headers: { 'X-HTTP-Method-Override': 'DELETE' } })) === 'write', 'RED ⑦ the override reading cut: a POST overriding to DELETE is a plain write (the bulk press would cover it)');
  const CutToo = M.load('src/channel-api-group.js', anchored(SRC, 'const aloneOf = (p) => asksAlone(classOf(p)) || !C.wholeOnLine(p);', 'const aloneOf = (p) => asksAlone(classOf(p));', 'the whole-on-its-line rule cut'), 'cut-too');
  { const c = wholeScene(CutToo); ok(c.run === 'fits,past,ended,folder,lands' && c.alone === '', 'RED ⑧ the rule cut: the press for many runs four commands whose line did not show them whole', c); }
  const TakeAll = M.load('src/channel-api-group.js', anchored(SRC, 'for (const it of Array.isArray(press && press.items) ? press.items : []) {', 'for (const it of (list || []).filter(Boolean).map((q) => ({ id: q.id, shown: q.digest }))) {', 'a press that takes every waiting line'), 'take-all');
  const tr = judgeScene(TakeAll);
  ok(tr.after.length === 0 && tr.run.length >= 3, 'RED ⑤ a press that takes every waiting line: the line that came AFTER the card was drawn runs', tr);
}

console.log(fail ? `FAILED: ${fail} of ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
