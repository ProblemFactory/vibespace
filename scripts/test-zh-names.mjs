#!/usr/bin/env node
// ONE NAME FOR ONE THING IN CHINESE (主开发 r20173) — scripts/zh-names.mjs, its rules and its exceptions.
//  ① the rules, one scene a name: what the English sentence names decides, and what means another thing stays
//  ② over every Chinese sentence of the product (the dictionary, the card page, the sentences inside the code): after the rules no older name is left that no exception explains, and a second run changes nothing
//  ③ what is written: until the one run that gives the names, the product holds thousands of the older ones and this leg only says so; from that run on not one may come back
//  ④ the exceptions are alive: each names a sentence the product has, and words that stand in it
//  ⑥ every list of devices says which one VibeSpace runs on: «Hub» alone tells nobody who never saw the page
//  ⑤ the red copies: without the rule by the English, without the exceptions, and with one older name written back
import './scratch.mjs';   // FIRST of the lib imports (B-ba47); nothing is started here
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { trackedFiles } from './tracked-files.mjs';
import { zhName, olderIn, places, renamed, rehashed, sentences, RULES } from './zh-names.mjs';
import { SAY, KEEP, READ, ON_HUB } from './zh-names-exceptions.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker({ whole: true }), { STORED_WORDS_LEGACY } = createRequire(import.meta.url)('../src/foryou-actions.js');

