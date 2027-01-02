#!/usr/bin/env node
// ONE NAME FOR ONE THING IN CHINESE (主开发 r20173). The same thing had two or three names on the page: 机器 / 电脑 / 设备, agent / 代理 / 智能体, 会话 / 对话. This script gives every Chinese sentence
// of the product the one name of int359/team/UI-WORDS.md, all at once, and it stays as the check that no older name comes back.
//   node scripts/zh-names.mjs            what is left of the older names, sentence by sentence; exit 1 when a sentence outside the exceptions holds one
//   node scripts/zh-names.mjs --write    write the names into the three places Chinese is written: the dictionary, the card page, and the few sentences inside the code
// A second --write changes not one line: a name is only ever replaced by one no rule replaces.
// The ENGLISH stays and the code stays; the English sentence is what tells which thing is meant (a «proxy» stays 代理, a «sign-in session» stays 登录会话). What the English cannot tell is in
// scripts/zh-names-exceptions.mjs: words of a sentence written by hand (SAY), or an older word that means another thing there (KEEP, with its reason).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { trackedFiles } from './tracked-files.mjs';
import { SAY, KEEP, ON_HUB } from './zh-names-exceptions.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HAN = '\\u3400-\\u9fff';

/** What is no word of a sentence: a parameter, a command, a path, a product's own name. It is set aside while the rules read the sentence. */
const ASIDE = /vibespace-[\w-]+(?: [a-z]+)+(?=[）),，。；\s]|$)|\{\w+\}|`[^`]*`|<[^>]*>|https?:\/\/[^\s，。）]+|[\w./~@-]*(?:agent|hub|session)[-_./\w]*[-_./]\w+|[\w./~@-]+[-_./@](?:agents?|hub)\b[\w./-]*|--[\w-]+|Claude Agent|Agent SDK|AgentCore|Agents API/gi;

/** The Latin word in a Chinese sentence: never a part of a name or a path; a «/» beside a Chinese word is no path. */
const AGENT = '(?<![\\w.-]|[\\w.~]/)[Aa]gents?(?![\\w-]|/\\w)';
/** Which thing the English sentence names. */
const PROXY = /\bprox(?:y|ies|ied|ying)\b/i;
const DEVICE_AGENT = new RegExp([
  /\bdevice(?:[’']s)? agents?\b/, /\bVibeSpace(?:[’']s)? (?:own )?agents?\b(?! tools| integration)/, /\b(?:machine|computer|host|box)(?:[’']s)? (?:own )?(?:VibeSpace |device )?agents?\b/, /\{(?:machine|host|name)\}[’']s (?:own )?(?:VibeSpace |device )?agent\b/,
  /\bagent (?:\{(?:from|v|version)\}|updates?\b|build\b|code\b|setting\b)/, /\bagents? (?:dialing|holding (?:it|its|this|that|the same command))\b/, /\bagent (?:on|at) (?:it\b|that (?:machine|computer)|the machine|this machine|\{(?:machine|host)\})/, /\blaunchd agent\b/, /\bagent installs?\b/, /\bneeds the agent upgraded\b/, /\bagent[’']s service setting\b/, /\blaunch item and the agent\b/, /\bfirst agent that answered\b/, /\bruns a newer agent\b/,
  /\bthat machine was lost, or its agent\b/, /\bthis agent cannot run them on Windows\b/, /\bagent is too old to show the helper\b/, /\bagent runs (?:this machine[’']s own|a|the) Node\b/,
  /\b(?:its|the|first|next|older|extra|new) agent\b.*\b(?:device key|dial(?:s|-out|ing)?|pairing|install command|installer|launch item)\b/, /\b(?:device key|dial(?:s|-out)?|pairing|install command|installer)\b.*\b(?:its|the|first|next|older|an?) agent\b/,
  /\b(?:restart|stop|update|reinstalled|upgrade)s? (?:its|the|that) agent\b/, /\bprove (?:a|the|its) (?:device )?key\b/, /\bits agent (?:may still run there|proved|did not prove|showed|is older and cannot say|could not update)\b/,
].map((r) => r.source).join('|'), 'i');
/** The kinds of session that are no conversation: a terminal's, a sign-in's, a desktop's, a browser's. */
const OTHER_SESSION = 'terminal|终端|登录|桌面|显示|浏览器|邮件|Wayland|X11|SSH|tmux|RemoteApp|管理用户', OWN_SESSION = new RegExp(`(?:${OTHER_SESSION}) ?会话`, 'g');

/** An automation key is told from every other key by its English: what it is granted to, its row in the Vault window, its reach. An API key, a provider's, a release key are none. */
const LATIN_KEY = '(?<![\\w./-])[Kk]eys?(?![\\w/-])';
const OTHER_KEY = /\b(?:API|access|secret|release|public|private|SSH|host|device|preset|credential) keys?\b|\bkey (?:helper|value|=)|\bkey = |\.ppk\b|\bDropline\b|\bOpen(?:AI|Router)\b|\bcluster\b|\b(?:at|to) (?:its|the) provider\b|\bkeys file\b|\bown key\b|\bmaster\b|\bAdd key\b|\bShow key\b|\bread the key\b/i;
const AUTOMATION_KEY = (en) => /\bautomation keys?\b/i.test(en) || (/\bkeys?\b/i.test(en.replace(/\{keys?\}/g, '')) && !OTHER_KEY.test(en) && /\bgrants?(?:ed)?\b|\bVault window\b|\breach(?:es)?\b|\b(?:this|the|its|a|that|no|one|per) key(?:[’']s)?\b|\bwas refused\b|\bused “/i.test(en));
/** Quotes are “ ” and, inside them, ‘ ’ — whatever stood there: 「 」, 『 』, « », and a straight pair round Chinese or round one name. A sentence whose pairs do not close is left for a person. */
/** …and a sentence that gives a line of a settings file ("name": …) or a sum of texts (… + ".POST." + …) to be copied keeps every straight pair it has (审查, 01-02: a value beside an address, two values of one setting). */
const COPIED = /"[\w.-]+"\s*:|\+ ?"|" ?\+/;
const OPENS = '「『“«', CLOSES = '」』”»';
const QUOTE_BLANK = new RegExp(`(?<=[${HAN}]) (?=“)|(?<=”) (?=[${HAN}])`, 'g');
export function quotes(s0) {
  const kept = [], s = s0.replace(/`[^`]*`|<[^>]*>/g, (m) => `\ue001${kept.push(m) - 1}\ue001`), back = (x) => x.replace(/\ue001(\d+)\ue001/g, (_, i) => kept[i]);   // (typed text and markup stand aside)
  const pairs = (x) => { let at = 0, o = ''; for (const m of x.matchAll(/"([^"]*)"/g)) { const body = m[1].replace(/\{\w+\}/g, ''), code = !m[1] || /[{}[\]]/.test(body) || /^\s*:/.test(x.slice(m.index + m[0].length)) || /(?:":\s*|\w:|=)$/.test(x.slice(0, m.index)); o += x.slice(at, m.index) + (code ? m[0] : `“${m[1]}”`); at = m.index + m[0].length; } return o + x.slice(at); };   // (a pair of a command or of a file's text stays as it is typed)
  const u = COPIED.test(s) ? s : pairs(s); let depth = 0, out = '';
  for (const c of u) { if (OPENS.includes(c)) { depth++; out += depth % 2 ? '“' : '‘'; } else if (CLOSES.includes(c)) { if (!depth) return s0; out += depth % 2 ? '”' : '’'; depth--; } else out += c; }
  return depth ? s0 : back(out.replace(QUOTE_BLANK, ''));
}
/** A Latin word stands off from Chinese by a blank; the Chinese name that takes its place does not. */
const TIGHT = ['智能体程序', '(?:管理|子)?智能体', '设备服务', '(?:自动化)?密钥', '浏览器配置'].map((name) => new RegExp(`(?<=[${HAN}，。；：、（「“」”]) (?=${name})|(?<=${name}) (?=[${HAN}，。；：、）」”「“])`, 'g'));
/** The device VibeSpace runs on is «Hub» in a list and «Hub 所在设备» in a sentence (主开发 r20212): on a phone 本机 reads as the phone. What VibeSpace keeps or counts itself is the hub's own: «Hub». */
const HUB_ITSELF = /\b(?:this|the) hub\b|\b(?:saved|stored) here\b|\bsaved (?:results|message|copy)\b|\b(?:requests|copy) here\b/i, ON_HUB_SET = new Set(ON_HUB);
/** What is said to stand on the hub, without its device being named. */
const ON_THE_HUB = 'CLI|Claude|DNS|PATH|VNC|strace|全局|登录(?!照)|锁|解析器|托管|磁盘|新版本|另一个|绝对路径|路径|共享|终端|用户 systemd|浏览器配置|凭据目录|localhost|\ue000';
/** A Latin word and a Chinese one beside it stand off by a blank. */
const beside = (name) => (...a) => { const s = a.at(-1), at = a.at(-2), han = new RegExp(`[${HAN}]`); return `${han.test(s[at - 1] || '') && /^\w/.test(name) ? ' ' : ''}${name}${(/\w$/.test(name) ? han : /[\w\ue000]/).test(s[at + a[0].length] || '') ? ' ' : ''}`; };
/** The rules, in their order. `when` reads the English sentence; what it leaves is for the next rule, or for the exceptions. */
export const RULES = [
  { name: 'the window Manage agents', from: /Manage [Aa]gents/g, to: '管理智能体' },
  { name: 'subagent', from: /子 ?[Aa]gents?(?![\w-])|(?<![\w-])[Ss]ub-?agents?(?![\w-])|子代理/g, to: '子智能体' },
  { name: 'device agent', from: /设备代理(?:程序)?|VibeSpace 的?代理(?:程序)?/g, to: (m) => (m.startsWith('VibeSpace') ? 'VibeSpace 设备服务' : '设备服务'), when: (en) => !PROXY.test(en) },
  { name: 'device agent, by its English', from: new RegExp(`代理程序|代理|${AGENT}`, 'g'), to: '设备服务', when: (en) => DEVICE_AGENT.test(en) && !PROXY.test(en) },
  { name: 'agent', from: new RegExp(AGENT, 'g'), to: '智能体' },
  { name: 'agent, called 代理', from: /(?<!浏览器|上游|反向|网络|内置|放行)代理(?!服务器|地址|链|端口)/g, to: '智能体', when: (en) => /\b(?:sub-?)?agents?\b|\bparent\b/i.test(en) && !PROXY.test(en) },
  { name: 'this machine', from: /(?:此|本)(?:机器(?!人|翻译|学习)|电脑)/g, to: '这台设备' },
  { name: 'machine', from: /机器(?!人|翻译|学习)|电脑/g, to: '设备' },
  { name: 'the device of the hub, called this one', from: /这台设备/g, to: '本机', when: (en) => ON_HUB_SET.has(en) },
  { name: 'the device of the hub, in its one form', from: /Hub 所在的设备/g, to: 'Hub 所在设备' },
  { name: 'the hub, in a list', from: /^本机$|(?<=[「“"«])本机(?=[」”"»])/g, to: 'Hub' },
  { name: 'the hub\'s, in a list', from: /^本机的$|(?<=[「“"«])(?:本机|这台设备)的(?=[」”"»])/g, to: 'Hub 的' },
  { name: 'the hub itself', from: /本机/g, to: beside('Hub'), when: (en) => HUB_ITSELF.test(en) },
  { name: 'on the hub and nowhere else', from: /仅限本机( ?使用)?/g, to: (m, use) => (use ? '仅限在 Hub 上使用' : '仅在 Hub 上') },
  { name: 'the hub\'s own sign-in', from: /本机(?=自[身己]的? ?(?:CLI|登录|浏览器|Antigravity))/g, to: beside('Hub') },
  { name: 'what stands on the hub', from: new RegExp(`本机上?的 ?(?=${ON_THE_HUB}|是|、)|(?<!在)本机 ?(?=${ON_THE_HUB})`, 'g'), to: beside('Hub 上的') },
  { name: 'on the device of the hub', from: /(?<=[在留])本机(?![上的自之（或])/g, to: beside('Hub 所在设备上') },
  { name: 'the device of the hub', from: /本机/g, to: beside('Hub 所在设备') },
  { name: 'the device of the hub, named twice', from: new RegExp(`(?<=Hub 所在设备[^]*?[${HAN}]) Hub 所在设备(?: (?=[${HAN}]))?|(?<=Hub 所在设备[^]*)Hub 所在设备`, 'g'), to: '那台设备', when: (en) => !/\b(?:that|other|another|the remote) (?:machine|computer|device|host)|\{(?:machine|host)\}/i.test(en) },
  { name: 'its device agent, once', from: /(?<![台此该本])设备的?设备服务/g, to: '设备服务' },
  { name: 'conversation', from: new RegExp(`(?<!(?:${OTHER_SESSION}) ?)会话`, 'g'), to: '对话', when: (en) => !/\bthreads?\b/i.test(en) || /\b(?:session|conversation|chat)s?\b/i.test(en) },
  { name: 'chat session', from: /对话对话/g, to: '对话' },
  { name: 'chat session, where no terminal stands against it', from: /聊天对话/g, to: '对话', when: (en) => !/\bterminals?\b/i.test(en) },
  { name: 'artifact', from: /产出/g, to: '产物', when: (en) => /\bartifacts?\b/i.test(en) },
  { name: 'artifact, counted', from: /项产物/g, to: '个产物' },
  { name: 'hub', from: new RegExp(`(?<=[${HAN}])中枢(?=[${HAN}])`, 'g'), to: ' Hub ' },
  { name: 'hub, beside a mark', from: new RegExp(`(?<=[${HAN}])中枢`, 'g'), to: ' Hub' },
  { name: 'hub, first', from: new RegExp(`中枢(?=[${HAN}])`, 'g'), to: 'Hub ' },
  { name: 'hub, alone', from: /中枢|(?<![\w./@-])hub(?![\w./@-])/g, to: 'Hub' },
  { name: 'account', from: /[账帐]户|帐号/g, to: '账号' },
  { name: 'allow', from: /放行/g, to: '允许' },
  { name: 'harness', from: /(?<![\w./-])[Hh]arness(?:es)?(?![\w/-])/g, to: '智能体程序' },
  { name: 'automation key', from: /自动化 ?[Kk]eys?(?![\w/-])/g, to: '自动化密钥' },
  { name: 'automation key, said shortly', from: new RegExp(LATIN_KEY, 'g'), to: '密钥', when: AUTOMATION_KEY },
  { name: 'key of a service', from: new RegExp(`钥匙(?!串)|(?<!→ |→ API |Access |Secret |“)${LATIN_KEY}(?! =| helper|）|\\.\\w)`, 'g'), to: '密钥', when: (en) => /\bkeys?\b/i.test(en) && !/\blike a key\b|\+ key\b/i.test(en) },
  { name: 'browser profile', from: /(?:浏览器 ?)?(?:档案|(?<!CLI )配置文件(?!夹)|(?<![\w./-])[Pp]rofiles?(?![\w/-]))/g, to: '浏览器配置', when: (en) => /\bprofiles?\b/i.test(en) },
];
/** What an older name looks like, for the check: every one of them, whatever it means. */
export const OLDER = new RegExp(`子?代理|${AGENT}|机器(?!人|翻译|学习)|电脑|会话|产出|中枢|(?<![\\w./@-])hub(?![\\w./@-])|[账帐]户|帐号|放行`, 'g');

