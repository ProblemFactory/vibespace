#!/usr/bin/env node
// test-own-mode-row.mjs — THE FIRST ROW OF A LIST OF PERMISSION MODES SAYS WHICH MODE THE PROGRAM'S OWN SETTING IS NOW (主开发 r19992).
// It said «Default», and three readers of three asked what that is. Nobody guesses: what cannot be read is said so, and an answer for another folder is dropped.
//   ① the words, in three languages · ② the page's asks (src/lib/own-mode-row.js): the newest wins, and what is never asked · ③ the hub's answer (src/server/permission-rules.js modeNow) over real settings files in a home of this suite's own:
//   Claude Code by folder, Antigravity by account · ④ the New Session form, a conversation's own settings, the route. RED beside the legs. Nothing is started.
// Run: node scripts/test-own-mode-row.mjs
import { anchored, scratchHome, endScratchAtExit } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), M = mutantCopies('own-mode-row', REPO);
const HOME = scratchHome('own-mode-row', fs, ['.claude', '.gemini/antigravity-cli', 'w/p/.claude', 'w/other']); endScratchAtExit(HOME); process.env.HOME = HOME;
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), page = (f) => import(pathToFileURL(path.join(REPO, f)).href), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const ROW_REL = 'src/lib/own-mode-row.js', PR_REL = 'src/server/permission-rules.js', ROW = await page(ROW_REL), DICTS = { en: {}, zh: (await page('src/lib/i18n-zh.js')).default, ja: (await page('src/lib/i18n-ja.js')).default };
const say = (lang) => (k, v) => String(Object.hasOwn(DICTS[lang], k) ? DICTS[lang][k] : k).replace(/\{(\w+)\}/g, (all, n) => (v && n in v ? v[n] : all));

console.log('— ① THE WORDS');
{
  const all = (b, now, W = ROW) => ['en', 'zh', 'ja'].map((l) => W.ownModeWords(b, now, say(l)).text);
  ok(same(all('claude', 'default'), ['Claude Code’s own setting (now: Ask every time)', '照 Claude Code 自己的设置（现在是：每次都问）', 'Claude Code 自体の設定に従う（現在：毎回聞く）']), 'the mode is named by the very sentence of the list below it, in three languages', all('claude', 'default'));
  ok(same(all('claude', undefined), ['Claude Code’s own setting', '照 Claude Code 自己的设置', 'Claude Code 自体の設定に従う']) && same(all('claude', null).slice(0, 2), ['Claude Code’s own setting (which one it is now cannot be read)', '照 Claude Code 自己的设置（现在是哪一种，读不到）']), 'while it is asked the sentence has no brackets; not known is said as that', [all('claude', undefined), all('claude', null)]);
  const none = ROW.ownModeWords('antigravity', '', say('zh'));
  ok(none.text === '照 Antigravity 自己的设置（那里没选过）' && none.title.includes('能用「不问，危险的会拦下」就用它') && none.title.includes('不能用时每次都问') && ROW.ownModeWords('claude', 'plan', say('en')).title === '', 'none picked there is no mode: said so, and what the program does then stands in the line that a pointer brings', none);
  ok(same(all('antigravity', 'default').slice(0, 2), ['Antigravity’s own setting (now: Ask every time)', '照 Antigravity 自己的设置（现在是：每次都问）']) && all('antigravity', 'always-proceed')[1].includes(zhSays('Allow everything, never ask').split('，')[0]), 'a word of Antigravity\'s settings that the list uses for another thing is said as what it does', all('antigravity', 'default'));
  ok(same(all('claude', 'plan'), ['Claude Code’s own setting (now: Plan only)', '照 Claude Code 自己的设置（现在是：只做计划）', 'Claude Code 自体の設定に従う（現在：計画だけ）']), 'a sentence that ends in brackets leaves them to the list below: no bracket stands in another', all('claude', 'plan'));
  ok(all('claude', 'someNewMode')[0] === 'Claude Code’s own setting (now: someNewMode)' && all('claude', 'constructor')[0].endsWith('(now: constructor)') && all('claude', 'x'.repeat(400))[0].length < 90, 'a mode this page does not know is shown by its raw word, and no more of it than fits a line');
  const two = await import(pathToFileURL(M.write(ROW_REL, anchored(read(ROW_REL), "const said = own(row.says, now),", 'const said = null,', 'the word of the settings is read as the list\'s'), 'settings-word-unread', { esm: true })).href);
  ok(all('antigravity', 'default', two)[0] === 'Antigravity’s own setting (now: Default: Antigravity’s own setting)', 'RED, that word read as the list\'s: the row explains itself by itself', all('antigravity', 'default', two)[0]);
}