console.log('① the rules, a scene a name');
const SCENES = [
  ['The agent asks you: {words}', 'agent 请你：{words}', '智能体请你：{words}', 'agent, and the blank beside it goes'],
  ['{n} unfinished agent(s)', '{n} 个 agent 未完成', '{n} 个智能体未完成', 'agent, counted'],
  ['By subagent {name}', '子代理 {name}', '子智能体 {name}', 'subagent'],
  ['Agents use agent-browser here; {agent} waits', 'agent 在这里用 agent-browser；{agent} 在等', '智能体在这里用 agent-browser；{agent} 在等', 'a command and a parameter are no word of the sentence'],
  ['{machine}’s VibeSpace agent is too old', '{machine} 上的 VibeSpace 代理太旧', '{machine} 上的 VibeSpace 设备服务太旧', 'the program VibeSpace runs on a machine'],
  ['Update its agent: the agent there is older than its device key', '请更新它的代理', '请更新它的设备服务', 'the same program, told by what the English says of it'],
  ['That machine was lost, or its agent was restarted or updated', '那台机器的代理重启或更新了', '那台设备的设备服务重启或更新了', 'the same program again (审查): it is no agent of a conversation that restarts'],
  ['Used as this address (reverse mounts, agent installs)', '（反向挂载、远程 agent 安装）', '（反向挂载、远程设备服务安装）', 'and what is installed on a machine'],
  ['No chat session is open', '没有打开的聊天会话', '没有打开的对话', 'a chat session is a conversation, said once'],
  ['The lead runs in a terminal, but only a chat can lead', '组长在终端中运行，而只有聊天会话可担任组长', '组长在终端中运行，而只有聊天对话可担任组长', '…but where a terminal stands against it the chat is named: «only a conversation can lead» would say nothing'],
  ['The agent goes through a proxy', 'agent 经由代理上网', '智能体经由代理上网', 'a proxy stays 代理'],
  ['Asking the machine…', '正在问这台机器…', '正在问这台设备…', 'machine'],
  ['Shortcuts stay with this computer', '快捷键留在这台电脑上', '快捷键留在这台设备上', 'computer'],
  ['The bot answered', '机器人回答了', '机器人回答了', '机器人 is a bot, no machine'],
  ['Session ended', '会话已结束', '对话已结束', 'session, as a conversation'],
  ['This machine has no desktop session', '这台机器没有桌面会话', '这台设备没有桌面会话', 'a desktop session is no conversation'],
  ['{n} threads could not be read', '{n} 个会话没能读取', '{n} 个会话没能读取', 'a mail thread is no conversation'],
  ['Artifacts · {n}', '产出 · {n}', '产物 · {n}', 'artifact'],
  ['The files the conversation made', '这个对话产出的文件', '这个对话产出的文件', '产出 as a verb stays'],
  ['the hub restarted before its answer', '在它回答之前，中枢重启了', '在它回答之前，Hub 重启了', 'hub, called 中枢'],
  ['via the hub', '经 hub 中转', '经 Hub 中转', 'hub'],
  ['Use the account’s', '沿用账户的设置', '沿用账号的设置', 'account'],
  ['Allow everything, never ask', '全部放行，不问', '全部允许，不问', 'allow'],
  // (r20204, 2027-01-02)
  ['{who} wants to use the automation key "{key}"', '{who} 想用自动化 key「{key}」', '{who} 想用自动化密钥“{key}”', 'an automation key'],
  ['The key was revoked — mint a new one in the Vault window', '这把 key 已撤销', '这把密钥已撤销', 'the same, said shortly: the Vault window tells it'],
  ['Add API key…', '添加 API key…', '添加 API 密钥…', 'the key of a service, the same word'],
  ['Or paste a key: create one at dropline.fish.audio/app → API keys (it is shown once)', '或者粘贴一个 key：在 dropline.fish.audio/app → API keys 创建', '或者粘贴一个密钥：在 dropline.fish.audio/app → API keys 创建', '…a provider’s too; what its own page is called stays'],
  ['Use a key of my own', '用我自己的钥匙', '用我自己的密钥', '…and where it was called 钥匙'],
  ['Share link — treat it like a key', '分享链接——请当作钥匙保管', '分享链接——请当作钥匙保管', 'a link that is like a key to a door is no key'],
  ['Convert the .ppk key first: puttygen key.ppk -o key.pem', '请先转换 .ppk 密钥：puttygen key.ppk -o key.pem', '请先转换 .ppk 密钥：puttygen key.ppk -o key.pem', 'the name of a file in a command stays'],
  ['Extra options (key = value per line)', '额外选项（每行一条 key = value）', '额外选项（每行一条 key = value）', 'and the word in a form that is typed'],
  ['Listed by {harness}, not reported by this harness', '由 {harness} 列出，该 harness不报告', '由 {harness} 列出，该智能体程序不报告', 'a harness'],
  ['Opens in this browser profile, run by vibespace-browser profiles', '用这个浏览器档案打开（见 vibespace-browser profiles）', '用这个浏览器配置打开（见 vibespace-browser profiles）', 'a browser profile; the command stays'],
  ['“Log in on {host} as “{name}””', '请在「管理 agent」里使用「以“{name}”在 {host} 上登录…」', '请在“管理智能体”里使用“以‘{name}’在 {host} 上登录…”', 'quotes, and quotes inside them'],
  ['Re-authorize "{name}" ("reduce motion")', '重新授权 "{name}"（"减弱动态效果"）', '重新授权“{name}”（“减弱动态效果”）', 'straight quotes, without the blank beside them'],
  ['Run: rclone authorize "drive"', '运行 `rclone authorize "drive"`，{mode:"flex"}，"a": "b"', '运行 `rclone authorize "drive"`，{mode:"flex"}，"a": "b"', 'what is typed or stands in a file keeps its own'],
  ['a kind of client: "clientType": "web" or "desktop", or "instanceAddress": "listed"', '写明「种类」："clientType": "web"（网页）或 "desktop"（桌面），或 "instanceAddress": "listed"', '写明“种类”："clientType": "web"（网页）或 "desktop"（桌面），或 "instanceAddress": "listed"', 'in a sentence that gives a line of a settings file every straight pair stays (审查)'],
  ['HMAC(timestamp + ".POST." + body)', '签名 HMAC(timestamp + ".POST." + body)', '签名 HMAC(timestamp + ".POST." + body)', 'and in a sum of texts'],
  ['Logins stay in the profile', '登录状态保留在配置文件中', '登录状态保留在浏览器配置中', 'a browser profile called a file (审查); the CLI\'s config file is another thing'],
  ['Written into the CLI config file', '写入 CLI 配置文件', '写入 CLI 配置文件', '…and stays'],
  ['«{name}» is refused', '«{name}» 被拒绝', '“{name}”被拒绝', 'the pointed ones'],
  // (r20212, 2027-01-02: 本机 reads as the phone in hand)
  ['This machine', '本机', 'Hub', 'the device of the hub, as a list names it'],
  ["This machine's", '本机的', 'Hub 的', 'and what is its own, as a list names it'],
  ['Recent now shows Local', '「最近」现在显示「本机」', '“最近”现在显示“Hub”', 'the name of a list, quoted'],
  ['New session on this machine', '在本机新建会话', '在 Hub 所在设备上新建对话', 'the same device in a sentence'],
  ['Only windows on this machine can be shared', '只有本机上的窗口可以共享', '只有 Hub 所在设备上的窗口可以共享', 'and with what stands on it'],
  ['same account as this machine’s CLI login', '与本机的 CLI 登录是同一账号', '与 Hub 上的 CLI 登录是同一账号', 'what belongs to it is said shortly'],
  ['This hub could not save its copy', '本机无法保存副本', 'Hub 无法保存副本', 'what the hub does is the hub’s'],
  ['this machine has no strace, which the check needs to prove nothing leaves the machine', '本机没有 strace，而确认需要它来证明没有任何东西离开本机', 'Hub 所在设备没有 strace，而确认需要它来证明没有任何东西离开那台设备', 'named twice, the second is «that device»'],
  ['It opens on this machine’s desktop', '开在本机的桌面上', '开在 Hub 所在设备的桌面上', 'and something of it'],
  ['A sentence written before (主开发 r20263)', '在 Hub 所在的设备上', '在 Hub 所在设备上', 'one form of it, whatever follows'],
  ['Pooled accounts are local-only', '池化账号仅限本机使用', '池化账号仅限在 Hub 上使用', 'on the hub and nowhere else: not «for the hub’s use»'],
  ['this machine only', '仅限本机', '仅在 Hub 上', 'the same, as a label'],
  ['On this machine, or on another machine', '在本机运行，或在另一台机器上；本机先试', '在 Hub 所在设备上运行，或在另一台设备上；Hub 所在设备先试', 'but not where another device stands between'],
  ['{name} started in this machine', '{name} 在这台机器上', '{name} 在这台设备上', '«this machine» of a row is the row’s: only a sentence a person read (ON_HUB) is given the hub'],
  ['a «(» alone', '一个「没有关上', '一个「没有关上', 'a pair that does not close is left for a person'],
];
for (const [en, zh, want, what] of SCENES) ok(zhName(en, zh) === want, `${what}: «${zh}» → «${want}»`, zhName(en, zh));