/** A file is read only when it holds an older name beside Chinese at all: most hold none, and a parse of every file would cost seconds. */
const IN_CHINESE = new RegExp(`${OLDER.source.split('|').filter((x) => /[\u4e00-\u9fff]/.test(x)).join('|')}|[${HAN}] ?(?:[Aa]gents?|hub)(?![\\w/-])|(?<![\\w./-])(?:[Aa]gents?|hub) ?[${HAN}]`);
/** …or a Chinese sentence with quotes of another kind: read over the text without its comments, which hold thousands. */
const IN_QUOTES = (src) => /[「」『』]/.test(src) && /(['"`])(?:(?!\1|\n).)*[\u4e00-\u9fff](?:(?!\1|\n).)*[「」『』](?:(?!\1|\n).)*\1/.test(src.replace(/^\s*(?:\/\/|\*|\/\*).*$|\s\/\/\s.*$/gm, ''));
const aside = (s, keep = null) => { const kept = [], own = keep ? new RegExp(`${keep.words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|${ASIDE.source}`, 'gi') : ASIDE; return [s.replace(own, (m) => { kept.push(m); return `\ue000${String.fromCharCode(0xe100 + kept.length - 1)}`; }), (t) => t.replace(/\ue000([\ue100-\uefff])/g, (_, c) => kept[c.charCodeAt(0) - 0xe100])]; };
/** One Chinese sentence with today's names, by its English: the rules go over it until it is at rest, so a second run finds nothing to do. */
export function zhName(en, zh) { const k = `${en}\0${zh}`; let v = NAMED.get(k); if (v === undefined) NAMED.set(k, v = atRest(en, zh)); return v; }
/** …each worked out once: the check asks for one sentence a dozen times */
const NAMED = new Map();
function atRest(en, zh) { let s = zh; for (let i = 0; i < 5; i++) { const n = once(en, s); if (n === s) return s; s = n; } throw new Error(`zh-names: «${en}» never comes to rest`); }
function once(en, zh) {
  let s = zh;
  for (const [from, to] of SAY[en] || []) s = s.replace(from, to);
  const [body, back] = aside(s, KEEP[en]); s = body;
  for (const r of RULES) if (!r.when || r.when(en)) s = s.replace(r.from, r.to);
  for (const r of TIGHT) s = s.replace(r, '');
  return back(quotes(s));
}
/** The older names a sentence still holds and no exception explains: [] when it is as it should be. */
export function olderIn(en, zh) {
  if (zhName(en, zh) !== zh) return ['a rule would change it'];
  const [body] = aside(zh, KEEP[en]);
  return (body.replace(OWN_SESSION, '').match(OLDER) || []).filter((w) => !(w === '代理' && PROXY.test(en)) && !(w === '会话' && /\bthreads?\b/i.test(en) && !/\b(?:session|conversation|chat)s?\b/i.test(en)) && !(w === '产出' && !/\bartifacts?\b/i.test(en)));
}

/** Every Chinese sentence of a file with its English and where it stands: [{ en, zh, start, end, quote }]. `kind` says how the file holds them. */
const { parse } = require('acorn');
/** The sentences written inside the code (a page drawn before the dictionary is there, a notice the server says): every Chinese literal of a file, its comments not read, and no English sentence that names a Chinese label. Their 代理 is the proxy in front of VibeSpace. */
const IN_CODE = 'proxy', CHINESE = (s) => !/[\u3040-\u30ff]/.test(s) && (s.match(/[\u4e00-\u9fff]/g) || []).length * 2 > (s.replace(/\{\w+\}/g, '').match(/[A-Za-z]/g) || []).length;
const str = (n) => (n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : n && n.type === 'TemplateLiteral' && n.quasis.length === 1 ? n.quasis[0].value.cooked : null);
const keyOf = (p) => (p.key ? p.key.name ?? p.key.value : null);
export function sentences(src, kind, at = 0) {
  const read = (sourceType) => parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true }), out = []; let ast;
  try { ast = read('module'); } catch { ast = read('script'); }
  const put = (en, n) => { const zh = str(n); if (zh !== null) out.push({ en, zh, start: at + n.start, end: at + n.end, quote: src[n.start] }); };
  const walk = (n, name) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) walk(x, name); return; }
    if (kind === 'code') {
      const zh = n.type === 'TemplateElement' ? n.value.raw : n.type === 'Literal' && typeof n.value === 'string' ? n.value : null;
      if (zh !== null && CHINESE(zh)) out.push({ en: IN_CODE, zh, start: at + n.start, end: at + n.end, quote: n.type === 'TemplateElement' ? '' : src[n.start] });
    } else if (n.type === 'ObjectExpression') {
      const props = n.properties.filter((p) => p.type === 'Property'), by = new Map(props.map((p) => [keyOf(p), p.value]));
      if (kind === 'dictionary') { for (const p of props) put(String(keyOf(p)), p.value); return; }
      if (by.has('zh') && str(by.get('zh')) !== null) put(str(by.get('en')) ?? name ?? '', by.get('zh'));
      for (const p of props) walk(p.value, String(keyOf(p)));
      return;
    }
    for (const k of Object.keys(n)) if (!['type', 'start', 'end', 'raw', 'regex'].includes(k) && n[k] && typeof n[k] === 'object') walk(n[k], name);
  };
  walk(ast.body, null);
  return out;
}
const quoted = (s, q) => { if (!q) return s; const body = JSON.stringify(s).slice(1, -1); return q === '"' ? `"${body}"` : q === '`' ? `\`${s.replace(/[`\\]|\$\{/g, '\\$&')}\`` : `'${body.replace(/\\"/g, '"').replace(/'/g, "\\'")}'`; };
/** A file with today's names: only the sentences whose name changes are written anew. */
export function renamed(src, rows) {
  const parts = []; let from = 0, n = 0;   // (put together once: a file of two million signs cut anew for each of five thousand sentences took seconds)
  for (const r of [...rows].sort((a, b) => a.start - b.start)) { const zh = zhName(r.en, r.zh); if (zh === r.zh) continue; parts.push(src.slice(from, r.start), quoted(zh, r.quote)); from = r.end; n++; }
  return { out: parts.join('') + src.slice(from), n };
}

