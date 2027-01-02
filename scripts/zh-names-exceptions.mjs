// WHAT THE RULES OF scripts/zh-names.mjs CANNOT TELL FROM THE ENGLISH, read by a person (主开发 r20173). By the English sentence:
//   SAY   words of the sentence given by hand, before the rules go over it: [what stands there, what it says now]. One that stands there no more does nothing, so a sentence that was written anew is never overwritten.
//   KEEP  an older word that means another thing in this sentence, with the reason: the rules pass over it and the check does not count it.
export const SAY = {
  // the sign-in went through, which is no permission
  "Allowed once — this sign-in went through; the policy stays: ask each time.": [["这次登录已放行", "这次登录已通过"]],
  // letting an unproved device in is no «allow» of a step
  "Let in without a key": [["不带密钥放行", "允许不带密钥进入"]],
  "If its agent cannot prove a key (an empty or unreadable key file, an agent older than the key), let it in without one: Remote → {machine} → Host key… → Let in without a key.": [["不带密钥放行", "允许不带密钥进入"]],
  "Device key forgotten: the next agent that proves a key is pinned, and one that proves none is refused. An agent that cannot prove one can be let in without a key.": [["可以不带密钥放行", "可以在不带密钥时进入"]],
  "The daemon on this machine is <b>dialed in, but its link is refused</b> — ops fall back to ssh until it is let in; the machine's row says why and what to do.": [["在放行之前操作回退到 ssh", "在允许它进入之前，操作回退到 ssh"]],
  // a proxy with a list of what passes
  "Its browser reaches only the sites you list in its settings: VibeSpace runs it inside its own allowlisting proxy.": [["放行代理", "白名单代理"]],
  // «allow» twice in one clause reads as a slip
  "timed out — the agent's command was refused; Allow now = its next run of this command goes through (once)": [["时直接放行", "时直接通过"]],
  "timed out — the agent's command was refused; the server restarted since, so an Allow now would let nothing through — its next run asks again": [["现在允许也不会放行任何东西", "现在允许也不再生效"]],
  "Allow once lets it go ahead, with the other acts of this kind by {who} waiting beside it — no one else's. Always on this machine sets Hub automation of {machine} to Always allow — every kind and every asker, no more asks. Deny refuses it. No answer in 60 s: refused.": [["「允许一次」放行这一次", "「允许一次」只允许这一次"]],
  // both are named: the device agent, and the agents that work
  "The device agent runs as administrator — agents can type into windows you opened as administrator (you choose which, in the allow list)": [[" — 代理能向", " — 智能体能向"]],
  "When the device agent runs as administrator, agents can type into windows you opened as administrator — and you choose which, in the allow list. VibeSpace never elevates on its own; Windows asks you to confirm.": [["运行时，代理能向", "运行时，智能体能向"]],
  "What VibeSpace itself, its background jobs and agents' tools may do on a paired machine, or on one reached by SSH, without your click (run a command, change files, use its keyboard, install an app, install or update its agent …), for every machine whose \"Who can use it\" dialog does not set Hub automation. Ask me each time = an agent’s tool asks you with an urgent card and is refused after 60 s; VibeSpace’s own acts and background jobs leave one notice in For you per machine and kind and are refused until you choose Always allow. On a machine reached by SSH the shared folders are still kept in step and conversations are still read. Your own clicks never ask; vibespace-exit follows its own two lists.": [["以及 agent 的工具", "以及智能体的工具"], ["= agent 的工具", "= 智能体的工具"]],
  "{machine}’s agent is too old for a hand-over — it updates itself with VibeSpace": [["不能交给 agent", "不能把窗口交给智能体"]],
  "By default the agent runs as administrator (Windows asks you to confirm once), so with keyboard & mouse it can also type into windows you opened as administrator.": [["，代理以管理员", "，设备服务以管理员"]],
  // the first is the agent's conversation, the second the one it asks to see: in Chinese both are 对话
  "Approve (this session, this conversation)": [["批准（仅这个会话，仅这个对话）", "批准（仅此智能体，仅此对话）"]],
  "Approve (this session, this conversation) lets {agent} see this ONE conversation — nothing else; the group defaults are untouched. Deny tells the agent no. Both presses are on this item; its line opens the conversation.": [["批准（仅这个会话，仅这个对话）", "批准（仅此智能体，仅此对话）"]],
  "Approve or deny from the conversation's Reach dialog — this item opens the conversation. Approving grants that ONE session visibility on that ONE conversation; group defaults are untouched.": [["只让这一个会话看到", "只让这一个智能体看到"]],
  "Approve or deny from the conversation's Reach dialog (rail → Channels → row menu → Reach…). Approving grants that ONE session visibility on that ONE conversation; group defaults are untouched.": [["只让这一个会话看到", "只让这一个智能体看到"]],
  "Lets this ONE agent conversation see this ONE conversation — the group defaults stay as they are": [["这一个 Agent 会话看到", "这一个智能体看到"]],
  "Approved — that agent conversation can see this conversation now": [["那个 Agent 会话现在", "那个智能体现在"]],
  "Nothing to restart — this session has no conversation id yet": [["该会话还没有对话 id", "这个对话还没有 ID"]],
  // the device the page is open on is «此设备», and nothing else is
  "No microphone was found on this device": [["这台设备上没有", "此设备上没有"]],
  "another tab or window of yours on this device": [["这台设备", "此设备"]],
  "this file could not be read on this device — it may have been moved or deleted since it was picked": [["本设备", "此设备"]],
  "valid for {total} · {left} left by this device's clock": [["按本机时间", "按此设备的时间"]],
  "time is up by this device's clock — waiting for the server": [["按本机时间", "按此设备的时间"]],
  "This device’s browser cannot reach the sign-in command running on the hub, so the page shows a code instead.": [["这台设备的浏览器", "此设备的浏览器"]],
  // two machines in one sentence: the one VibeSpace runs on is 本机
  "The VibeSpace agent on {machine} can't copy a profile yet — copying logins works on this computer only for now.": [["只能在这台电脑上", "只能在本机"]],
  "That machine's VibeSpace agent can't copy a profile yet — copying logins works on this computer only for now.": [["只能在这台电脑上", "只能在本机"]],
  "Automatic follows the computer it goes out by. That computer did not say it, so it acts as this machine's": [["所以按这台机器的来", "所以按本机的来"]],
  // the box a conversation is drawn in, which is no 对话框 (a dialog)
  "Show how warm each conversation's prompt cache still is (a band on its box; green to red over the cache hour; nothing after it expires). Off by default. It costs nothing: no request and no timer of its own — it rides the session list the page already asks for.": [["会话框上", "对话卡片上"]],
  "Prompt-cache warmth on conversation boxes": [["会话框上", "对话卡片上"]],
  // a device in the list, not the one the page is open on
  "New session on this device": [["在此设备上开新会话", "在这台设备上新建对话"]],
  "Rename this device": [["重命名此设备", "重命名设备"]],
};
export const KEEP = {
  "Through this VibeSpace": { words: ["经本实例代理"], why: "代理 is the proxy: a service opened through this VibeSpace" },
  "It registers a launchd agent: it starts when you log in and restarts if it stops.": { words: ["launchd 代理"], why: "macOS's own name for what starts at a login" },
  "One bounded read-only request to api.browserbase.com with this key; creates no session, runs no page.": { words: ["不创建会话"], why: "a browser session at that vendor" },
  "One bounded read-only request to api.browser-use.com with this key; creates no session, runs no page.": { words: ["不创建会话"], why: "a browser session at that vendor" },
  "{machine} already shows a RemoteApp session — Windows gives one remote session per machine; use that window or stop it first": { words: ["远程会话"], why: "the sign-in session Windows gives out" },
  "VibeSpace keeps this app's logins for it in its own session; after you forget them the app asks again.": { words: ["应用的会话"], why: "the session a desktop application runs in" },
  "The desktop is up without its session: looking up {names} got no answer in time. Close the Desktop and open it again to retry.": { words: ["没有会话"], why: "the session of a desktop (its bus)" },
  "How much each profile's browser records may take — the before/after screenshots and the list of actions. Over it, the screenshots of the oldest sessions are removed first; the list of what the agent did is always kept. Records are never removed for being old. Default 1024 MB (1 GB), at least 64 MB.": { words: ["最旧会话"], why: "a session of a browser" },
  "ON (default): every action an agent sends to its browser is kept as a before and an after screenshot with the click point or element box and the command — expandable on the tool card in the transcript, as a timeline in the live view and as a replay of each browser session. A fill's value and a type's text are never stored (only their length). Each profile keeps its records up to the size below; over it, the oldest sessions' screenshots are removed first and every action list stays. A screenshot of a logged-in page is a secret. OFF: nothing is recorded.": { words: ["最旧会话"], why: "a session of a browser" },
  "How long an agent's browser may sit idle before its daemon shuts itself down. Set explicitly because the installed CLI has NO default (and newer ones exempt browsers with a visible window), so nothing else would ever reclaim the browsers this feature creates — one per browsing session instead of one per machine. 0 = never shut down for idleness, which is the CLI's own meaning and a real choice (a named browser no agent has used still stops by the next setting); anything unreadable falls back to 15 minutes.": { words: ["浏览会话"], why: "a session of a browser" },
  "Claude login for \"{name}\" expires in {left} ({when}) — re-login it in Manage Agents (its last login session lasted only ~{span} — this org's session policy may be short)": { words: ["会话策略"], why: "how long an organization lets a sign-in last" },
};