console.log('② over every sentence of the product');
const P = places(), rows = P.flatMap((p) => p.rows.map((r) => ({ ...r, file: p.file })));
ok(rows.length > 20000 && P.some((p) => p.file === 'src/lib/i18n-zh.js') && P.some((p) => p.file === 'public/card.html') && P.some((p) => /^src\/server\//.test(p.file)), `read: ${rows.length} Chinese sentences in ${P.length} files — the dictionary, the card page and the code`, P.map((p) => [p.file, p.rows.length]));
const unsaid = rows.filter((r) => olderIn(r.en, zhName(r.en, r.zh)).length);
ok(unsaid.length === 0, 'after the rules and the exceptions no sentence holds an older name', unsaid.slice(0, 8).map((r) => [r.file, r.en.slice(0, 90), zhName(r.en, r.zh).slice(0, 120)]));
const PAGE = P.find((p) => p.file === 'public/card.html'), restless = rows.filter((r) => { const once = zhName(r.en, r.zh); return once !== r.zh && zhName(r.en, once) !== once; });
ok(restless.length === 0, 'a second run changes not one sentence', restless.map((r) => [r.file, r.en.slice(0, 90)]));
const card = renamed(PAGE.src, PAGE.rows).out, at = card.indexOf('<script>') + 8, again = sentences(card.slice(at, card.indexOf('</script>', at)), 'page', at);
ok(again.length === PAGE.rows.length && renamed(card, again).n === 0, 'the card page as the run leaves it still parses, with every sentence in its place, and a second run finds nothing in it', [again.length, PAGE.rows.length]);
ok(rehashed(PAGE.src) === PAGE.src && (card === PAGE.src || (rehashed(card) !== card && rehashed(rehashed(card)) === rehashed(card))), 'the card page\'s policy names its script by the hash of its text: the page as it stands keeps its line, the page with other words gets the line that lets them run');
const lost = P.filter((p) => { const once = renamed(p.src, p.rows).out; return (once.match(/\n/g) || []).length !== (p.src.match(/\n/g) || []).length; });
ok(lost.length === 0, 'every line stays one line: only what stands between the quotes changes', lost.map((p) => p.file));

const MIXED = /^(?:feishu = 飞书|Used by the Lark \/ 飞书|Create a custom app in the Lark)/, mixed = [...new Set(rows.filter((r) => r.file === 'src/lib/i18n-zh.js' && /[\u4e00-\u9fff]/.test(r.en) && !MIXED.test(r.en)).map((r) => r.en))], BEFORE = new Set(Object.values(STORED_WORDS_LEGACY).map((x) => x.key));
ok(mixed.every((k) => BEFORE.has(k)), 'no English sentence names a button in Chinese (r20189): what is left are the vendor\'s own name 飞书 and the sentences of before, kept for the cards an older hub filed', mixed.filter((k) => !BEFORE.has(k)));

// (审查's finds of 01-02: seventeen sentences took a name that is no older one, so nothing above saw them)
const NO_AGENT = /agent[- ](?:browsers?|CLIs?|tools?|sessions?|conversations?|windows?)|\{agents?\}|sub-?agents?|(?:manage|coding) agents?|agents’ windows/gi;
const NEAR_AGENT = /\bagents?\b[^.;—]{0,60}?\b(?:upgrad\w+|updat\w+|install\w*|too old|older|newer|restart\w*|launch\w*|device key|ssh)\b|\b(?:upgrad\w+|updat\w+|install\w*|restart\w*|newer|older|old key|launch item)\b[^.;—]{0,45}?\bagents?\b|\b(?:that|the|its) machine\b[^.;—]{0,60}?\bagents?\b|\bagents?\b[^.;—]{0,40}?\b(?:that|the|its) machine\b/i;
const NEAR_SESSION = /\b(?:remote|sign-in|login|desktop|browser|browsing|keeper|pipe|Windows|display|terminal|shell|RemoteApp|Wayland|app[’']s|web) sessions?\b|\bcreates no session\b|\bsession (?:token|file|cookie|bus|policy|key)s?\b|\bwithout its session\b|\bits own session\b/i;
const unread = (list) => list.filter((r) => { const now = zhName(r.en, r.zh); return (/(?<!子)智能体/.test(now) && NEAR_AGENT.test(r.en.replace(NO_AGENT, '·')) && !READ.agent.some((h) => r.en.replace(/\n/g, ' ').startsWith(h))) || (/对话/.test(now) && !/会话/.test(now) && NEAR_SESSION.test(r.en) && !READ.session.some((h) => r.en.replace(/\n/g, ' ').startsWith(h))); });
const un = unread(rows); ok(un.length === 0, 'a sentence whose English says «agent» or «session» near a machine, an update, an install or a key, and that reads 智能体 or 对话, was read by a person (READ) — the program on a device is 设备服务, a sign-in\'s session stays 会话', un.map((r) => `${r.en.slice(0, 120)} → ${zhName(r.en, r.zh).slice(0, 90)}`));
const undevice = (list) => list.filter((r) => /\bthis computer\b/i.test(r.en) && /这台设备/.test(zhName(r.en, r.zh)) && !READ.device.some((h) => r.en.startsWith(h)));
ok(undevice(rows).length === 0, '«this computer» is the device VibeSpace runs on, so it reads Hub 所在设备 (a line in ON_HUB, or written so); 这台设备 only where a person read that the row or the window is about another one (READ.device)', undevice(rows).map((r) => r.en.slice(0, 120)));
const unhub = ON_HUB.filter((k) => !rows.some((r) => r.en === k)); ok(unhub.length === 0, 'and each line of ON_HUB is a sentence of the product', unhub);
const idleRead = [...READ.agent, ...READ.session, ...READ.device].filter((h) => !rows.some((r) => r.en.replace(/\n/g, ' ').startsWith(h))); ok(idleRead.length === 0, 'and each line of READ still begins a sentence of the product', idleRead);

console.log('③ what is written in this tree');
const left = (list) => list.filter((r) => olderIn(r.en, r.zh).length), still = left(rows), WRITTEN = still.length < 500;
ok(!WRITTEN || still.length === 0, WRITTEN ? 'the names are given: not one sentence holds an older name (a new one is written with today\'s name, or `node scripts/zh-names.mjs --write` gives it)' : `the one run has not been made yet: ${still.length} sentences wait for it, and nothing is asked of them`, still.slice(0, 12).map((r) => [r.file, r.en.slice(0, 90), r.zh.slice(0, 90)]));

console.log('④ the exceptions are alive');
const by = new Map(); for (const r of rows) by.set(r.en, [...(by.get(r.en) || []), r.zh]);
const gone = [...Object.keys(SAY), ...Object.keys(KEEP)].filter((k) => !by.has(k));
ok(gone.length === 0, 'each exception names a sentence the product has (one that left takes its line with it)', gone);
const CODE = trackedFiles(REPO, 'src').filter((f) => /\.js$/.test(f) && !/\/i18n-(?:zh|ja)\.js$|\.generated\.js$/.test(f)).map((f) => fs.readFileSync(path.join(REPO, f), 'utf8')).filter((s) => /[\u4e00-\u9fff]/.test(s)); by.set('proxy', [...(by.get('proxy') || []), ...CODE]);   // (a file of the code is read for its sentences only while an older name stands in it)
const bare = (s) => s.replace(/[「」『』«»“”‘’"\s]/g, '');   // (after the run the words given by hand stand there with today's quotes and names)
const idle = [...Object.entries(KEEP).flatMap(([k, v]) => v.words.filter((w) => !(by.get(k) || []).some((z) => z.includes(w))).map((w) => [k.slice(0, 80), w])), ...Object.entries(SAY).flatMap(([k, l]) => l.filter(([a, b]) => !(by.get(k) || []).some((z) => z.includes(a) || z.includes(b) || bare(z).includes(bare(zhName(k, b))))).map(([a]) => [k.slice(0, 80), a]))];
ok(idle.length === 0, 'and words that stand in it', idle);
ok(Object.values(KEEP).every((v) => v.why && v.words.length) && Object.values(SAY).every((l) => l.every(([a, b]) => a && b && !b.includes(a))), 'every kept word has its reason, and no word given by hand holds the one it replaces');

const uneven = rows.filter((r) => { const now = zhName(r.en, r.zh); return (now.match(/“/g) || []).length !== (now.match(/”/g) || []).length || (now.match(/‘/g) || []).length !== (now.match(/’/g) || []).length || /[「」『』«»]/.test(now); });
ok(uneven.length === 0, 'every quote closes, and none of another kind is left', uneven.slice(0, 8).map((r) => [r.file, zhName(r.en, r.zh).slice(0, 120)]));

console.log('⑥ a list of devices says which one VibeSpace runs on (r20212: «Hub» alone told three first readers nothing)');
const E = (tag) => ({ tagName: tag.toUpperCase(), children: [], appendChild(c) { this.children.push(c); return c; }, replaceChildren() { this.children = []; }, get lastElementChild() { return this.children.at(-1) || null; } });
globalThis.document = { createElement: E, documentElement: E('html'), body: E('body'), addEventListener() {}, removeEventListener() {} }; globalThis.window = globalThis.window || new EventTarget();
const { fillDevices, hubSays } = await import('../src/lib/utils.js'), drawn = (others) => { const s = E('select'); fillDevices(s, 'Hub', others); return s.children.map((g) => [g.tagName, g.label, g.children.map((o) => [o.value, o.textContent])]); };
const two = JSON.stringify(drawn([['h1', 'my-mac']])), one = JSON.stringify(drawn([]));
ok(two === '[["OPTGROUP","The device VibeSpace runs on",[["","Hub"]]],["OPTGROUP","Other devices",[["h1","my-mac"]]]]' && one === '[["OPTGROUP","The device VibeSpace runs on",[["","Hub"]]]]' && hubSays() === 'The device VibeSpace runs on', 'a select lists it first under a small heading that says what it is, the others under theirs; alone, it says so all the same', [two, one]);
const LIB = trackedFiles(REPO, 'src/lib').filter((f) => /\.js$/.test(f)).map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]), bareOption = (s) => /<option[^>]*>\$\{[^}]*\bt(?:r|c)?\('(?:Local|This machine|This computer)'\)/.test(s), USERS = LIB.filter(([, s]) => /\bfillDevices\(|\bhubSays\(\)/.test(s)).map(([f]) => path.basename(f, '.js')).sort();
ok(LIB.length > 300 && LIB.every(([, s]) => !bareOption(s)), 'no list of devices draws its bare name as an option of its own', LIB.filter(([, s]) => bareOption(s)).map(([f]) => f));
ok(USERS.join() === 'app,desktop-picker,file-explorer,sidebar,sidebar-rail,sidebar-workbench,toolbar-fold,utils', 'who says it: New Session, the picker of desktops, Files, the list\'s filter, the ports and the processes, a list of recent conversations, the terminal\'s menu', USERS);
ok(bareOption("sel.innerHTML = `<option value=\"\">${escHtml(tr('This machine'))}</option>`"), 'RED: an option with the bare name is found');

const mixed2 = (list) => list.filter((r) => { const now = zhName(r.en, r.zh), out = now.replace(/“[^”]*”/g, '').replace(/`[^`]*`/g, ''); return out !== now && /"/.test(out); });
ok(mixed2(rows).length === 0, 'no sentence has straight quotes beside the page\'s own: a pair to be copied stands in one of its own, or inside “ ”', mixed2(rows).map((r) => zhName(r.en, r.zh).slice(0, 200)));
ok(mixed2([{ en: 'x', zh: '按“停止”，再写 "web" {a:"b"}' }]).length === 1, 'RED: the two kinds side by side are found');
console.log('⑤ the red copies');
const byWords = (zh) => RULES.reduce((s, r) => s.replace(r.from, r.to), zh);
ok(byWords('经由代理上网') !== '经由代理上网' && byWords('没有桌面会话') === '没有桌面会话', 'RED: the rules without the English give a proxy the agent\'s name', byWords('经由代理上网'));
const K0 = Object.keys(KEEP)[0], z0 = by.get(K0)[0];
ok(olderIn('', z0).length > 0 || olderIn(K0.replace(/\w/g, 'x'), z0).length > 0, 'RED: a kept word without its exception is counted', [K0, z0]);
ok(unread([{ en: 'Its agent there is older than this', zh: '那里的 agent 较旧' }, { en: 'creates no session', zh: '不创建会话' }]).length === 2 && unread([{ en: 'Update the device agent there', zh: '更新那里的 agent' }]).length === 0, 'RED: a new sentence about a program to update that reads 智能体, or a session that reads 对话, asks for a person');
ok(undevice([{ en: 'Nothing is kept on this computer', zh: '这台电脑上什么都没有保留' }]).length === 1 && undevice([{ en: 'Nothing is kept on this machine', zh: '这台机器上什么都没有保留' }]).length === 0, 'RED: a new sentence about «this computer» that says 这台设备 asks for a person');
const back = renamed('export default {\n  "Session ended": "会话已结束",   // a note\n};\n', sentences('export default {\n  "Session ended": "会话已结束",   // a note\n};\n', 'dictionary'));
ok(left([{ en: 'Session ended', zh: '会话已结束' }]).length === 1 && back.n === 1 && back.out === 'export default {\n  "Session ended": "对话已结束",   // a note\n};\n', 'RED: one older name written back is found; the run gives it today\'s name and keeps the line\'s note', back);

report();