/** The card page lets one script run, by the hash of its text (its policy's line in the head): a sentence given another name is another text. */
export function rehashed(page) {
  const script = (/<script>([\s\S]*?)<\/script>/.exec(page) || [])[1];
  return script === undefined ? page : page.replace(/(script-src ')sha256-[^']+(')/, (_, a, b) => `${a}sha256-${createHash('sha256').update(script).digest('base64')}${b}`);
}

/** Chinese of the code that an agent reads, and no page shows: what the head of a team is told, the manual's lines about the vault. */
const NOT_ON_THE_PAGE = ['src/team-introduction.js', 'src/vault-kinds.js'];
/** The places Chinese is written in. */
export function places(repo = REPO) {
  const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8'), list = [];
  const dict = read('src/lib/i18n-zh.js'); list.push({ file: 'src/lib/i18n-zh.js', src: dict, rows: sentences(dict, 'dictionary') });
  const card = read('public/card.html'), from = card.indexOf('<script>') + 8, to = card.indexOf('</script>', from); list.push({ file: 'public/card.html', src: card, rows: sentences(card.slice(from, to), 'page', from) });
  const files = trackedFiles(repo, 'src').filter((f) => /\.js$/.test(f) && !NOT_ON_THE_PAGE.includes(f) && !/\/i18n-(?:zh|ja)\.js$|\.generated\.js$/.test(f));
  for (const f of files) { const src = read(f); if (!IN_CHINESE.test(src) && !IN_QUOTES(src)) continue; const rows = sentences(src, 'code'); if (rows.length) list.push({ file: f, src, rows }); }
  return list;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const write = process.argv.includes('--write'); let left = 0;
  for (const p of places()) {
    if (write) { const { out, n } = renamed(p.src, p.rows); if (n) fs.writeFileSync(path.join(REPO, p.file), p.file === 'public/card.html' ? rehashed(out) : out); console.log(`${p.file}: ${n} of ${p.rows.length} sentences given today's names`); continue; }
    for (const r of p.rows) { const w = olderIn(r.en, r.zh); if (!w.length) continue; left++; if (left <= 200) console.log(`${p.file} «${w.join(' ')}» ${r.en.slice(0, 120)} → ${r.zh.slice(0, 160)}`); }
  }
  if (write) console.log('then: node scripts/test-ui-language.mjs --lower (a row that was still English and holds a Chinese name now leaves that list), and node scripts/zh-names.mjs, which finds nothing');
  if (!write) { console.log(left ? `${left} sentences hold an older name` : 'no older name is left'); process.exit(left ? 1 : 0); }
}