console.log('— ② THE PAGE\'S ASKS');
const AT = { backend: 'claude', cwd: '/w/a', host: '', account: '', args: '', terminal: false }, tick = () => new Promise((r) => setTimeout(r, 3));
const desk = (W = ROW) => { const asked = [], drawn = [], row = W.ownModeAsk({ waitMs: 0, ask: (url) => new Promise((answer) => asked.push({ q: new URLSearchParams(url.split('?')[1]), url, answer })) }); return { asked, drawn, drop: row.drop, show: async (at = {}) => { row.show({ ...AT, ...at }, ({ text }) => drawn.push(text.replace(/^.*own setting ?/, ''))); await tick(); }, says: async (n, mode) => { asked[n].answer(mode); await tick(); } }; };
{
  const d = desk(); await d.show(); await d.says(0, { mode: 'plan' }); await d.show();
  ok(same(d.drawn.map((x) => x.slice(0, 15)), ['', '(now: Plan only', '(now: Plan only']) && d.asked.length === 1 && d.asked[0].url.startsWith('/api/permission-mode-now?') && same([...d.asked[0].q], [['backend', 'claude'], ['mode', 'chat'], ['cwd', '/w/a']]), 'asked for the folder that stands in the form; the plain sentence first, then the mode; drawn again with the form, it is not asked again', d.drawn);
  const late = async (W) => { const x = desk(W); await x.show(); await x.show({ cwd: '/w/b' }); await x.says(0, { mode: 'bypassPermissions' }); const before = x.drawn.at(-1); await x.says(1, { mode: 'plan' }); return [before, x.drawn.at(-1).slice(0, 15), x.asked.length]; };
  const now = await late(), red = await late(await import(pathToFileURL(M.write(ROW_REL, anchored(read(ROW_REL), ' if (key !== q) return;', '', 'an answer for another folder is taken'), 'late-answer-taken', { esm: true })).href));
  ok(same(now, ['', '(now: Plan only', 2]), 'the folder changed while the answer was out: that answer is dropped, and the new folder\'s is drawn', now);
  ok(red[0].includes('Allow everything'), 'RED, taken all the same: the other folder\'s mode stands in the row', red);
  const quick = desk(); quick.show({ cwd: '/w' }); await quick.show({ cwd: '/w/abc' });
  ok(quick.asked.length === 1 && quick.asked[0].q.get('cwd') === '/w/abc', 'a folder typed on: the last one is asked', quick.asked.map((x) => x.url));
  const UNTOLD = require(path.join(REPO, 'src/harnesses')).ids().filter((b) => !require(path.join(REPO, 'src/harness-settings-words.js')).OWN_MODE[b]), un = desk(); for (const at of [{ host: 'h1' }, { args: '--settings /x.json' }, { args: '--verbose --settings={"a":1}' }, { cwd: '' }, ...UNTOLD.map((backend) => ({ backend }))]) await un.show(at);
  ok(UNTOLD.length > 1 && un.asked.length === 0 && same(un.drawn, [...Array(3).fill('(which one it is now cannot be read)'), '']), 'never asked: another machine, a settings file of the start\'s own (both: cannot be read), no folder yet (the plain sentence), a program whose setting nobody can read beforehand (its row stays as it was)', un.drawn);
  const gone = desk(); await gone.show(); await gone.says(0, { error: 'HTTP 500' }); const odd = desk(); await odd.show(); odd.drop(); await odd.says(0, { mode: 'plan' });
  ok(gone.drawn.at(-1) === '(which one it is now cannot be read)' && same(odd.drawn, ['']), 'an answer that failed is «cannot be read»; one that comes after the form was opened anew is dropped', [gone.drawn, odd.drawn]);
  const a = desk(); await a.show({ backend: 'antigravity', account: 'agy-1', cwd: '' }); await a.show({ backend: 'antigravity', account: 'agy-1', cwd: '/w/b' }); await a.show({ backend: 'antigravity', account: 'agy-2', terminal: true });
  ok(same(a.asked.map((x) => x.url.split('?')[1]), ['backend=antigravity&mode=chat&accountId=agy-1', 'backend=antigravity&mode=terminal&accountId=agy-2']), 'Antigravity goes by the account: asked again for another one, never for another folder', a.asked.map((x) => x.url));
  const T = ROW.tellsOwnMode; ok(T('claude') && T('antigravity') && !T('codex') && !T('shell') && T('claude', { again: true }) && !T('claude', { again: true, terminal: true }) && !T('antigravity', { again: true }), 'a conversation taken up again: a chat of Claude Code goes by that setting, a terminal of it and Antigravity go on in the mode the conversation was in');
}

