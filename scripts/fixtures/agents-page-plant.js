// THE CONTENTS OF THE PAGE «Manage agents» AS A HEAVY USER HAS THEM (row B-6631: the contents of the sample that the owner accepted). A page script: a suite puts it into the browser before the product's own code runs
// (scripts/test-account-lines-chrome.mjs). Every name, address, note and figure is made up (example.com). The page's code is the tree's own and untouched: only the hub's ANSWERS are these.
// THREE machines of one kind (the one VibeSpace runs on, a Mac, a Linux box); one account in two pools; several with a long-lived token, so that they run on every machine; one key that several programs use; what was read of
// each limit, old and new; a fortnight of the ledger, with the machine of each sum; a person's notes.
//
//   window.__plant        everything the answers are made of. Change it in the page, then `await app.refreshAccounts(); app._agentsRefreshHook()`
//   window.__plant.days   account (or pool, or key, or provider) id → 14 numbers, dollars at list prices a day; [13] is today up to now, [12] yesterday
//   window.__plant.answers  [[/regexp of the url/, (url, body, method) => answer]]: asked first, so a new route of a new design is one line
//   window.__plant.asked  the requests this script answered, in their order (what a press asked)
//
// THE CLOCK STANDS AT ONE MOMENT AT EACH START (window.__plantClock, an instant) and runs on from there: two pictures say the same times and the same countdowns.
// scope-census: installs window, localStorage, location
(() => {
  if (window.__plant) return;
  try { localStorage.setItem('vibespace.agentsMachine', 'all'); } catch { }   // (it begins with all machines)
  // ── the clock ──
  const FIXED = Number(window.__plantClock) || 0, RealDate = Date, began = RealDate.now(), seed = FIXED || began, clock = () => seed + (RealDate.now() - began);
  if (FIXED) {
    const D = function Date(...a) { if (!new.target) return new RealDate(clock()).toString(); return a.length ? Reflect.construct(RealDate, a, new.target) : Reflect.construct(RealDate, [clock()], new.target); };
    D.prototype = RealDate.prototype; Object.setPrototypeOf(D, RealDate); D.now = clock; D.parse = RealDate.parse; D.UTC = RealDate.UTC; window.Date = D;
  }
  const now = clock(), MIN = 60e3, H = 60 * MIN, D1 = 24 * H, sec = (ms) => Math.floor(ms / 1000);

  // ── what was read of an account: src/quota-model.js's legacy view, as GET /api/usage answers it. `w(percent, hours until it starts over)` ──
  const w = (pct, hours) => ({ utilization: pct / 100, status: pct >= 100 ? 'rejected' : 'allowed', resetsAt: sec(now + hours * H), state: 'running' });
  const cap = (name, pct, hours) => ({ name, ...w(pct, hours) });
  /** `ago` minutes since it was read; `capAgo`: the model's own limit was read at another time (Claude states it at a refresh only) */
  const read = ({ five = null, seven, caps = [], ago = 2, capAgo = null, more = {} }) => {
    const at = now - ago * MIN, capAt = capAgo === null ? at : now - capAgo * MIN;
    return { overallStatus: 'allowed', fetchedAt: at, source: 'statusline', ...(five ? { fiveHour: w(...five) } : { fiveHourAbsent: now - 6 * D1 }), sevenDay: w(...seven), scopedWeekly: caps.map((c) => cap(...c)), scopedFetchedAt: capAt, ...more };
  };

  const P = window.__plant = { now, asked: [], answers: [], w, cap, read };

  // ── the accounts: GET /api/accounts, src/accounts.js list() ──
  const ULTRA = { subscriptionType: 'max', rateLimitTier: 'default_claude_max_20x' }, MAX = { subscriptionType: 'max', rateLimitTier: 'default_claude_max_5x' }, PRO = { subscriptionType: 'pro' }, TEAM = { subscriptionType: 'team' };
  const facts = { state: 'read', at: now - 3 * MIN }, base = (o) => ({ source: null, originHost: null, note: null, hostLogins: null, createdAt: now - 60 * D1, localOnly: false, ...o });
  const goodLogin = (days) => ({ state: 'ok', refreshExpiresAt: now + days * D1, accessExpiresAt: now + 5 * H, msLeft: days * D1 });
  const sub = (id, name, mail, plan, more = {}) => base({ id, name, type: 'subscription', backend: 'claude', facts, loggedIn: true, email: mail + '@example.com', emailDeclared: false, ...plan, loginState: goodLogin(24), inPools: true, probeEligibility: 'probeable', ...more });
  const oat = (days) => ({ oat: { tail: 'x1' }, oatDaysLeft: days, oatExpiresAt: now + days * D1 });
  const pool = (id, name, backend, members, current, more = {}) => base({ id, name, type: 'pooled', pooled: true, backend, facts, loggedIn: true, auto: true, priority: [], placement: [], hot: backend === 'claude', members, current, ...more });
  P.sub = sub; P.pool = pool;
  P.accounts = [
    pool('pool-main', '主池', 'claude', ['sub-main', 'sub-work', 'sub-studio', 'sub-spare', 'sub-weekend', 'sub-side'], 'sub-main'),
    pool('pool-batch', '批处理', 'claude', ['sub-night', 'sub-small', 'sub-spare', 'sub-team'], 'sub-night'),
    sub('sub-main', '主力', 'zhuli', ULTRA, oat(291)),                                                                                   // half used, most of the conversations run on it
    sub('sub-work', '工作', 'work', ULTRA, oat(204)),                                                                                    // 5 hours full
    sub('sub-studio', 'Studio', 'studio', ULTRA, oat(204)),                                                                              // 7 days tight
    sub('sub-spare', '备用', 'beiyong', MAX, { hostLogins: { 'h-mini': now - 9 * D1 } }),                                       // fresh; signed in on the paired machine too
    sub('sub-weekend', 'Weekend', 'weekend', MAX, oat(118)),                                                                             // half used
    sub('sub-side', 'Side projects & long-running research', 'side.projects', MAX, { loginState: { state: 'expiring', refreshExpiresAt: now + 13 * H + 9 * MIN, accessExpiresAt: now + 2 * H, msLeft: 13 * H + 9 * MIN } }),   // the sign-in ends in 13 hours
    sub('sub-night', '夜间跑批', 'night', ULTRA, oat(330)),                                                                              // a model's own week is full
    sub('sub-small', '小号', 'xiaohao', PRO, oat(330)),                                                                                  // its 5 hours have started over, nothing read since
    sub('sub-team', '团队席位', 'seat-07', TEAM, oat(330)),                                                                              // no 5-hour limit, Opus's week is full, may go on paid by use
    sub('sub-lab', '实验', 'lab', MAX, { inPools: false }),                                                                    // its week is used up and it is billed per use now
    sub('sub-laptop', '旧笔记本', 'laptop', PRO, { inPools: false, loginState: { state: 'expired', refreshExpiresAt: now - 5 * D1, accessExpiresAt: now - 6 * D1, msLeft: 0 }, probeEligibility: 'login-dead' }),   // the sign-in is over
    sub('sub-new', '新开的', 'new', MAX, { inPools: false, createdAt: now - 40 * MIN }),                                       // never used
    base({ id: 'key-company', name: '公司 API', type: 'api', backend: 'claude', source: 'manual' }),
    base({ id: 'key-client', name: '客户项目', type: 'api', backend: 'claude', source: 'cli-import', originHost: '书房的 Mac mini' }),
    pool('cxp-main', 'ChatGPT 池', 'codex', ['cxs-one', 'cxs-two'], 'cxs-one', { hotSupported: false }),
    base({ id: 'cxs-one', name: 'ChatGPT 主号', type: 'subscription', backend: 'codex', facts, loggedIn: true, email: 'gpt.one@example.com', subscriptionType: 'pro', authMode: 'chatgpt', loginState: goodLogin(9) }),
    base({ id: 'cxs-two', name: 'ChatGPT 二号', type: 'subscription', backend: 'codex', facts, loggedIn: true, email: 'gpt.two@example.com', subscriptionType: 'plus', authMode: 'chatgpt', loginState: goodLogin(9) }),
    base({ id: 'cxs-share', name: '和同学合用', type: 'subscription', backend: 'codex', facts, loggedIn: true, email: 'gpt.share@example.com', subscriptionType: 'pro', authMode: 'chatgpt', loginState: goodLogin(6) }),
    base({ id: 'agy-home', name: '家里的 Google', type: 'subscription', backend: 'antigravity', facts, loggedIn: true, email: 'home@example.com', subscriptionType: null, loginState: { state: 'unknown' } }),
  ];
  // THE NOTES THAT THE PERSON WROTE, of the kind the owner keeps («four figures, a day, a word»), every figure made up; one is long (three sentences), two accounts have none (团队席位, 新开的)
  const NOTES = P.NOTES = { 'pool-main': '到期近的先用', 'sub-main': '4821 09 NoReset', 'sub-work': '7350 21 NoReset', 'sub-studio': '2096 14 1xFableReset', 'sub-spare': '1xFableReset', 'sub-weekend': '5518 03 NoReset', 'sub-side': '6742 27 2xFableReset', 'sub-night': '卡是公司的，私事别用。二十号前把额度用完。续费先问财务的小周。', 'sub-small': '3307 11 NoReset', 'sub-lab': '8164 30 1xReset', 'sub-laptop': '0925 05 NoReset', 'key-company': '每月上限 $50', 'key-client': '账单月底寄客户', 'cxs-one': '1190 18 NoReset', 'cxs-two': '4463 02 1xReset', 'cxs-share': '6071 25 NoReset', 'agy-home': '2284 16' };
  for (const a of P.accounts) a.note = NOTES[a.id] || null;
  for (const p of P.accounts) if (p.pooled) { const m = P.accounts.find((a) => a.id === p.current) || {}; Object.assign(p, { currentName: m.name || null, email: m.email || null, subscriptionType: m.subscriptionType || null, memberOptions: p.members.map((id) => { const a = P.accounts.find((x) => x.id === id); return { id, name: a.name, email: a.email, loggedIn: true }; }), loginState: p.id === 'pool-main' ? { ...P.accounts.find((a) => a.id === 'sub-side').loginState, worstName: 'Side projects & long-running research', worstId: 'sub-side' } : { state: 'ok' } }); }
  P.defaults = { defaultAccountId: 'pool-main', defaultsSetBy: { defaultAccountId: { kind: 'person', name: 'Chrome, Android', at: now - 2 * H } }, defaultCodexAccountId: 'cxp-main', defaultAntigravityAccountId: 'agy-home' };
  P.tails = { accounts: { 'key-company': 'Wm3k', 'key-client': 'q9Td' }, cliKey: null, providers: { 'pv-deepseek': '7c2e', 'pv-openrouter': 'b04f' } };
  let gen = 1;   // the word that says a list is another one than the last
  const accountsAnswer = () => ({ providerRows: providerRows(), keptSignIns: [], ...P.defaults, accounts: P.accounts, homeStorage: { antigravity: 'same' }, tailsGen: 'plant:' + gen, subscription: { loggedIn: true, email: 'zhuli@example.com', plan: null }, cliKey: { present: false }, sameAccount: {}, hostNames: { 'h-mini': '书房的 Mac mini', 'h-gpu': 'gpu-box' } });

  // ── the model providers: POST /api/providers/list; a provider serves the programs whose interface it speaks (src/model-providers.js fits) ──
  const ok = { ok: true, code: null }, no = { ok: false, code: 'wire' }, later = { ok: false, code: 'later' };
  P.providers = [
    { id: 'pv-deepseek', label: 'DeepSeek', preset: 'deepseek', kind: 'anthropic-compatible', auth: 'bearer', baseUrl: 'https://api.deepseek.com/anthropic', region: 'global', defaultModel: 'deepseek-chat', models: [{ id: 'deepseek-chat', label: 'DeepSeek Chat', context: 128000 }, { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner', context: 128000 }], hasKey: true, createdAt: now - 31 * D1, lastTestAt: now - 2 * D1, tested: { claude: { verdict: 'ok', at: now - 2 * D1 } }, tail: '7c2e', fits: { claude: ok, opencode: later, codex: no, antigravity: no }, programs: ['claude'], keyVars: { claude: 'ANTHROPIC_AUTH_TOKEN' } },
    { id: 'pv-openrouter', label: 'OpenRouter', preset: 'openrouter', kind: 'openrouter', auth: 'bearer', baseUrl: 'https://openrouter.ai/api/v1', region: 'global', defaultModel: 'qwen/qwen3-coder', models: [], hasKey: true, createdAt: now - 12 * D1, lastTestAt: now - 5 * H, tested: { codex: { verdict: 'ok', at: now - 5 * H } }, tail: 'b04f', fits: { claude: ok, opencode: later, codex: ok, antigravity: no }, programs: ['claude', 'codex'], keyVars: { codex: 'OPENROUTER_API_KEY', claude: 'ANTHROPIC_AUTH_TOKEN' } },
  ];
  P.shipped = [['anthropic', 'Anthropic', 'Claude models straight from Anthropic, paid by use with your own API key'], ['deepseek', 'DeepSeek', 'DeepSeek’s models, paid by use with your own key'], ['openrouter', 'OpenRouter', 'Many vendors’ models behind one key, paid by use']]
    .map(([id, label, blurb]) => ({ id, label, blurb, console: 'https://example.com/keys', bases: [{ region: 'global', url: 'https://example.com/v1' }], models: [], defaultModel: '', baseRequired: false, fits: { claude: ok, opencode: later, codex: id === 'openrouter' ? ok : no, antigravity: no } }));
  /** what share of a key's money each program had */
  P.shares = { 'pv-openrouter': { claude: .38, codex: .62 } };
  const providerRows = () => P.providers.flatMap((p) => Object.keys(p.fits).filter((h) => p.fits[h].ok).map((h) => ({ id: p.id, name: p.label, type: 'provider', backend: h, provenance: 'third-party', loggedIn: true, localOnly: true, model: p.defaultModel, preset: p.preset, kind: p.kind, providerId: p.id, tested: p.tested[h] || null, lastTestAt: p.lastTestAt, createdAt: p.createdAt })));

  // ── what was read of each: GET /api/usage ──
  const off = { status: 'rejected', disabledReason: 'org_level_disabled', asOf: now - 5 * MIN };   // the plan does not go on paid by use
  const main = read({ five: [46, 2.1], seven: [62, 76], caps: [['Fable', 71, 76]], ago: 2, more: { orgEmail: 'zhuli@example.com', overage: off } });
  const one = { fetchedAt: now - 4 * MIN, planType: 'pro', fiveHour: { ...w(41, 2.6), usedPercent: 41, windowMinutes: 300 }, sevenDay: { ...w(36, 98), usedPercent: 36, windowMinutes: 10080 }, scopedWeekly: [{ name: 'GPT-5.3-Codex-Spark', ...w(12, 98), usedPercent: 12 }], resetCredits: { availableCount: 0 } };
  P.usage = {
    usageFolder: { asOf: now, ageMs: 0, held: false }, rateLimit: main, codexRateLimit: one, resetClaims: {}, lanesReadAt: {}, subscriptionSignedOut: false,
    accounts: {
      'sub-main': main,
      'sub-work': read({ five: [100, 1.07], seven: [71, 60], caps: [['Fable', 78, 60]], ago: 6, more: { overage: off } }),
      'sub-studio': read({ five: [12, 3.7], seven: [93, 26], caps: [['Fable', 64, 26]], ago: 3, capAgo: 47 * 60, more: { overage: off } }),
      'sub-spare': read({ five: [4, 4.4], seven: [11, 147], caps: [['Fable', 9, 147]], ago: 22, more: { overage: off } }),
      'sub-weekend': read({ five: [51, 0.8], seven: [49, 97], caps: [['Fable', 55, 97]], ago: 14, more: { overage: off } }),
      'sub-side': read({ five: [33, 1.6], seven: [77, 41], caps: [['Fable', 84, 41]], ago: 97, more: { overage: off } }),
      'sub-night': read({ five: [22, 1.9], seven: [58, 51], caps: [['Fable', 100, 51]], ago: 1, more: { overage: off } }),
      'sub-small': read({ five: [97, -0.7], seven: [34, 118], caps: [['Fable', 41, 118]], ago: 190, more: { overage: off } }),
      'sub-team': read({ seven: [38, 122], caps: [['Opus', 100, 122]], ago: 9, more: { overage: { inUse: false, status: 'allowed', asOf: now - 9 * MIN } } }),
      'sub-lab': read({ five: [28, 2.9], seven: [100, 19], caps: [['Fable', 88, 19]], ago: 1, more: { overage: { inUse: true, status: 'allowed', asOf: now - 1 * MIN }, spend: { used: 37.4, limit: 100, pct: 37.4, currency: 'USD' } } }),
      'sub-laptop': read({ five: [0, -120], seven: [43, 9], ago: 6 * 24 * 60 }),
    },
    // …and where some stand by now, by what ran here since they were read
    estimates: {
      __global__: { estimated: true, anchorAt: now - 2 * MIN, asOf: now, fiveHour: w(49, 2.1), sevenDay: null, scopedWeekly: [], sinceCostUsd: 1.9, sinceRequests: 11 },
      'sub-main': { estimated: true, anchorAt: now - 2 * MIN, asOf: now, fiveHour: w(49, 2.1), sevenDay: null, scopedWeekly: [], sinceCostUsd: 1.9, sinceRequests: 11 },
      'sub-weekend': { estimated: true, anchorAt: now - 14 * MIN, asOf: now, fiveHour: w(58, 0.8), sevenDay: w(50, 97), scopedWeekly: [cap('Fable', 57, 97)], sinceCostUsd: 6.2, sinceRequests: 37 },
    },
    logins: {}, globalLogin: { loggedIn: true, actualEmail: 'zhuli@example.com', email: 'zhuli@example.com', accountId: 'sub-main' }, codexGlobalLogin: { loggedIn: true, email: 'gpt.one@example.com', accountId: 'cxs-one' },
    codexAccounts: {
      __global_codex__: one, 'cxs-one': one,
      'cxs-two': { fetchedAt: now - 31 * MIN, planType: 'plus', fiveHour: { ...w(64, 0.9), usedPercent: 64, windowMinutes: 300 }, sevenDay: { ...w(98, 22), usedPercent: 98, windowMinutes: 10080 }, scopedWeekly: [], resetCredits: { availableCount: 1 } },   // a stored reset
      'cxs-share': { fetchedAt: now - 3 * H, planType: 'pro', fiveHour: { ...w(3, 1.2), usedPercent: 3, windowMinutes: 300 }, sevenDay: { ...w(19, 133), usedPercent: 19, windowMinutes: 10080 }, scopedWeekly: [], resetCredits: { availableCount: 0 } },
    },
    hosts: { 'h-mini': { ...read({ five: [18, 3.1], seven: [27, 88], caps: [['Fable', 21, 88]], ago: 41 }), orgEmail: 'mini@example.com', name: '书房的 Mac mini' } },
    hostAccounts: { 'h-mini:sub-spare': read({ five: [4, 4.4], seven: [11, 147], caps: [['Fable', 9, 147]], ago: 52 }) },
    homeAccounts: {
      'agy-home': { fetchedAt: now - 11 * MIN, source: 'cli-usage', reads: { total: 7, person: 1, wall: 0, afterTurn: 6, unreadAt: 0 },
        windowNames: { 'Gemini Models/5h': 'Five Hour Limit Remaining', 'Gemini Models/7d': 'Weekly Limit Remaining', 'Claude and GPT models/5h': 'Five Hour Limit Remaining', 'Claude and GPT models/7d': 'Weekly Limit Remaining' },
        limits: [{ limitId: 'Gemini Models', name: 'Gemini Models', scope: 'model', windows: [{ kind: '5h', minutes: 300, usedPct: 18, resetsAt: sec(now + 3.3 * H), state: 'running' }, { kind: '7d', minutes: 10080, usedPct: 44, resetsAt: sec(now + 74 * H), state: 'running' }] },
          { limitId: 'Claude and GPT models', name: 'Claude and GPT models', scope: 'model', windows: [{ kind: '5h', minutes: 300, usedPct: 62, resetsAt: sec(now + 2.2 * H), state: 'running' }, { kind: '7d', minutes: 10080, usedPct: 86, resetsAt: sec(now + 53 * H), state: 'running' }] }] },
    },
  };
  for (const a of P.accounts) if (a.type === 'subscription' && a.backend === 'claude') P.usage.logins[a.id] = a.id === 'sub-laptop' ? { state: 'expired', usable: false, since: now - 5 * D1 } : { state: 'live', usable: true, since: null };
  P.usage.logins['sub-new'] = { state: 'live', usable: true, since: null };

  // ── what was used, in dollars at list prices, 14 days up to today 14:32 ──
  P.days = {
    'sub-main': [41.2, 66.8, 58.1, 12.4, 8.9, 71.5, 83.2, 77.9, 90.3, 64.7, 22.6, 18.3, 96.4, 68.9],
    'sub-work': [38.4, 44.9, 61.2, 5.1, 0, 52.7, 49.8, 70.6, 58.2, 73.1, 9.4, 3.2, 81.5, 47.3],
    'sub-studio': [29.7, 35.2, 18.8, 41.6, 37.3, 22.1, 30.5, 44.7, 52.9, 38.6, 47.1, 51.8, 60.2, 21.4],
    'sub-spare': [0, 0, 6.3, 0, 0, 11.8, 0, 4.2, 0, 0, 7.7, 0, 2.6, 3.1],
    'sub-weekend': [3.4, 0, 2.1, 38.2, 44.6, 5.8, 0, 1.9, 7.3, 0, 49.5, 53.1, 12.2, 8.7],
    'sub-side': [14.8, 9.6, 22.3, 17.5, 6.1, 19.9, 25.4, 12.7, 28.1, 30.6, 11.2, 8.4, 24.9, 6.2],
    'sub-night': [55.3, 61.7, 48.9, 66.4, 58.8, 70.2, 64.1, 72.5, 59.6, 68.3, 75.9, 71.2, 80.7, 34.8],
    'sub-small': [2.1, 5.7, 0, 0, 3.3, 8.2, 6.4, 0, 1.8, 9.5, 0, 0, 7.6, 4.4],
    'sub-team': [11.9, 0, 15.2, 0, 0, 20.4, 18.7, 13.3, 26.8, 9.1, 0, 0, 31.5, 16.2],
    'sub-lab': [7.5, 12.8, 19.4, 24.1, 2.2, 28.7, 33.6, 41.9, 36.4, 27.8, 14.3, 20.6, 45.1, 18.5],
    'sub-laptop': [6.8, 4.1, 9.9, 1.2, 0, 7.4, 3.8, 2.3, 0, 0, 0, 0, 0, 0],
    'sub-new': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    'cxs-one': [9.2, 14.6, 11.3, 0, 2.4, 16.8, 13.1, 19.7, 22.5, 15.9, 4.6, 0, 27.3, 12.6],
    'cxs-two': [4.7, 8.8, 6.1, 3.9, 0, 9.3, 12.2, 10.4, 7.6, 13.8, 5.5, 2.7, 14.1, 1.9],
    'cxs-share': [0, 0, 3.2, 0, 0, 2.8, 0, 5.1, 0, 4.4, 0, 0, 3.7, 0],
    'key-company': [0.8, 1.6, 2.2, 0, 0, 1.1, 3.4, 2.7, 0.9, 4.6, 0, 0, 5.2, 1.3],
    'key-client': [0, 0.4, 0, 0, 0, 0.7, 0, 1.2, 0, 0.6, 0, 0, 0.9, 0.5],
    'pv-deepseek': [0.11, 0.24, 0.08, 0, 0.31, 0.19, 0.42, 0.27, 0.36, 0.15, 0, 0.52, 0.44, 0.18],
    'pv-openrouter': [0, 0, 0.67, 1.12, 0, 0.94, 1.48, 0.71, 0, 1.33, 0.86, 0, 1.94, 0.62],
  };
  P.days['h-mini'] = [0, 3.1, 0, 0, 0, 1.4, 2.2, 0, 4.8, 0, 0, 0, 6.3, 1.9]; P.days['sub-night'] = P.days['sub-night'].map((x, i) => Math.round((x - P.days['h-mini'][i]) * 100) / 100);   // (what ran on the Mac's own sign-in; the page's sum stays what it was)
  const LEDGER_POOLS = { 'pool-main': ['sub-main', 'sub-work', 'sub-studio', 'sub-spare', 'sub-weekend', 'sub-side'], 'pool-batch': ['sub-night', 'sub-small', 'sub-spare', 'sub-team'], 'cxp-main': ['cxs-one', 'cxs-two'] }, THROUGH = { 'pool-main sub-spare': .38, 'pool-batch sub-spare': .25 };
  for (const [id, m] of Object.entries(LEDGER_POOLS)) P.days[id] = P.days[m[0]].map((_, i) => Math.round(m.reduce((n, a) => n + P.days[a][i] * (THROUGH[id + ' ' + a] || .94), 0) * 100) / 100);   // (some was used on an account by itself, not through its pool; 备用 is in two pools, and was used through each)
  /** what share of an account was used on another machine than the one VibeSpace runs on */
  P.where = { 'h-mini': { 'h-mini': 1 }, 'sub-spare': { 'h-mini': .34 }, 'sub-main': { 'h-gpu': .04, 'h-mini': .015 }, 'sub-night': { 'h-gpu': .055 }, 'cxs-one': { 'h-mini': .05 }, 'key-company': { 'h-gpu': .3 } };
  P.shares0 = { 'h-mini': { claude: 1 } };
  const on = (host, id) => (!host ? 1 : host === 'local' ? 1 - Object.values(P.where[id] || {}).reduce((n, x) => n + x, 0) : (P.where[id] || {})[host] || 0);
  /** tokens of a dollar at list prices: nearly all are cached reads */
  P.tokens = (usd) => Math.round(usd * 1.31e6);
  const midnight = (n) => { const d = new Date(now); return new RealDate(d.getFullYear(), d.getMonth(), d.getDate() - n).getTime(); };
  const spent = (id, name) => { const d = P.days[id] || [], part = (now - midnight(0)) / D1, sum = (a) => a.reduce((n, x) => n + x, 0); return name === 'today' ? d[13] : name === 'yesterday' ? d[12] * part : name === 'week' ? sum(d.slice(7)) : sum(d.slice(0, 6)) + d[6] * part; };
  const row = (key, usd) => ({ key, cost: usd, requests: usd ? Math.max(3, Math.round(usd * 7.4)) : 0, sessions: usd ? Math.max(1, Math.round(usd / 9)) : 0, inputTokens: 0, outputTokens: 0, totalTokens: P.tokens(usd), unpricedRequests: 0, unpricedTokens: 0 });
  /** which program used a key: a third party's by its shares, an account its own, a machine's own sign-in as `shares0` says */
  const programsOf = (id) => { const p = P.providers.find((x) => x.id === id); return P.shares0[id] ? P.shares0[id] : p ? P.shares[id] || { claude: 1 } : { [(P.accounts.find((a) => a.id === id) || {}).backend]: 1 }; };
  P.span = (name, host = '', split = false) => {
    const B = { today: [midnight(0), now], yesterday: [midnight(1), now - D1], week: [midnight(6), now], 'week-before': [midnight(13), now - 7 * D1] }[name], part = (ids) => ids.map((id) => row(id, (spent(id, name) || 0) * on(host, id))).filter((r) => r.requests && (r.key === 'h-mini' || P.accounts.some((a) => a.id === r.key) || P.providers.some((p) => p.id === r.key))).map((r) => (r.key === 'h-mini' ? { ...r, type: 'host' } : r));
    const account = part(Object.keys(P.days).filter((id) => !LEDGER_POOLS[id])), sum = (k) => account.reduce((n, r) => n + r[k], 0);
    return { name, from: B[0], to: B[1] - 1, totals: { ...row('', sum('cost')), requests: sum('requests'), sessions: sum('sessions'), totalTokens: sum('totalTokens') }, range: { from: B[0] + 1000, to: B[1] - 1000 }, groups: { account, pool: part(Object.keys(LEDGER_POOLS)) },
      ...(split ? { pivots: { 'backend:account': ['claude', 'codex'].map((key) => ({ key, cells: Object.fromEntries(account.map((r) => [r.key, row(r.key, r.cost * (programsOf(r.key)[key] || 0))]).filter(([, r]) => r.cost > 0)) })) } } : {}) };
  };
  const spansAnswer = (url) => ({ since: midnight(75), clock: { zone: 'UTC', now, today: { day: new RealDate(midnight(0) + 12 * H).toISOString().slice(0, 10), from: midnight(0), until: midnight(-1) } }, spans: ((Q) => Q.get('names').split(',').map((n) => P.span(n, Q.get('host') || '', Q.get('split') === '1')))(new URLSearchParams(url.split('?')[1])) });

  // the days of the ledger: GET /api/usage-stats?from&to&pivot=… (what each program used of each account rides the spans)
  const daysAnswer = (url) => {
    const Q = new URLSearchParams(url.split('?')[1]), host = Q.get('host') || '', want = (Q.get('pivot') || '').split(','), ids = Object.keys(P.days).filter((id) => !LEDGER_POOLS[id] && (id === 'h-mini' || P.accounts.some((a) => a.id === id) || P.providers.some((p) => p.id === id))), days = Array.from({ length: 14 }, (_, i) => { const x = new RealDate(midnight(13 - i) + 12 * H); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; });
    const cells = (xs, f) => Object.fromEntries(xs.map((id) => [id, f(id)]).filter(([, n]) => n > 0).map(([id, n]) => [id, row(id, n)])), pivots = {};
    if (want.includes('day:account')) pivots['day:account'] = days.map((key, i) => ({ key, cells: cells(ids, (id) => P.days[id][i] * on(host, id)) }));
    if (want.includes('day:pool')) pivots['day:pool'] = days.map((key, i) => ({ key, cells: cells(Object.keys(LEDGER_POOLS).filter((id) => P.accounts.some((a) => a.id === id)), (id) => P.days[id][i]) }));
    return { totals: row('', 1), series: days.map((key, i) => row(key, ids.reduce((n, id) => n + P.days[id][i] * on(host, id), 0))), groups: {}, pivots };
  };

  // ── the programs on this computer: GET /api/backend-status (src/server/backend-status-route.js), GET /api/cli-copies, GET /api/cli-update ──
  const found = (path) => ({ provenance: 'shell', shell: 'bash', askedAt: now - 6 * MIN, answer: 'path', unanswered: null, cmdPath: path });
  P.status = {
    claude: { installed: true, version: '2.1.355 (Claude Code)', loggedIn: true, loginMethod: 'oauth', machineLoginState: 'live', keyHelper: false, install: { binPath: '/home/me/.local/bin/claude', userLocal: true }, namedLoggedIn: 14, namedUnread: 0, namedUnreadable: 0, ...found('/home/me/.local/bin/claude') },
    codex: { installed: true, version: 'codex-cli 0.152.0', loggedIn: true, install: { binPath: '/home/me/.nvm/versions/node/v24.11.1/bin/codex', userLocal: true }, namedLoggedIn: 4, namedUnread: 0, namedUnreadable: 0, ...found('/home/me/.nvm/versions/node/v24.11.1/bin/codex') },
    antigravity: { installed: true, version: '1.5.19', loggedIn: null, email: null, loginMethod: null, namedLoggedIn: 1, namedUnread: 0, namedUnreadable: 0, ...found('/home/me/.local/bin/agy'), sandbox: { state: 'ok' } },
    opencode: { installed: false, version: null, loggedIn: null, setup: { install: 'npm install -g @opencode/cli@latest', page: 'https://opencode.ai/docs/', pkg: '@opencode/cli', old: ['opencode-ai'], signIn: 'opencode auth login --standalone', offers: ['OpenAI', 'Claude Agent'] }, provenance: 'shell', shell: 'bash', askedAt: now - 6 * MIN, answer: 'none', unanswered: null, cmdPath: null },
  };
  // CLAUDE CODE HAS AN UPDATE WAITING, in the one way the product knows it: a newer copy than the one the shell runs stands on this computer
  const nvm = '/home/me/.nvm/versions/node/v24.11.1', newer = nvm + '/lib/node_modules/@anthropic-ai/claude-code', runs = '/home/me/.local/share/claude/versions/2.1.355';
  P.copies = { claude: { ok: true, backend: 'claude', command: 'claude', newer: { version: '2.1.358', than: '2.1.355', pkgDir: newer.replace('/home/me', '~') }, decides: { kind: 'path', dir: '~/.local/bin' }, bound: { max: 40 },
    copies: [{ id: 'own', version: '2.1.355', pkgDir: runs.replace('/home/me', '~'), folder: null, shell: true }, { id: nvm, version: '2.1.358', pkgDir: newer.replace('/home/me', '~'), folder: 'v24.11.1', shell: false, recipe: 'npm install -g --prefix ~/.local @anthropic-ai/claude-code@2.1.358' }] } };
  P.updating = { ok: true, running: [], since: {}, last: {}, own: { claude: ['update'], antigravity: ['update'] } };

  // ── the hooks of this computer: GET /api/agent-hooks ──
  P.hooks = { claude: { installed: true, fileExists: true }, codex: { installed: true, fileExists: true }, optedOut: false, integrationOff: false, cliConfig: { receipts: [{ harness: 'claude', key: 'cleanupPeriodDays', rel: '.claude/settings.json', path: 'cleanupPeriodDays', state: 'unchanged', want: 3650, readAt: now - 6 * MIN }], off: [], lastWrite: null } };

  // ── the paired machine: GET /api/hosts and its three looks ──
  P.self = { name: '工作站', platform: 'linux' };
  P.hosts = [{ id: 'h-gpu', name: 'gpu-box', transport: 'ssh', user: 'me', host: '192.0.2.17', port: 22, createdAt: now - 130 * D1, exit: { use: { mode: 'everyone', who: [], except: [] }, run: { mode: 'everyone', who: [], except: [] }, hub: { mode: 'everyone', stored: true, source: 'stored' }, updatedAt: now - 90 * D1, lastRun: null } },
    { id: 'h-mini', name: '书房的 Mac mini', transport: 'dial', deviceId: 'dev-mini', online: true, user: '', host: '', createdAt: now - 80 * D1,
    dial: { firstConnectAt: now - 80 * D1, lastConnectAt: now - 27 * H, mintedHost: 'space.example.com', lastAccept: { at: now - 27 * H, from: '192.0.2.44', platform: 'darwin', attempt: 0 } },
    devicePolicy: { source: 'device', allow: ['run', 'files', 'socks', 'lan', 'sessions', 'upgrade'] }, runtime: { state: 'ok', node: '24.11.1', openssl: '3.5.4', own: true, floor: '24.11.0', fix: null },
    exit: { use: { mode: 'everyone', who: [], except: [] }, run: { mode: 'only', who: [{ kind: 'group', id: 'g-1', name: '写代码' }], except: [], ask: true }, hub: { mode: 'everyone', stored: true, source: 'stored' }, updatedAt: now - 20 * D1, lastRun: null } }];
  const none = { installed: false, version: null, loggedIn: null };   // (Antigravity and OpenCode there: as the hub is to answer it once it asks that machine's login shell for them; today it says nothing of them)
  P.hostStatus = { 'h-gpu': { claude: { installed: true, version: '2.1.341 (Claude Code)', loggedIn: false, loginMethod: null }, codex: { installed: false, version: null, loggedIn: false }, antigravity: none, opencode: { ...none, setup: { install: 'npm install -g @opencode/cli@latest', page: 'https://opencode.ai/docs/' } }, cliWhere: { claude: { answer: 'path', shell: 'bash', path: '/home/me/.local/bin/claude' } } }, 'h-mini': { antigravity: none, opencode: { ...none, setup: { install: 'npm install -g @opencode/cli@latest', page: 'https://opencode.ai/docs/' } }, claude: { installed: true, version: '2.1.358 (Claude Code)', loggedIn: true, loginMethod: 'oauth' }, codex: { installed: true, version: 'codex-cli 0.152.0', loggedIn: true }, cliWhere: { claude: { answer: 'path', shell: 'zsh', path: '/Users/me/.local/bin/claude' }, codex: { answer: 'path', shell: 'zsh', path: '/opt/homebrew/bin/codex' } } } };
  const verdict = (o) => ({ usable: false, how: null, reason: 'dial-no-ship', linked: false, held: false, heldVerified: false, ...o });
  const TOKEN = ['sub-main', 'sub-work', 'sub-studio', 'sub-weekend', 'sub-night', 'sub-small', 'sub-team'];
  P.hostAccounts = {
    'h-mini': () => ({ platform: 'darwin', subscription: { loggedIn: true, email: 'mini@example.com' }, cliKey: { present: false }, keyHelper: false, codex: { loggedIn: true, email: 'gpt.one@example.com', plan: 'pro' }, hostSubs: ['sub-spare'], hostSubEmails: { 'sub-spare': 'beiyong@example.com' }, hostSubLoginStatus: {}, ownLogins: {},
      verdicts: Object.fromEntries(P.accounts.map((a) => [a.id, a.id === 'sub-spare' ? verdict({ usable: true, how: 'host-held', reason: null, held: true, heldVerified: true, dirEmail: 'beiyong@example.com' }) : TOKEN.includes(a.id) ? verdict({ usable: true, how: 'oat', reason: null }) : a.type === 'api' ? verdict({ usable: true, how: 'ship', reason: null }) : a.id === 'cxs-one' ? verdict({ usable: true, how: 'host-login', reason: null, linked: true }) : verdict(a.pooled ? { reason: 'pool-local-only' } : {})])) }),
    'h-gpu': () => ({ platform: 'linux', subscription: { loggedIn: false, email: null }, cliKey: { present: false }, keyHelper: false, codex: { loggedIn: false, email: null, plan: null }, hostSubs: [], hostSubEmails: {}, hostSubLoginStatus: {}, ownLogins: {},
      verdicts: Object.fromEntries(P.accounts.map((a) => [a.id, TOKEN.includes(a.id) ? verdict({ usable: true, how: 'oat', reason: null }) : a.type === 'api' ? verdict({ usable: true, how: 'ship', reason: null }) : verdict(a.pooled ? { reason: 'pool-local-only' } : { reason: 'ship-off' })])) }),
  };
  const tools = (old) => ({ tools: Object.fromEntries(['vibespace-hook', 'vibespace-status', 'vibespace-task', 'vibespace-ask', 'vibespace-jobs', 'vibespace-mail', 'vibespace-browser'].map((n) => [n, { present: true, current: !(old && n === 'vibespace-browser') }])), node: true, hooks: { claude: true, codex: !old }, keeperSessions: old ? 0 : 2, cliConfig: [], refused: null });
  P.hostTools = { 'h-mini': tools(false), 'h-gpu': tools(true) };

  // ── the live conversations: the hub's push `active-sessions` and GET /api/active ──
  let n = 0;
  const conv = (name, backend, by, more = {}) => {
    const id = 'conv-' + (++n), uuid = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, a = P.accounts.find((x) => x.id === by.account) || P.providers.find((x) => x.id === by.account) || {}, m = by.on ? P.accounts.find((x) => x.id === by.on) || {} : null;
    return { id, name, nameExplicit: true, cwd: '/home/me/' + (more.dir || 'space'), host: more.host || null, hostName: more.host ? P.hosts.find((h) => h.id === more.host).name : null, createdAt: now - (more.hours || 2) * H, backend, backendSessionId: uuid, sessionKey: `${backend}:${uuid}`, claudeSessionId: backend === 'claude' ? uuid : null, idThere: true, sourceKind: null, agentKind: 'primary', agentRole: '', agentNickname: '', parentThreadId: null, mode: 'chat', turn: more.turn || 'idle', todo: null,
      accountId: by.account || null, accountName: a.name || a.label || null, accountTail: null,
      auth: by.on ? { source: 'pooled', name: a.name, poolTarget: m.name, poolTargetId: by.on, placement: by.pinned ? 'pinned' : 'automatic', pinned: by.pinned ? m.name : null, pinnedId: by.pinned ? by.on : null } : { source: backend === 'codex' ? 'codex-subscription' : a.type === 'api' ? 'api-key' : 'subscription', name: a.name || a.label || null } };
  };
  P.sessions = [
    conv('登录页重做', 'claude', { account: 'pool-main', on: 'sub-main' }, { turn: 'running', hours: 3 }), conv('接口文档整理', 'claude', { account: 'pool-main', on: 'sub-main' }, { turn: 'running', hours: 26 }), conv('导出功能的测试', 'claude', { account: 'pool-main', on: 'sub-main' }, { hours: 7 }),
    conv('首页改版', 'claude', { account: 'pool-main', on: 'sub-studio', pinned: true }, { turn: 'running', hours: 51 }), conv('周报草稿', 'claude', { account: 'pool-main', on: 'sub-weekend' }, { hours: 1, dir: 'notes' }), conv('数据库迁移', 'claude', { account: 'pool-main', on: 'sub-work' }, { turn: 'waiting', hours: 5 }),
    conv('夜间跑批 · 分类', 'claude', { account: 'pool-batch', on: 'sub-night' }, { turn: 'running', hours: 15, dir: 'batch' }), conv('夜间跑批 · 摘要', 'claude', { account: 'pool-batch', on: 'sub-night' }, { turn: 'running', hours: 15, dir: 'batch' }), conv('论文复现', 'claude', { account: 'sub-lab' }, { turn: 'running', hours: 30, dir: 'lab' }),
    conv('重构构建脚本', 'codex', { account: 'cxp-main', on: 'cxs-one' }, { turn: 'running', hours: 2 }), conv('代码审查', 'codex', { account: 'cxp-main', on: 'cxs-one' }, { hours: 9 }), conv('客户报价单', 'claude', { account: 'key-client' }, { hours: 1, dir: 'client' }), conv('图标整理', 'antigravity', { account: 'agy-home' }, { turn: 'running', hours: 1 }), conv('相册去重', 'claude', { account: null }, { hours: 4, host: 'h-mini' }), conv('训练日志分析', 'claude', { account: 'sub-night' }, { turn: 'running', hours: 6, host: 'h-gpu', dir: 'train' }),
  ];

  // ── A LINE THAT ASKS (not in the page as it opens: a scene, the reverse test's tool or «#ask» behind the address asks for it): the person signed in again, and the address that came is not the one the line had. The sign-in is held, so the line is signed out until it is answered ──
  P.asksWhose = (id = 'sub-laptop', email = 'laptop.2026@example.com') => { const a = P.accounts.find((x) => x.id === id), at = Date.now() - 2 * MIN; Object.assign(a, { loggedIn: false, loginState: { state: 'logged-out' }, reloginAsk: { at, email } }); P.usage.logins[id] = { state: 'signed-out', usable: false, since: at }; };
  const answered = {}, whose = (u, b) => {   // the two answers, and the way back from each
    const id = decodeURIComponent(u.split('/')[3]), a = P.accounts.find((x) => x.id === id), q = a && a.reloginAsk, was = answered[id], live = { loggedIn: true, loginState: goodLogin(30) }; if (!a) return { error: 'no such account' }; changed();
    if (b.answer === 'undo') { if (!was) return { success: true, outcome: 'none' }; if (was.made) P.accounts.splice(P.accounts.findIndex((x) => x.id === was.made), 1); Object.assign(a, was.row); P.usage.logins[id] = was.login; delete answered[id]; return { success: true, outcome: 'asks' }; }
    if (!q) return { success: true, outcome: 'none' }; const kept = answered[id] = { row: { loggedIn: a.loggedIn, loginState: a.loginState, email: a.email, reloginAsk: q }, login: P.usage.logins[id] }; delete a.reloginAsk;
    if (b.answer === 'same') { Object.assign(a, live, { email: q.email || a.email }); P.usage.logins[id] = { state: 'live', usable: true, since: null }; return { success: true, undo: true, outcome: 'same', account: { id, name: a.name } }; }
    const made = sub(id + '0', q.email || 'new2@example.com', '', PRO, { ...live, email: q.email || 'new2@example.com', inPools: false, createdAt: Date.now() }); P.accounts.push(made); P.days[made.id] = new Array(14).fill(0); P.usage.logins[made.id] = { state: 'live', usable: true, since: null }; kept.made = made.id;
    return { success: true, undo: true, outcome: 'split', account: { id: made.id, name: made.name } };
  };

  // ── the answers. Each takes a moment, as the hub's do (the look for other copies of a program longer than the rest: the page draws it into a row that stands already) ──
  const soon = (ms) => new Promise((r) => setTimeout(r, ms)), json = (x, ms) => soon(ms).then(() => new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } })), said = { success: true, ok: true };
  const changed = () => { gen++; };
  const GET = [
    [/^\/api\/accounts(\?|$)/, () => accountsAnswer()], [/^\/api\/usage(\?|$)/, () => P.usage], [/^\/api\/usage-stats\/spans\?/, (u) => spansAnswer(u)], [/^\/api\/usage-stats\?/, (u) => daysAnswer(u)],
    [/^\/api\/backend-status(\?(recheck=1)?)?$/, () => P.status], [/^\/api\/cli-update$/, () => P.updating], [/^\/api\/cli-copies\?/, (u) => P.copies[new URLSearchParams(u.split('?')[1]).get('backend')] || { ok: true, copies: [], decides: {} }], [/^\/api\/cli-registration$/, () => ({ hub: null })],
    [/^\/api\/agent-hooks$/, () => P.hooks], [/^\/api\/hosts(\?|$)/, () => ({ hosts: P.hosts, self: P.self, key: { exists: false, path: '', publicKey: '' } })], [/^\/api\/hosts\/[^/]+\/backend-status/, (u) => P.hostStatus[u.split('/')[3]]], [/^\/api\/hosts\/[^/]+\/accounts-status/, (u) => P.hostAccounts[u.split('/')[3]]()], [/^\/api\/hosts\/[^/]+\/agent-tools/, (u) => P.hostTools[u.split('/')[3]]],
    [/^\/api\/accounts\/[^/]+\/reset-credit(\?|$)/, (u) => { const id = decodeURIComponent(u.split('/')[3]), a = P.accounts.find((x) => x.id === id) || {}, r = P.usage.codexAccounts[id] || {}; return { key: id, name: a.name, vendor: 'openai', backend: 'codex', creditsLeft: (r.resetCredits || {}).availableCount || 0, remainingPct: 100 - ((r.sevenDay || {}).usedPercent || 0), resetsAtSec: (r.sevenDay || {}).resetsAt || null, periodSec: 7 * 86400, readsFirst: true, helper: true }; }],
    [/^\/api\/desktop\/machine-desktop\/signins$/, () => ({ signins: {} })], [/^\/api\/active(\?|$)/, () => ({ sessions: P.sessions })],
  ];
  // a press that changes something changes it here; no press reaches a program, a vendor or a file
  const ACT = [
    [/^\/api\/accounts\/tails$/, (u, b) => (b.hostId ? { ok: true, tails: { hostCliKey: null } } : { ok: true, tails: P.tails, gen: 'plant:' + gen })], [/^\/api\/providers\/list$/, () => ({ shipped: P.shipped, providers: P.providers })],
    [/^\/api\/accounts\/default$/, (u, b) => { P.defaults[{ codex: 'defaultCodexAccountId', antigravity: 'defaultAntigravityAccountId' }[b.backend] || 'defaultAccountId'] = b.id || null; changed(); return said; }],
    [/^\/api\/(accounts|providers)\/([^/]+)$/, (u, b, method) => { const id = decodeURIComponent(u.split('/')[3]), at = P.accounts.findIndex((a) => a.id === id), p = P.providers.find((x) => x.id === id); if (method === 'DELETE') { if (at >= 0) P.accounts.splice(at, 1); else P.providers = P.providers.filter((x) => x.id !== id); } else { if (at >= 0) Object.assign(P.accounts[at], b); if (p) Object.assign(p, b); } changed(); return said; }],
    [/^\/api\/accounts\/[^/]+\/relogin-answer$/, whose],
    [/^\/api\/providers\/[^/]+\/test$/, () => ({ ok: true, verdict: 'ok', at: clock() })], [/^\/api\/usage\/refresh$/, () => said],
    [/^\/api\/cli-update$/, (u, b) => { P.updating = { ...P.updating, running: [b.backend], since: { [b.backend]: clock() } }; return { started: true, since: clock() }; }],
    [/^\/api\/(accounts|providers|hosts|usage|cli-|agent-hooks)/, () => ({ error: 'the plant answers nothing here', code: 'plant' })],
  ];
  const realFetch = window.fetch;
  window.fetch = (u, o) => {
    const url = String((u && u.url) || u).replace(location.origin, ''), method = String((o && o.method) || (u && u.method) || 'GET').toUpperCase();
    let body = {}; try { body = JSON.parse((o && o.body) || '{}'); } catch { }
    for (const [re, f] of [...P.answers, ...(method === 'GET' ? GET : ACT)]) if (re.test(url)) { const a = f(url, body, method); if (a === undefined) continue; P.asked.push(`${method} ${url}`); return json(a, /cli-copies/.test(url) ? 150 : 4); }
    return realFetch(u, o);
  };
  // …and what the hub pushes by itself (the hub behind this page has no account, no machine and no conversation)
  const push = (d) => (d.type === 'active-sessions' ? { ...d, sessions: P.sessions } : d.type === 'accounts-updated' ? { ...d, ...accountsAnswer() } : d.type === 'hosts-updated' ? { ...d, hosts: P.hosts } : d);
  const WS = window.WebSocket;
  window.WebSocket = class extends WS {
    set onmessage(f) { super.onmessage = typeof f !== 'function' ? f : (e) => { let d = null; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : null; } catch { } const p = d && push(d); f.call(this, p && p !== d ? new MessageEvent('message', { data: JSON.stringify(p) }) : e); }; }
    get onmessage() { return super.onmessage; }
  };
})();