console.log('— ③ THE HUB\'S ANSWER, over real files');
const DATA = path.join(HOME, 'data'), ACCOUNTS = (cli = '2.1.330 (Claude Code)', def = null) => ({ dataDir: DATA, oatFileCaps: () => ({ cli }), defaultOf: () => def, get: (id) => ({ 'agy-0a0a0a': { id, type: 'subscription', backend: 'antigravity' }, 'agy-0b0b0b': { id, type: 'subscription', backend: 'antigravity' }, 'pool-1': { id, type: 'pooled', backend: 'antigravity' }, 'sub-1': { id, type: 'subscription' } }[id] || null) });
const PRS = require(path.join(REPO, PR_REL)), P = path.join(HOME, 'w/p'), put = (f, v) => { const at = path.join(HOME, f); fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, typeof v === 'string' ? v : JSON.stringify(v)); }, gone = (f) => fs.rmSync(path.join(HOME, f), { force: true });
const hub = (accounts = ACCOUNTS(), R = PRS) => (q = {}) => R.create({ accounts }).modeNow({ backend: 'claude', cwd: P, ...q });
{
  const both = async (h = hub(), q = {}) => [await h(q), await h({ ...q, terminal: true })], mode = (m) => ({ permissions: { defaultMode: m } });
  const nothing = await both(), before = await both(hub(ACCOUNTS('2.1.290'))), unknown = await both(hub(ACCOUNTS('')));
  ok(same(nothing, ['default', '']) && same(before, ['', '']) && same(unknown, ['default', '']), 'no file picks one: a chat asks every time; a terminal starts in Auto where it may, and so did some chats before 2.1.302: none is picked there, no mode is claimed', { nothing, before, unknown });
  const LOOSE = M.load(PR_REL, anchored(read(PR_REL), "r.layer || !(terminal || PR.older(versionHere(accounts), '2.1.302')) ? r.mode : ''", 'r.mode', 'nothing picked is read as the mode that asks'), 'nothing-is-default'), red = await both(hub(ACCOUNTS(), LOOSE));
  ok(red[1] === 'default', 'RED, read as the mode that asks: the form says «Ask every time» of a terminal that starts in Auto', red);
  put('.claude/settings.json', mode('plan')); const user = await both(), other = await both(hub(), { cwd: path.join(HOME, 'w/other') });
  put('w/p/.claude/settings.json', mode('acceptEdits')); const project = await both(), tilde = await hub()({ cwd: '~/w/p' }), elsewhere = await hub()({ cwd: path.join(HOME, 'w/other') });
  put('w/p/.claude/settings.json', mode('auto')); const pushed = await both();
  ok(same([user, other, project, pushed], [['plan', 'plan'], ['plan', 'plan'], ['acceptEdits', 'acceptEdits'], ['plan', 'plan']]) && tilde === 'acceptEdits' && elsewhere === 'plan', 'the person\'s own file, and the folder\'s over it in that folder alone; a project\'s file that says «auto» picks nothing', { user, other, project, pushed, tilde, elsewhere });
  const far = [await hub()({ host: 'h1' }), await hub()({ cwd: 'w/p' }), await hub()({ backend: 'codex' }), await hub()({ backend: 'opencode' }), await hub()({ backend: 'nobody' })];
  put('w/p/.claude/settings.json', ' '.repeat((1 << 20) + 1)); far.push(await hub()());
  ok(far.every((x) => x === null), 'not known, and said as that: another machine, a path that is none, a program with no such file, one nobody knows, a file too large to be read', far);
  gone('w/p/.claude/settings.json'); gone('.claude/settings.json');
  const FS = require(path.join(REPO, 'src/server/fork-start.js')), H = require(path.join(REPO, 'src/harnesses')), forks = []; for (const id of H.chatHarnessIds()) forks.push(`${id} ${await FS.ownModeOf({ harness: H.get(id), backend: id, hostId: null, cwd: P, settings: false, accounts: ACCOUNTS() })}`);
  ok(forks.length > 2 && same(forks.filter((x) => !x.endsWith(' null')).sort(), ['claude default', 'codex default']), 'what a fork goes by is what it was: the reader it asks says the same of each program', forks);
}
{
  const FILE = '.gemini/antigravity-cli/settings.json', A = hub(), ask = (q = {}) => A({ backend: 'antigravity', cwd: '', ...q }), one = async (v) => { put(FILE, v); return ask(); }, got = [];
  gone(FILE); const none = await ask();
  const TABLE = [[{}, ''], [{ agentMode: '' }, 'default'], [{ agentMode: 'default' }, 'default'], [{ agentMode: 'auto' }, 'auto'], [{ agentMode: 'accept-edits' }, 'accept-edits'], [{ agentMode: 'plan' }, 'plan'], [{ agentMode: 'auto', toolPermission: 'strict' }, 'default'], [{ toolPermission: 'strict' }, 'default'], [{ agentMode: 'plan', toolPermission: 'always-proceed' }, 'plan'],
    [{ agentMode: 'auto', toolPermission: 'always-proceed' }, 'always-proceed'], [{ agentMode: '', toolPermission: 'request-review' }, 'default'], [{ agentMode: 'auto', toolPermission: 'proceed-in-sandbox' }, 'auto'], [{ agentMode: '', toolPermission: 'proceed-in-sandbox' }, null], [{ agentMode: 'mode-of-a-later-build' }, null], [{ agentMode: 7 }, null], ['not json', null], [[], null]];
  for (const [v] of TABLE) got.push(await one(v));
  ok(none === '' && same(got, TABLE.map(([, want]) => want)), 'Antigravity\'s own file: its saved mode, what outranks it, and none saved there; what it does not say, or says in a word nobody knows here, is not known', got.map((x, i) => [TABLE[i][0], x]).filter(([, x], i) => x !== TABLE[i][1]));
  put(FILE, { agentMode: 'auto' }); put('data/agy-subs/agy-0a0a0a/' + FILE, { agentMode: 'plan' });
  const by = async (h) => [await h({ backend: 'antigravity', accountId: 'agy-0a0a0a' }), await h({ backend: 'antigravity', accountId: 'agy-0b0b0b' }), await h({ backend: 'antigravity', accountId: 'subscription' }), await h({ backend: 'antigravity', accountId: 'pool-1' }), await h({ backend: 'antigravity', accountId: 'nobody' }), await h({ backend: 'antigravity', accountId: 'sub-1' })];
  const here = await by(A), dflt = [await hub(ACCOUNTS('', 'agy-0a0a0a'))({ backend: 'antigravity' }), await hub(ACCOUNTS('', 'pool-1'))({ backend: 'antigravity' })];
  ok(same(here, ['plan', 'auto', 'auto', null, null, null]) && same(dflt, ['plan', null]), 'by the account: its own file; the machine\'s for one that no start has made a home for yet (it is given that file) and for the machine\'s own login; a pool, or an account nobody has, is not known; with none named, the default one\'s', { here, dflt });
  const AGY_REL = 'src/harnesses/antigravity.js', BARE = M.load(AGY_REL, anchored(read(AGY_REL), 'for (const root of home === real ? [real] : [home, real]) {', 'for (const root of [home]) {', 'the machine\'s file is not read for it'), 'machine-file-unread');
  ok(await BARE.ownMode(path.join(DATA, 'agy-subs/agy-0b0b0b')) === '', 'RED, the machine\'s file not read for such an account: «none is picked there», and its first start runs in the mode that is');
  put('data/agy-subs/agy-0b0b0b/.gemini/other', 'x'); const was = fs.readdirSync(path.join(DATA, 'agy-subs/agy-0b0b0b/.gemini')); await by(A);
  ok(same(fs.readdirSync(path.join(DATA, 'agy-subs/agy-0b0b0b/.gemini')), was) && fs.readFileSync(path.join(HOME, FILE), 'utf8') === '{"agentMode":"auto"}', 'read alone: no home is made, no file is written');
}

console.log('— ④ WHERE IT STANDS');
{
  const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0 || src.indexOf(a, i + 1) >= 0) throw new Error(`not there once: ${a}`); return src.slice(i, j); };
  const FORM = read('src/lib/new-session-form.js'), PAINT = cut(FORM, '  App.prototype._nsPaintOwnMode = function () {', '\n  };\n').replace('  App.prototype._nsPaintOwnMode = ', '') + '\n  }';
  const option = (value, textContent) => ({ value, textContent, title: '' }), rows = [option('', 'x'), option('plan', 'Plan only · plan')], sel = { value: '', options: rows, title: 'old', get selectedOptions() { return rows.filter((o) => o.value === this.value); } };
  const els = { 'input-permission': sel, 'input-backend': { value: 'claude' }, 'input-host': { value: '' }, 'input-account': { value: 'agy-0a0a0a' }, 'input-extra-args': { value: '' }, 'input-mode': { value: 'terminal' } }, asked = [], answers = [];
  const paint = new Function('$', 'ownModeAsk', `return (${PAINT});`)((id) => els[id] || null, () => ROW.ownModeAsk({ waitMs: 0, ask: (url) => { asked.push(url.split('?')[1]); return new Promise((r) => answers.push(r)); } })), app = { _ns: { ownMode: null, cwd: { status: 'missing', path: '/w/a' } } };
  const steps = [], step = async (f) => { f?.(); paint.call(app); await tick(); steps.push(rows[0].textContent); };
  await step(); await step(() => { app._ns.cwd = { status: 'ok', path: '/w/a' }; }); answers[0]({ mode: '' }); await tick(); steps.push(rows[0].textContent, sel.title.startsWith('With none picked there, Claude Code starts in')); rows[1].title = 'of its own'; await step(() => { sel.value = 'plan'; }); steps.push(sel.title); steps.splice(-2, 1); sel.value = ''; await step(() => { els['input-backend'].value = 'antigravity'; els['input-mode'].value = 'chat'; }); await step(() => { els['input-host'].value = 'h1'; });
  ok(same(steps, ['Claude Code’s own setting', 'Claude Code’s own setting', 'Claude Code’s own setting (none is picked there)', true, 'of its own', 'Antigravity’s own setting', 'Antigravity’s own setting (which one it is now cannot be read)']) && same(asked, ['backend=claude&mode=terminal&cwd=%2Fw%2Fa', 'backend=antigravity&mode=chat&accountId=agy-0a0a0a']) && rows[1].textContent === 'Plan only · plan', 'the form: a folder that is not there asks nothing; the program, the account, the machine and how it runs go along, and the other rows stay as they are', { steps, asked });
  ok(FORM.includes('    this._nsPaintOwnMode();\n    this._nsPaintRules();\n    this._nsPaintModeArgs();') && FORM.includes("if (v && v.status === 'ok') this._nsProbeGit(v.path);\n    this._nsPaintOwnMode();") && FORM.includes("this._ns?.ownMode?.drop();") && /this\._ns = \{ \.\.\.this\._ns, ownMode: null,/.test(FORM), 'it is drawn with the rest of the form, as the folder is known, at each letter of the arguments, and read anew at each opening');
  // …and under the list the way to what was allowed beforehand
  const VIEW = await page('src/lib/permission-rules-view.js'), { RULE_ADDED_BY } = require(path.join(REPO, 'src/harness-settings-words.js')), RULES = cut(FORM, '  App.prototype._nsPaintRules = function () {', '\n  };\n').replace('  App.prototype._nsPaintRules = ', '') + '\n  }';
  const el = () => { const cls = new Set(), e = { kids: [], on: {}, classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), has: (c) => cls.has(c) }, appendChild: (n) => (e.kids.push(n), n), addEventListener: (k, f) => { e.on[k] = f; }, querySelector: (q) => e.kids.find((x) => `.${x.className}`.includes(q.slice(1))) || null }; return e; };
  const under = el(), was = globalThis.document, pressed = []; globalThis.document = { createElement: el }; const at = { 'row-permission': under, 'input-backend': { value: 'claude' }, 'input-host': { value: '' } }, lay = new Function('$', 'terminalOnly', 'rulesBeforeStart', 't', 'document', `return (${RULES});`)((id) => at[id] || null, (b) => b === 'shell', VIEW.rulesBeforeStart, (x) => x, globalThis.document);
  const seen = ['claude', 'codex', 'opencode', 'antigravity', 'shell', 'claude@h1', 'claude'].map((v) => { const [b, h = ''] = v.split('@'); at['input-backend'].value = b; at['input-host'].value = h; lay.call({ _nsDoor: (d) => pressed.push(d) }); return under.kids.length === 1 && !under.kids[0].classList.has('hidden'); });
  under.kids[0].on.click({ preventDefault() { } }); const notes = [...require(path.join(REPO, 'src/harnesses')).ids(), 'constructor'].map((b) => [b, (VIEW.ruleAddedNote(b) || {}).textContent]).filter((x) => x[1]); globalThis.document = was;
  ok(same(seen, [true, false, true, false, false, false, true]) && under.kids[0].textContent === 'See what was allowed beforehand…' && same(pressed, ['rules']), 'one door under the list, for a program whose rules can be read before it runs, on this machine', { seen, pressed });
  ok(FORM.includes("else if (door === 'rules') openPermissionRulesDialog({ backend: $('input-backend')?.value || 'claude', cwd:") && /App\.prototype\._nsDoor = function \(door, ds = \{\}\) \{\n    this\.hideDialogs\(\{ keepNs: true \}\);/.test(FORM), 'it opens the panel that stands, with the folder of the form; what was entered is kept, as at the form\'s other doors');
  ok(/^To add one: the next time the agent asks you, press “Always Allow”\./.test((notes[0] || [])[1]) && notes.length === 1 && notes[0][0] === 'claude' && Object.values(RULE_ADDED_BY).every((k) => DICTS.zh[k] && DICTS.ja[k]), 'the panel says how a rule is added, only where a press on a card adds one', notes);
  const CARD = read('src/lib/session-card.js'), BLOCK = cut(CARD, '      if (!defaults.permission && tellsOwnMode(backend', '\n      }\n') + '\n      }';
  const card = async ({ backend = 'claude', def = '', resumeMode = 'chat', host = '' } = {}) => { const first = option('', 'Default'), urls = []; new Function('defaults', 'tellsOwnMode', 'backend', 'resumeMode', 'permRow', 'ownModeAsk', 's', 'settings', 'prefix', BLOCK)({ permission: def }, ROW.tellsOwnMode, backend, resumeMode, { querySelector: () => ({ options: [first, option('plan', 'p')] }) }, () => ROW.ownModeAsk({ waitMs: 0, ask: async (u) => { urls.push(u); return { mode: 'acceptEdits' }; } }), { cwd: '/w/a', host }, { get: () => '' }, backend); await tick(); await tick(); return [first.textContent, urls.length]; };
  const cards = [await card(), await card({ host: 'h1' }), await card({ def: 'plan' }), await card({ resumeMode: 'terminal' }), await card({ backend: 'antigravity' }), await card({ backend: 'codex' })];
  ok(cards[0][0].startsWith('Claude Code’s own setting (now: ') && same(cards.slice(1), [['Claude Code’s own setting (which one it is now cannot be read)', 0], ['Default', 0], ['Default', 0], ['Default', 0], ['Default', 0]]), 'a conversation\'s own settings say it too; «Default» stays where Settings name a mode, and where the conversation goes on in the mode it was in', cards);
  const routes = {}; PRS.create({ accounts: ACCOUNTS() }).registerRoutes({ get: (u, ...f) => { routes[u] = f.at(-1); }, post() { } }); const out = []; for (const query of [{ cwd: P }, { cwd: P, mode: 'terminal' }, { backend: 'antigravity', accountId: 'agy-0a0a0a' }, { backend: ['x'], host: 'h' }]) await routes['/api/permission-mode-now']({ query }, { json: (v) => out.push(v) });
  ok(same(out, [{ mode: 'default' }, { mode: '' }, { mode: 'plan' }, { mode: null }]), 'the route answers a mode and nothing else: no path, no file, no name', out);
  // WHILE NOBODY CAN READ THE SETTINGS a new start that names no mode is in a careful one (src/ws-create.js): the form's row says that one; a conversation that is taken up again goes by the program's own, as ever
  const unread = {}; PRS.create({ accounts: ACCOUNTS(), settingsHeld: () => true }).registerRoutes({ get: (u, ...f) => { unread[u] = f.at(-1); }, post() { } }); const got = []; for (const query of [{ cwd: P, mode: 'terminal' }, { cwd: P, mode: 'terminal', again: '1' }, { backend: 'antigravity', accountId: 'agy-0a0a0a' }, { backend: 'codex' }]) await unread['/api/permission-mode-now']({ query }, { json: (v) => got.push(v.mode) });
  const asks2 = []; for (const again of [false, true]) { ROW.ownModeAsk({ waitMs: 0, ask: async (u) => { asks2.push(u.includes('again=1')); return { mode: '' }; } }).show({ ...AT, again }, () => { }); await tick(); }
  ok(same(got, ['default', '', 'plan', null]) && same(asks2, [false, true]) && CARD.includes('.show({ backend, again: true, cwd:'), 'while the settings cannot be read the form\'s first row says the mode that a new start is laid in, and a conversation\'s own settings what they said before', { got, asks2 });
}
report();
