# Changelog

What changed for you, newest first. Engineers' notes: docs/changelog-engineering.md.

## 2027.1.3 — 2027-01-02

### Added
- A team can use pay-per-use accounts within an amount and an expiration you set. Work stops as soon as the limit is reached, and you are told.
- A team's Settings begin with what applies to everyone: asking before acting, models, use per day, how many work at once; each says who set it.
- A team's Settings have a change history: who changed what, day by day, with a link to each setting.
- The top of a team's window shows who used how much: by label, member or task, for today, 7 or 30 days; real payments stand apart.
- Under a team's chart you can see the team as it was on recent evenings, or play them day by day. On the first day after the update there is one.
- A team's window can start a new member, or bring in a conversation you already have.
- In Ports, a service at the same address as VibeSpace has a mark; press it to read what that means.
- A new conversation with Claude gets a short name after its first answer, for one very small request. You can turn this off in Settings; a name you set stays.
- Full search covers Antigravity, OpenCode, ACP agents and conversations whose file is gone; it lists what it could not search, and why.
- A conversation on another device opens at once, from a copy or its newest messages there, and says how recent it is; over 64 MB works too.

### Changed
- A new VibeSpace without a password asks each browser for an access code once; `vibespace code` shows it. One already in use stays as it was.
- In Usage, “By project” names the device of a folder that is on another one; point at a folder or press it for its three largest conversations.
- The history of a stopped Codex conversation opens in under a second and is complete, whatever its length.
- When you rename a conversation, the new name appears everywhere at once: notifications, groups, tasks and messages between agents.
- VibeSpace now creates its copies of your conversations in the background, starting with those that Claude or Codex will delete soonest.
- A conversation of another device, once opened here, stays available with that device off or the original deleted; old copies are compressed.
- On a phone, a small arrow stands for the open windows; the number that looked like a count of results is gone.
- In Chinese, each thing now has one name on every page.
- In a team's account list, accounts are grouped by agent program.
- In a team's window, “Messages only” and “Full process” now apply only to the conversation you are in.
- Searching or filtering the Task Groups list shows only groups and teams with a match; one line says how many were left out.

### Fixed
- A maximized window goes back to its earlier place and size with “Restore” after the page was opened again, and no longer fills the workspace.
- A window placed by a layout button or a shortcut gets its size back when you drag it out; one you resized by its edge keeps that size.
- What you write while handing a browser back to another VibeSpace's agent is no longer lost if the connection drops; you see whether it arrived.
- On the first start after an update, the page no longer stands still for some seconds after it opens.
- A member's permission mode that you gave back to the lead no longer returns at the next start; the page says which mode is in use until then.
- A message to a member by name, written at the moment it has just stopped, is no longer sent back now and then; the member is started and gets it.
- The text shown at the pointer no longer stays on the screen after what it described is gone.
- Renaming a branch before its first message no longer renames the conversation it was created from.
- A name that you removed from a Claude conversation no longer comes back when the conversation is opened again.
- Search results mark messages that are no longer part of the conversation because it was rewound.
- In a narrow sidebar, “Scan ports” stays on one line and port numbers show in full; in Settings, the button that restores a default stays inside its row.
- After the first answer of a new conversation, the list shows “At rest” at once instead of staying on “Working”.
- In Antigravity conversations, messages from other agents are no longer shown as your own when the conversation is opened again or shown in the team view.
- A team's window no longer flashes in the taskbar while it is in front; point at its tile to see who is waiting and for what.
- In your conversation with a team, the same message no longer appears twice.
- An HTML preview no longer appears and then turns white. Resizing its window keeps your place and what you typed.
- The sidebar no longer flickers while a team is being reorganized: a run of changes is drawn together, at most once a second.

## 2027.1.2 — 2027-01-01

### Added
- A team's window shows what each member is doing; its name opens a panel to see how it goes, change what it may do, bring it back or archive it.
- A team's tasks have a page: which wait for you, which nobody has, which are at work; give one out, accept it, hand it back or end it there.
- Members can stand under labels, each with somebody in charge; a task can go to a label, and the team's chart draws a label as a box.
- Where you pick a permission mode, you see which one the program itself is set to now, and what was allowed beforehand.

### Changed
- A member asks its lead first to delete in its own folder or run several commands in one line; program settings, .git and .ssh still come to you.
- A conversation has the name its program gives it, as in the Codex app or Claude; the list still finds it by the words it began with.
- In Usage, dollars with “≈” are tokens at API prices, not a bill; a new tile says what was really paid by keys and third-party providers.
- In the file that Usage exports, the column “estCost” is called “atApiPrices”; a sheet of yours that reads the old name has to follow.
- Before an Antigravity account is removed, you see how many conversations it has, that they stay readable, and how to go on with one.
- Before a conversation is deleted for good, you see what goes, and what its program keeps by itself, such as the title.
- While VibeSpace cannot read your settings, a new Claude Code conversation asks every time, and says why.
- A conversation with a picked permission mode, forked into a terminal, gets no more leave than it had; where that is not known, it asks every time.
- A version says which one of its month it is: 2027.1.2 is January, version 2.

### Fixed
- “New File” with a name that is taken no longer empties that file; it asks you for another name.
- With one Files window on two devices, one that moved to another machine no longer lets the other delete a file there; a delete names the machine.
- What you type while the code editor reads its file again is no longer overwritten.
- A program in a minimized window is no longer shrunk to its smallest size; its name and picture stay.
- The long summary of a compaction is no longer shown as your own words after a chat is read again; it is a “Context compacted” card.
- A stopped Antigravity conversation opens with all its history, also what was said in its own terminal, and stays readable without its account.
- A deleted Antigravity conversation no longer comes back into the list.
- Codex conversations whose file is gone stay in the list and can still be read.
- After you stop Antigravity, a step that had just begun no longer shows as running for ever; it says that it was stopped.
- An Antigravity conversation that no account holds any more says so when you resume it, and no longer starts an empty one under its name.
- “Ask every time” picked for a conversation holds at Resume and Restart, also from a page that had not heard of the change yet.
- “Resume what was stopped” says which members are on hold, and about how many dollars it takes where a login is paid by a key.
- In the sidebar, the numbers of “Manage agents” stand in place from the start, and each thing takes one line also when it is narrow.
- A turn that you stopped says “Stopped here” in the team's talk, whatever program it ran in.
- On a phone, a reminder for one item of “For you” opens that item, not only the list.
- A program that fetches a conversation's replies by webhook gets every one, however long it was away.
- Enter on “Cancel” in a question now cancels; before, it counted as a yes, for a deletion too.
- A hover tip no longer stays on the screen after the thing it was for is gone.

## 2027.1.1 — 2027-01-01

### Added
- “Manage agents” is one page now: programs, computers, accounts and keys, how much each account has used, when that starts over, and which one needs you.
- “Manage agents” installs, updates and removes Claude Code, Codex and others on each connected computer, and lists what a removal deletes first.
- A team's lead or member can mark words as yours: a reminder you asked for, or the result of a job in the background, then stands in the team's talk.
- What a conversation is doing is one word, the same everywhere, read from the conversation itself; a press on “N at work” shows only those.
- A team can belong to several Task Groups at once.
- By command, a team's lead gives members numbered tasks, sees what came of each and what it used, and asks who gave a right; a page comes later.
- A key that is paid by use can be the default of new conversations, by your own press and after a question; no existing conversation moves onto it.
- “Delete this conversation…” removes an ended conversation for good: it says what goes and what stays, and asks whether the program’s own file goes too.

### Changed
- A member asks its lead first, also for some steps that need a yes; what the lead cannot answer, or leaves, comes to For you with the reason.
- A card that needs your yes says first who asks, and of which team; “Allow once” lets through that one step only.
- In Usage a team is one row, and a press unfolds its members; a day ends at midnight in your own time zone.
- The taskbar says what each conversation is doing; a team’s chart is laid out anew, so that one sees at a look who talks with whom.
- A new account pool starts empty and you choose who is in it; the default account, the pools and the keys say who set them, and when.
- “Resume what was stopped” says first who goes on, then who does not, why, and when its usage is back; percents for a subscription, dollars only where you pay.
- Permission modes have plain names, such as “Allow everything, never ask” or “Never ask, stop what is risky”, with the program’s own word behind.
- Versions are numbered year.month.release, and this is 2027.1.1; an update over many versions folds them by month.

### Fixed
- After VibeSpace updates or restarts, a conversation goes on as it was: at work or resting, a question that waits for you, a limit it ran into.
- When Antigravity asks you something, it waits for your answer; before, it got an empty one at once and went on.
- A Claude terminal that brings back an older conversation takes its window along, and so does a Codex terminal on a paired computer.
- One command of Codex is one card when its chat is opened again; before, it could become two.
- What Antigravity or another ACP agent said stays after its window is closed.
- Claude conversations whose file is gone stay in the list and can still be read; they cannot be resumed.
- A member on hold comes back when the hold ends, also if its computer was off meanwhile; a turn cut by a hold says so, no longer as if you had pressed Stop.
- The list of all channels goes on to older mail as you scroll; before, it sometimes ended at the newest few dozen.
- “Rewind to here” works at once in a chat that was just resumed; a fork from a message no longer shows what came after it.
- In “For you”, a question that ends while you are writing your answer no longer takes the box and your half-written words away.

## 2.369.469 — 2027-01-01

### Added
- You talk with a team's lead and its members in their own chats, inside the team's window, with pictures and files; “@” writes to one of them or to all.
- A team's lead can read what room its accounts have left and what the team spent, and is told as one runs low; that may begin a turn, at most one in six hours.
- A team's lead can put a member on hold: nothing starts there by itself until the hold ends. For you shows who is on hold; one press lets it go on.

### Changed
- A team's talk shows what was said: your words, the answer to them, questions and results. How it was done is one press away.

### Fixed
- In a team's talk, a lead's answer stands under your question also when a member's message or a picture came in between; before, it could be missing.
- Long Claude conversations open from their newest messages first, in View History too; the older ones follow as you scroll up.
- What Antigravity, OpenCode or another ACP agent says while VibeSpace is not running is kept; where lines are lost all the same, the chat says how many.
- With many windows open, dragging a window, moving the sidebar's edge, scrolling a chat and coming back to a desktop are lighter on the page.
- A window snapped on a busy page stands where you put it after a reload.
- Words sent from a page that still shows a chat cleared elsewhere come back into the box; before, they went into the new conversation.
- An answer to an agent's question that does not fit stays in the card with what would fit, and a choice you may leave open can be taken back.
- A step you refused says “Denied” in an old conversation too; before, it read as an error.
- Where Codex refuses a goal, the chat says why and keeps the goal that stood; before, it showed one that nobody followed.
- An agent's queue-jumping message stops a Codex chat again that was already running as VibeSpace restarted; before, that turn went on.
- OpenCode is started far less often for a page left open, and an old OpenCode window that stays empty says why.
- In the bar of a desktop app window, the menu and Paste keep their places when Reconnect appears.
- Where one email has an account in two organizations, adding the second no longer replaces the first; both stay.

## 2.369.468 — 2026-12-31

### Added
- An agent on VibeSpace's own machine can follow a desktop app you shared with it live; the window says so, and taking over or ending the share stops it at once.

### Changed
- After you sign in to an account again, its row asks “Same account?” only when VibeSpace cannot tell, says why, and your answer can be undone for a day.

### Fixed
- A team's lead can open members on your Claude and Codex subscriptions again; an account billed by use is refused unless you allow it, and the page says why.
- Right after a switch of desktops you can go on to another one at once; before, that press waited up to a second. Switching is also lighter on the page.
- The question whether a new sign-in is the same account shows its Yes and No whole at every width and in For you; before, the side panel cut them off.
- An agent can now see and use a desktop app you shared with it even before you have opened its window; each picture it takes comes in a third of the time.
- A desktop app window with a fixed picture size now shows its whole picture each time you open it; before, it could sit far off to the right and down.
- Agents can message a conversation again that you archived and then resumed; before, every message to it was refused because it had “ended”.

### Security
- A desktop app's picture is off the network port where a web page open on that computer could reach it (open apps: once reopened; paired machines: once updated).

## 2.369.467 — 2026-12-30

### Added
- OpenCode 2: stopped conversations on VibeSpace's own machine can be listed, opened and forked, once “OpenCode background service” is on in Plugins.
- A question from OpenCode 2 now shows as a question card, in chats started or resumed after this update; before, the agent never got an answer and went on.
- Mute a desktop, a conversation or a Task Group from its menu: nothing there blinks or pops up any more, and what needs your answer shows a still yellow mark.
- Agents, jobs and schedules can mark a notice urgent: it starts a turn at once, past the limits on turns nobody typed; Settings › Spending can turn that off.
- If an urgent notice still cannot be heard, every open page and For you say so within a minute, muted or not, with the reason and a button to its chat.
- OpenCode has its own row in Manage Agents, for VibeSpace's own machine: install it, sign in and see its version; an npm copy of OpenCode 2 can be updated there.

### Changed
- Buttons, rows, tabs and menus light up at once under the pointer, and fade when it leaves.
- Notices held back by a full limit on turns nobody typed now reach a conversation by themselves, in one turn; before, they waited for its next turn.
- A full limit on turns nobody typed now borrows from the hours ahead for notices that wait: 24 hours can once hold up to twice the number you set.
- Teams: the chat that leads is now told how to lead well: when to open a member, what a first task must say and what to report to you.
- Manage Agents: “Refresh all” is now “Refresh Claude usage”, for the open tab's accounts only; removing the integration from VibeSpace's own machine asks first.
- Manage Agents: another machine's card no longer has buttons that in fact add an account to VibeSpace's own machine; they are on the “Accounts” tab.

### Fixed
- A stopped OpenCode conversation on another machine can now be read; one that cannot be read says why, instead of saying that it has no messages yet.
- OpenCode 2 terminals opened from now on no longer share one server: each acts for its own conversation, and a picked model no longer ends them at once.
- After a restart of VibeSpace, a long Claude chat on its own machine opens without waiting for the files its subagents wrote; their cards follow in their places.
- If the drive with VibeSpace's data does not answer, a change now says in seconds if it is kept and saved later, or not saved; before, it hung or seemed to fail.
- OpenCode conversations: Session Properties no longer says that a Pro/Max subscription pays for them, but that who pays cannot be seen here.
- VibeSpace folders mounted on another machine: when the storage behind one does not answer, its files no longer look deleted there; you get an error instead.
- A page just loaded no longer goes back to an old list of desktops after a change made on another screen meanwhile, such as a new name.
- A Codex signed in on another machine now has its own usage figures, on that machine's row in Manage Agents, not mixed with VibeSpace's own machine's.
- The first visit to a desktop, or a reload, now shows every window in its place and under its own name at once; before, they jumped about for some seconds.
- A window whose content cannot be opened after a reload now stays in its place, says why and offers to try again; before, it vanished without a word.
- A very long chat no longer slows typing and mouse moves in every open window, and on a chat's minimap your own messages now stand out from the rest.
- With many windows, many sessions or long chats open, the page responds faster when you click another window, an agent reports its status or a notice pops up.
- The channel names in an agent's chat no longer slow the page at every message, even from another desktop; “+N more” stays whole when a window gets narrower.
- Long Claude chats on VibeSpace's own machine open sooner the first time after VibeSpace starts; the agent's steps above the chat box follow a moment later.
- Antigravity chats on VibeSpace's own machine: opening one no longer waits for its subagents' cards; they fill in a moment later, each in its own place.
- Codex chats: a message you send while the agent is writing no longer splits its reply, its beginning left above and the whole text again below.
- Restart and Resume now use the account and effort you picked last for a conversation, even if you picked them on another device.
- With Auto-continue on, a chat stopped by a usage limit goes on at once when its account pool moves it to another account; before, it could wait until the reset.
- A Claude chat restarted or moved to another account before anything was said in it is no longer lost; it keeps its model (paired machines: once updated).
- Messages from other agents, job results and wake-ups now reach a Codex chat that runs on a machine over SSH; one started before the update needs a Restart.
- “Go to window” for a conversation on another desktop now also puts the keyboard there, so you can type at once.
- A terminal window opened while its program is still writing now shows the lines in their right order.
- Manage Agents: a ChatGPT account added from now on whose sign-in was left unfinished can be finished from its “…” menu, instead of being added again.
- Allowing a conversation a browser profile no longer reports success when its Task Group is under “Except”: you see which group it is and where to change that.
- A Claude chat started with “Run in a git worktree” can now save browser downloads, screenshots and files from other machines in its worktree.
- Usage: even if a paired or SSH machine's clock is wrong, what it spends now counts for the account that paid (once VibeSpace's agent there is updated).
- Plugins: if the newest version cannot be used here, you are now offered the newest one that can, and the plugin's row says why not the higher one.
- Search everything no longer finds what Claude Code itself removed from a chat that ends after this update, such as a reply that broke off and was redone.
- Team talk: if a Claude member read a PDF while it answered you, words from before the PDF could stand as its answer; now its last words are shown.
- When VibeSpace or an SSH machine runs in certain containers, a chat whose program has ended no longer stays shown as running.
- Automation keys: a Claude chat opened without what its folder brings is no longer refused over that folder's permission mode, nor takes it, unless stricter.

### Security
- Without a password, your own domain name opens VibeSpace only over https or once set as its public address in Settings; IP addresses and localhost still work.
- OpenCode 1: the background service that reads its stopped conversations now asks for a password, which VibeSpace makes anew each time the service starts.

## 2.369.466 — 2026-12-29

### Added
- Teams, on VibeSpace's own machine: pick “A team” in New Session and one chat leads; it opens other agents, gives them work and ends them within limits you set.
- Talk with a whole team, one member or a few in one window; the team's “Chart” shows who writes to whom, how much, and who may manage whom.
- “What it may use” on a team's page lists each member's browsers, logins, channels, vault entries and more, and who gave them; you can take back what was given.
- A team opens agents on accounts billed by use only after you allow it, under the team's limits in New Session.
- Claude chats on VibeSpace's own machine now show a reply while it is being written, from a chat's next start; Settings › Chat has a switch to turn that off.
- If the drive with VibeSpace's data stops answering, every page says since when and that changes are saved once it is back; reloading the page still works.
- Manage Agents: a ChatGPT account can now be signed in again from its own row, without removing it; the row asks for it once a Codex chat fails to sign in.
- Browser profiles on VibeSpace's own machine can now go online through a paired computer (“Goes out by…”, its agent updated); agents need access to its network.
- Automation keys: if files let a Claude or Codex chat that a key opens act without asking you, that chat and the key in the Vault now say which files.
- Automation keys have a new tick: the Claude chats a key opens ask you even where a settings file already allows every command, or a whole tool.

### Changed
- A message sent while the agent is still starting now stays in the chat, dimmed; if it cannot go, it is marked “Not delivered” or returns to the input box.
- OneDrive (from the next connect): folder lists are kept a day, not an hour, so big scans hit its limit less; your own files still update in about a minute.
- New automation keys open Claude and Codex chats in a folder new to VibeSpace without the hooks and servers it brings; the key's limits can allow them.

### Fixed
- Claude chats opened or resumed after this update: if you press Stop, or Claude quits, before it has read your message, the message returns to the input box.
- Chats opened or resumed after this update: a long message put back into the input box, by Stop for instance, is now whole, no longer cut at 20,000 characters.
- Codex, OpenCode and Antigravity chats: a reply still being written while VibeSpace restarts no longer appears twice or split in two.
- Codex chats, and Claude chats that show a reply as it is written: the line above the chat box now says “responding” meanwhile, no longer “thinking…”.
- Claude chats: the model button now writes a new model's name with its point, “Opus 5.6”, no longer “Opus 5 6”.
- In a repository's subfolder, Claude with your own settings file now bills the subscription you picked, not an apiKeyHelper (paired machines: once updated).
- Codex chats in an account pool on VibeSpace's own machine now move to another account when theirs can no longer sign in; send the failed message again.
- Codex: VibeSpace no longer opens a conversation a second time while another window still has it open, which could mix them up; it names that window instead.
- Codex terminals on VibeSpace's own Linux machine (recent Codex) now follow /new, /clear and /fork: Task Groups, tools and Restart go to the new conversation.
- Claude sign-in card: a pasted code no longer vanishes when the page reconnects, as on a phone; a sign-in cut off by a restart now offers “Try again”.
- “Pick a folder…” beside a path no longer freezes the page for a folder outside your home folder, and picking the folder already in the box works at once.
- On another machine, typing / in a folder field or in Files now opens that machine's root folder instead of its home folder.
- A window you open or bring to the front on another device no longer covers the window you are typing in; it now stays right behind it.
- With VibeSpace opened at a plain http address on your network, the Vault, “What it may use” and two-step codes now load; before, they stayed empty or failed.
- Plugins: the list no longer shifts while you move the mouse to a switch, so your click lands on the switch you aimed at.
- On a computer, a pop-up notice no longer covers the bottom buttons of an open dialog, such as Create, Save or Cancel.
- Task Groups: a note, a Backlog item or instructions that are too long are no longer cut silently; you see by how much, and your text stays in its box.
- Task Groups: quick changes in the Context table no longer undo each other or drop a row an agent just added; an open Backlog edit stays when you switch tabs.
- A full disk on a paired machine (its agent updated) no longer cuts off all chats and terminals there when one chat ends; new chats say so and wait for room.
- If the drive with VibeSpace's data stops answering, windows no longer freeze when an account pool's chat answers, accounts are listed or channels are checked.
- Task Groups: the folder shared with other machines no longer has a newer file replaced by an older copy; if two machines change one at once, both versions stay.
- Vault without a second password: a slow drive with VibeSpace's data no longer freezes every page each time an account's or channel's stored sign-in is used.
- Folders mounted onto a Linux or Mac machine from now on: files still waiting there to upload survive a re-mount; your change to the same file here is kept too.
- On a Linux or Mac machine, mounting a folder where something is already mounted is now refused with the reason; before, it could wrongly show as mounted.

### Security
- The first Claude or Codex chat in a folder that brings its own programs or settings now asks whether to use them, and your answer is kept for that folder.
- Opening a Codex chat no longer puts its folder on Codex's own list of trusted folders.
- Automation keys: a Claude chat opened without naming a permission mode now starts in “Never ask” or “Auto” only where Claude Code itself would choose it.
- On VibeSpace's own Linux machine, a Codex terminal (recent Codex) left out under “Except” stays out after a restart, and so does what you begin in it by /new.
- VibeSpace no longer gets a public address without a sign-in, also when you pair a machine through the relay; unmap the address before you remove the password.
- OpenCode chats: the server OpenCode opens for each chat now asks for a password made new at every start; versions before 1.14.34 say that they need an update.

## 2.369.465 — 2026-12-29

### Changed
- If an agent is slow to start, the chat now says that your message is waiting; one the agent never read is marked “Not delivered” or given back to you.

### Fixed
- A long first message in a new, resumed or forked chat no longer gets lost on its way to the agent, and a short one no longer shows twice.
- VibeSpace folders mounted on another machine: a save that fails there no longer deletes the file's earlier version, or a whole folder of the same name.
- With VibeSpace open on two devices, a window you just opened no longer disappears because something changed on the other one at the same moment.
- On a phone, a window opened on another device no longer takes over the screen when it loads slowly, nor pulls you back from a window you just went to.
- In more dialogs, text you type no longer vanishes as the page updates: a port to forward, a webhook caller's “Delivery…”, a plugin's token in Settings.
- Task Groups: “Export” no longer swaps the path you typed for the suggested one, and a note re-sent unchanged after a lost connection is not listed twice.
- The agent's current step above the chat box and the line on notices for the chat before /clear can now be closed, on all devices; an old step goes by itself.
- Turning the wheel on through older messages no longer makes the text jump a little further than you scrolled when the next page of them comes in.
- The sign-in card that typing /login opens in a Claude chat on VibeSpace's own machine can now be closed.
- Claude chats: group messages you hand to a running turn still show as the group's after VibeSpace restarts and in View History, no longer as your own.
- On VibeSpace's own machine, an older agent browser no longer starts on a profile a newer one used last, which could damage sign-ins; its row says what to do.
- A conversation's browser that comes back on Chrome, or that you move there, now shows the language of the country its traffic goes out in, not only its time.
- A conversation's browser you keep as a profile stays on its engine instead of moving to Chrome, and an engine being updated is no longer reported as missing.
- If the drive with VibeSpace's data is away, regular storage checks no longer freeze every page; a storage due to start says so and starts once it is back.
- Forgetting a browser profile no longer freezes VibeSpace while the drive with its data does not answer: it shows as being removed and finishes by itself.
- If VibeSpace's data lies on a network drive that stops answering, connected storages keep working: their logs now go to this machine's own disk.
- Storage: an edit or removal while it is still connecting now takes effect; before, the storage could still come up with its old settings.
- If you stop or restart VibeSpace while the drive with its data hangs on one file, changes in its other files are now saved first; before, they could be lost.

## 2.369.464 — 2026-12-28

### Added
- Plugins now tell you when a new version is out (one look a day, can be turned off) and show what changed, new rights and the download size before you update.
- Codex terminals (recent Codex) now say “working”, “waits for you” or “idle”; a minute's wait reminds you in For you (other machines: new or resumed ones).
- Within a Task Group, an agent's queue-jumping message can now also stop a Claude chat's turn on a paired machine (chats opened or resumed after this update).
- Settings › Agent browser: after the first browser without a proxy, VibeSpace asks a public service (GeoJS) where it goes online; turn it off or type the place.

### Changed
- Agent browsers on VibeSpace's own machine without a proxy now show sites the time zone and language of where it goes online; old profiles only on “Automatic”.
- Temporary agent browsers now show their engine and version; after you change the default engine, one press in the Agent browser panel moves older ones along.
- After VibeSpace ends unexpectedly, turns nobody typed go one at a time on an account until it is clear whether paid overage is in use; yours go at once.

### Fixed
- The line “Resumed … to deliver …” above the chat box can now be closed and goes by itself once you write there; press it to see why, and every name.
- If the network drive with VibeSpace's data stops answering, the regular clean-up of files attached to channel messages no longer freezes every page.
- While the drive with VibeSpace's data does not answer, idle conversations no longer stop files on your other, healthy disks from opening and saving.
- Once the network drive with VibeSpace's data is back, what changed meanwhile is saved within about a minute; before, it could take as long as it was away.
- Usage readings the disk could not save are now shown as “not saved yet”, still count, and are written as soon as the disk allows.
- On a slow disk, windows no longer freeze while an account pool changes accounts, a conversation starts or a browser profile is saved.
- Text you type no longer vanishes when new data comes in: a background job's answer or memory bound, agent instructions, a Windows sign-in, an app you add.
- A half-typed note in a Task Group's Activity tab is no longer sent by itself, and a note that could not be sent comes back into its box.
- New browser profile: the profile you copy logins from now stays picked, so they are really copied; if it is gone, you are told before anything is created.
- Claude chats: after a compaction, “Rewind to here” no longer shows on messages the agent no longer has, where it always failed; the compaction's card says so.
- Chats: after “Rewind to here” (Claude, Codex) or a compaction (OpenCode 2), the agent now gets its Task Groups again with the next message.
- Codex and Antigravity chats: /clear alone no longer goes out as a message that uses a turn; you are offered a new session with the same folder and Task Groups.
- Claude chats: a message still waiting as /clear takes effect now keeps its card after VibeSpace restarts, and Stop puts it back with its pictures.
- On VibeSpace's own machine, a temporary agent browser closed and reopened at once no longer stays empty; one that did not start says so, with Restart.
- Claude terminals: Cards now say so if the newest part of a long conversation on another machine comes later, or a terminal could not be read after a restart.
- A message you send while a chat of an account pool waits to restart on another account is no longer cut off; the chat restarts after the answer.
- Codex terminals: a message or a job's result that arrives while a helper is at work now reaches your conversation, no longer only the helper.
- Claude chats on other machines (from their next start): /clear no longer takes a “Not confirmed” message along once a later message had its turn.
- The menus no longer say that Plan mode changes nothing (Claude, OpenCode, Antigravity): it proposes before it edits, but a command can still change files.
- A plugin no longer stays stopped when its update fails, and plugins installed from a GitHub release can now be updated.

### Security
- New browser profile: “Who can use it” stays as you narrowed it if Create has to show the form again; a pick that is gone is named before anything is created.

## 2.369.463 — 2026-12-27

### Added
- Claude terminals on Linux (paired machines: once the agent is updated) now say "working", "waits for you" or "idle"; all others, SSH ones too, say "running".
- A Claude terminal that shows "waits for you" for a minute, over a permission or a question, now reminds you once in For you; press it to open the terminal.
- Manage Agents: when an account's newest sign-in can't be used, its own row now says why, and one click signs in again.
- Claude terminals: press “Cards” in the title bar to read the conversation as chat cards while it runs; “Terminal” takes you back to where you type.

### Changed
- Claude chats: after /clear, the window and its Restart go on with the new conversation; the one before stays in the list, and a line in the chat opens it.
- Claude chats (and terminals on VibeSpace's own Linux machine): after /clear, the open agent browser and its tabs go along; the old conversation gets a new one.
- Results of work you started before /clear stay with the old conversation and start no turn; a line in the window says how many wait there and opens it.

### Fixed
- Chats: pictures stay with a message Stop puts back (Claude, Codex, OpenCode) and, in Claude chats opened or resumed after this update, with “Send again”.
- Chats: sending while a picture you just added is still being read no longer leaves it out; the message stays in the input box and you are told to wait.
- After VibeSpace restarts, a conversation that still runs is no longer shown as ended: its window says it is being read and goes on by itself.
- Claude chats opened on a paired machine with an updated agent: a message sent as the link drops is no longer lost, nor returned by Stop once known to be there.
- SSH machines without VibeSpace's agent: a chat opened or resumed after this update no longer shows as running once its program ended amid a large message.
- Codex: after a conversation is compacted, its agent now gets your agent instructions and its Task Groups again, in chats and in terminals.
- Task Groups: an agent now gets the rest of its group even if one folder stays slow, and is told when VibeSpace may not read a folder, not that it is empty.
- Task Groups: while a storage is disconnected, the shared notes and TASK.md now wait for their own folder instead of going to another one of the same name.
- Claude: messages taken back by a rewind in Claude Code's own terminal are now struck through in the history; on paired machines once their agent is updated.
- The first time you open a long chat after VibeSpace restarts, other windows wait less for it; search then takes only the messages it does not have yet.
- Channel settings: if something is not saved, going on to “Notify…” or “Grant access…” now asks first instead of dropping it.
- On a slow disk, VibeSpace no longer freezes while it saves an account's sign-in or key, a setting, or whether agents may use a vault entry.
- Claude terminals: right after a move to another account, /clear no longer books the old account's five-hour usage under the new one.
- Claude accounts: Re-check no longer shows an old usage figure as just read; if there is no newer one, it says so and tells when the figure was read.
- On a slow disk, a browser profile you picked at a start is no longer lost if the conversation ends before its agent first uses the browser.
- After a lost connection, a page now shows a setting that was reset to its default meanwhile, and a change you make while it catches up is no longer undone.
- Channels: in Notify…, a listed agent that left its Task Group or is not running no longer blocks Save for all the others; it stays in the list.
- After you resume a chat, “Send again” and “Dismiss” on a message that was not delivered appear by themselves, without reloading the page.
- Claude chats on other machines (from their next start): a message sent as the connection dropped says “Not confirmed” if nobody can tell whether it arrived.
- Paired machines: a very long Claude conversation no longer stops updating here as “replaced or rewritten” after Claude itself cut its last lines from the file.
- Usage: if a paired machine's clock runs fast, its row now shows when each figure was really read, and newer readings are no longer dropped.
- Publishing a design again: the Public box can be changed only once the check for an earlier page has ended, so that check no longer undoes your choice.
- Paired machines: while an agent uses a machine's network, a request that arrives in pieces no longer stops VibeSpace's program on that machine.

### Security
- Storage: after you lower an agent's API access, a command of that agent that is still waiting to start no longer runs on the old access.
- Channels, "Reach & policy": Grant now gives the level you picked, such as "may request", even if the dialog was redrawn meanwhile.

## 2.369.462 — 2026-12-27

### Changed
- Paired Linux machines, once their agent is updated: Claude terminals follow /clear to the new conversation; an older one resumed inside has no VibeSpace tools.
- Claude chats: a tool call that was skipped or stopped is no longer a red error: its card says how it ended, such as "Not run", and error counts leave it out.
- The setting "Draw older messages as the whole conversation does" is gone: long Claude chats on VibeSpace's own machine now always work that way.
- Turns nobody typed, such as agent messages, job results or watched channels, now start one at a time per account; one that waits says so and goes by itself.

### Fixed
- Claude accounts: usage of 1% no longer reads as used up, and an idle terminal no longer brings back an older figure; both could mislead an account pool.
- Claude: after a conversation is compacted, its agent gets your agent instructions again, and its Task Groups even if a folder of theirs was slow to read.
- Claude and Codex: another agent's message, an automation or a restart after a crash no longer ends a conversation you run outside VibeSpace; the message waits.
- Chats: Stop now works at once even if a message you sent is still held until a mode you picked has gone through; that message returns to the input box.
- Chats: the line above the input box that says what the agent is doing, and "Interrupted" after a Stop, are now in your language.
- After VibeSpace restarts, opening very long chats no longer makes every page pause again and again while search reads them.
- Paired Linux machines, once their agent is updated: a new Claude terminal shows its conversation, gets your New Session ticks and can message other agents.
- Claude chats: a helper that ended while VibeSpace restarted no longer shows as running, nor a paused workflow or a still-running command as completed.
- Claude Code 2.1.354 to 2.1.358: an idle chat that never ran background tasks no longer counts as busy; agents may end it and cluster updates won't wait for it.
- Sidebar: a list that updates no longer undoes your scrolling; in Channels, “Accounts” no longer folds by itself, and further down the rows in view stay put.
- Channels: if you scroll back down while older messages load, you are no longer pulled back up when they arrive; the same in threads and agent groups.
- On a slow disk, preparing browsers for many conversations started or resumed at once no longer freezes VibeSpace; one not ready in time is set up at first use.
- On a slow disk, VibeSpace no longer freezes while it looks for new usage to count, or when it notes that a vault entry was used.
- For you: when you allow a vault or automation-key request, its card now stays open until the permission is saved; if it cannot be saved, you are told.
- Long Claude chats on VibeSpace's own machine: once the history is read, ended background subagents and workflows in older messages no longer show as running.
- Antigravity chats opened or resumed after this update: notes on a Stop and a skipped tool's card are in your language; the card says what each "Allow" does.
- Codex chats opened or resumed after this update: while your message waits, a goal paused in another app stays paused; one resumed there no longer blocks it.
- On a phone, a long line above the input box, such as while the context is being compacted, no longer pushes its Stop button off the screen.
- Slack: the hourly check now finds new replies in recent threads that nobody has open; a search result deep in a long thread says what is missing above it.
- Slack: in very large channels, an @name that fits two known people is refused instead of notifying one; a person not looked up is now marked so.
- Agent browser on VibeSpace's own machine: Stop no longer ends a browser that another VibeSpace there started; the row names its process and how to end it.
- Agent groups: two messages that name the same agent within a moment start one turn, not two; scrolling back in a long log now reaches its first message.
- Code editor: Format no longer freezes VibeSpace while it runs on Python, shell, Go or Rust files, and no longer cuts off a file larger than 1 MB.

### Security
- Channels' raw API: an "always allow" now stays with its conversation, also under a new ID; a fork gets neither it nor the files that conversation's calls kept.
- A fork no longer counts as the conversation it was copied from: what you allowed only that conversation stays closed to the fork.

## 2.369.461 — 2026-12-26

### Added
- A reminder that comes more than five minutes late, for example because VibeSpace was off, now says when it was due.

### Fixed
- Chats: while a reply is being written, even a small scroll up now keeps you where you are; scroll back down to the end to follow it again.
- Chats: in a window just shown again, a click on the scrollbar's track or Tab to a button out of view no longer jumps back to the end.
- Codex chats that are running: a search no longer lists the agent's messages twice, and the result you press is the one that opens.
- Codex chats opened or resumed after this update: /compact says "Context compacted" only once it is done, and a paused goal no longer shows as running.
- Antigravity chats opened or resumed after this update: the notice after you pick a model, effort or mode is in your language and says from when it holds.
- Chats: a window you show right after VibeSpace restarted no longer says for a moment that its history could not be read while it is still loading.
- After VibeSpace restarts, a chat that may still run on another machine no longer starts twice unasked: Resume elsewhere asks first or offers to open it there.
- If VibeSpace restarts a chat by itself or a resume gives it a new id, the account you picked last for it, "Default" included, is no longer lost.
- Claude chats set to "Plan only" after this update: if VibeSpace restarts meanwhile, approving the plan no longer replaces a mode you picked for the next start.
- Claude: a bare "--" in the extra arguments no longer switches off what VibeSpace adds to the start, such as the setting that bills the subscription you picked.
- New Session: a name you type beside a full-ID resume flag in Additional Arguments is again saved as that conversation's own name, if it had none.
- New Session and Session properties: a tick, or a press on "Give it", is no longer lost when the list is redrawn at that very moment.
- Who may use a browser profile or a channel: if a Save fails and the list cannot be read again, the window now stays open and keeps your picks.
- With very many background jobs, VibeSpace no longer stands still for a moment each time the page or an agent reads their list.
- On a slow disk, VibeSpace no longer freezes each time an agent uses an automation key, or while it saves an agent's attachments, schedules or job notices.
- On paired machines that keep chats on some kinds of network drive, a very long chat's history now loads here even while its agent is writing.
- Channels: "Never judge this account" now also keeps what you marked ✓ / ✗ there from going to a model as examples, and stops a judgment not yet sent.

### Security
- Deny, when an agent asks for an automation key, now also takes back your tick for that key in New Session, so it is not given later; the card says so.
- A conversation you leave out under "Except" is no longer let in without a word if it ends before you press Save, or if a Save is only half done.
- Vault: a command the policy judge approved now starts only if the judge is still on, its policy unchanged and the approval not revoked at that moment.

## 2.369.460 — 2026-12-26

### Fixed
- Codex chats: replies no longer appear twice after VibeSpace restarts or a chat is opened again.
- New Session: with many conversations and Task Groups, the page no longer stops for a moment at each letter you type, folder you pick or press of Create.
- Chats: most pictures now keep their space before they have loaded, so the text you are reading no longer moves down when they appear.
- OpenCode and Antigravity chats opened or resumed after this update: a waiting message runs as sent, never in a looser mode, and is kept if the chat ends first.
- Chat status bar: the model button can be read before the model is known, and pressing a button again closes its menu, also on its icon or its words.
- On a phone, new pop-up notices no longer cover an open "waiting for you" strip: those without room fold into one line and return when you fold the strip.
- New Session: what you tick is kept if the page closes early; in a Claude terminal on VibeSpace's own Linux machine, what you begin there later gets it too.
- New Session: a full-ID resume flag in Additional Arguments now counts as Resume: a conversation open on that machine gets its window, not a second program.
- Claude terminals on VibeSpace's own Linux machine: after /clear, settings you change on the old conversation stay there; a name you type stays on the new one.
- Other machines: a very long chat's history here keeps updating after its file there was restored, and a "Not looked at" window loads when you show it again.
- After a resume gave a chat a new id, your comments on its design now reach it, and so do your answers when it had proposed installing an app or ending chats.
- Claude chats on SSH machines: after a restart, VibeSpace by itself starts no second copy of one still running there; a resumed one can use its app window again.
- SSH machines whose login prints text with no line break at its end: Resume no longer overlooks a chat still running there and ends its program.
- On VibeSpace's own machine, a conversation moved from a third-party provider to an account without its model now starts on the default one; your pick is kept.
- Saving who may use something no longer freezes VibeSpace on a slow disk; if it cannot be written, the page says which part of the change holds for now.

### Security
- Automation keys, connections, website logins, a channel's raw API: saving a form no longer restores access you took away elsewhere; it shows what holds now.
- New Session: channel accounts and keys you tick no longer go to an older conversation brought back in that window; its Session properties offer them instead.
- The permission you give on a vault card, for a command or a secret you type, now goes only to the chat that asked, even if it got a new id before you answered.
- Claude terminals on VibeSpace's own Linux machine: what you begin by /clear or a branch from one under "Except" now stays out even if its origin is unclear.

## 2.369.459 — 2026-12-25

### Added
- An SSH machine's row now says what its Hub automation holds back, such as installing VibeSpace's agent; an older agent there has "Update it now" beside it.

### Changed
- Claude terminals on VibeSpace's own Linux machine go by the conversation they run now; resume an older one inside and a bar says why VibeSpace tools are off.
- Codex: a waiting message marked "runs as sent" runs in the mode its row names, even if you pick a stricter one meanwhile; remove it if you no longer want that.
- SSH machines: Hub automation now also covers VibeSpace's upkeep there, not shared folders or reading chats; on a cluster instance it waits until you allow it.

### Fixed
- Chats: when a window is drawn again without a page reload, as after a VibeSpace restart, you stay at the message you were reading, not at the newest.
- Long chats: after VibeSpace restarted with the page open, scrolling up no longer leaves out some of the older messages without a word.
- Claude chats (and terminals on VibeSpace's own Linux machine): after /clear, a later resume keeps the permission mode, model, effort and tools you picked.
- Claude chats: after /clear, the new conversation shows as running in the session list, and opening it goes to its window instead of starting it a second time.
- Claude on VibeSpace's own Linux machine: resuming a conversation that an open terminal is running now asks first, instead of ending that terminal's program.
- Account pools: after /clear in a Claude chat, a pool no longer restarts it and brings the cleared conversation back; the chat says how to move it yourself.
- Switch billing… for a program in a terminal outside VibeSpace, on VibeSpace's own machine, now says first that it ends there and the conversation goes on here.
- An account you pick in the Resume bar or with "Switch & restart" now stays with that conversation, even if the page loses its connection while it starts.
- Claude and Codex: if a conversation's last account was removed and none is picked, your default is used; on VibeSpace's machine the Resume bar asks first.
- Codex chats opened or resumed after this update: a message sent during a turn runs with the model and effort picked then, never in a looser permission mode.
- Codex: another agent's message or a job's notice still waiting when a chat ends or changes account now reaches it once, or is marked as a possible repeat.
- A chat resumed under a new id keeps its settings, name, star and groups, even if VibeSpace could not read its saved lists at that moment and restarted.
- A chat that a resume gave a new id is no longer started a second time under its old one by its account pool, or after it ended unexpectedly.
- Chats: long XML outside a code block, in an answer or another agent's message, no longer freezes the page.
- On a phone, an item opened in the "waiting for you" strip now shows its answers higher up, and the pop-up notices of what the strip holds go away.
- In the "waiting for you" strip, a vault command that does not fit now says that it is cut and that its card holds the whole.
- Chat status bar: when space is short, as on a phone, the model button now shortens the effort at its end instead of losing its first letters.
- Channels: an agent its Task Group no longer covers now shows as "gets nothing now" in the list, the window and the account's card too, not only in Notify….
- Channels: Lark and Slack messages that earlier versions missed while VibeSpace was off are now looked for and fetched slowly; the account's card says so.
- Channels: after a stop of over an hour, missed replies in Lark threads are now fetched too; a long thread being fetched no longer wakes an agent per batch.
- A program stuck on VibeSpace's own machine no longer freezes VibeSpace when a conversation ends, a vault command finishes, or VibeSpace starts.
- Shortly after a start, VibeSpace no longer stands still while it clears browser files that ended conversations left behind.
- Chats: a chat that stands at its end stays there when the message box grows as you type or VibeSpace adds a line; if you are reading above, nothing moves.
- Chats: as older messages load in while you scroll up with the wheel or trackpad, the page no longer jumps by up to one extra step; the same when scrolling down.

### Security
- Claude terminals on VibeSpace's own Linux machine: where "Except" leaves out a conversation, the one you begin after it by /clear is now left out too.
- A background job can use the browser profile of its ended conversation only if that one last ran on VibeSpace's own machine; otherwise it is refused at once.

## 2.369.458 — 2026-12-24

### Added
- A chat VibeSpace started on another machine that still runs there now has "Resume in Chat" on its card to go back into it, once that machine's agent is updated.
- The Fork dialog now names the account it will run on; if that one is signed out or cannot serve, you can sign in or pick another there, and your text stays.
- Where you pick a permission mode, VibeSpace now says if your extra arguments name another one; when you fork a terminal, a pop-up message says so too.
- For you now says when a Task Group's shared folder does not reach a machine because of its Hub automation, and where to change that.

### Changed
- With Hub automation on "Ask me each time" or "Never" for a machine, a window may say "Not looked at" after a page reload; a click in it looks at once.

### Fixed
- Claude chats opened or resumed after this update: a message sent while another machine reconnects, or waiting when Claude ends by itself, is no longer lost.
- Codex chats opened or resumed after this update: a message sent while another machine reconnects is no longer lost; it goes once, or Stop returns it to the box.
- Text you had typed but not sent when a chat ended is in the input box again when you resume it in chat, on every device.
- Chats: long source code or a log outside a code block, in an answer or another agent's message, no longer freezes the page; that part shows as plain text.
- Claude chats: older history, the minimap and search no longer show some messages twice; on other machines, with an updated agent, only in the newest part.
- View History of a Claude chat on VibeSpace's own machine no longer skips or repeats messages while that conversation goes on elsewhere.
- For you: an old item in a long Claude chat on VibeSpace's own machine now opens at its message, not at the end; if it has none to show, that is said.
- Paired machines: when a conversation's file is replaced there, a window already open on it is drawn again from the new file instead of mixing old and new.
- Resuming a Claude conversation that is already open and running on another machine now goes to its window instead of opening a second one.
- SSH machines: "Resume in Terminal" no longer runs a second program beside that conversation's chat still running there; you go back into it or end it first.
- Other machines, once their agent is updated: a program that is stuck and reads no input no longer holds up every other conversation on that machine.
- Your own click on another machine, such as opening a chat, mounting a folder or starting a browser, is no longer asked about or refused by its Hub automation.
- Messages and notices waiting for a chat go along when a resume gives it a new id: they show above its message box, and its next turn takes them.
- A chat resumed under a new id keeps the permission mode, model, effort, tools, name and star you gave it; a later resume no longer runs on the defaults.
- A chat resumed under a new id stays in its agent groups: it still gets their messages and can post; if its id changed before this update, invite it again.
- Outbox: when a resume gives a chat a new id, its agent still hears what you decide about its drafts and API calls, and its Outbox chip still counts them.
- What you pick for a new conversation, its account included, is no longer lost when VibeSpace restarts moments later and the agent has ended by then.
- A fork now runs on the account of the conversation it comes from, not your default; for one ended on another machine, only if an account was picked for it.
- Account pools: while it is unclear which account a conversation bills, VibeSpace starts no turn there by itself and For you says so; your messages still go.
- Account pools: the restart that moves a chat to another account no longer cuts off a turn that began while the restart was waiting.
- Account pools: when a move to another account was not made, the chat now says whether the pool will try again or you need to end and resume the conversation.
- Account pools: when a pool restarts a conversation by itself, it now goes to the account you pinned it to, if that one can serve; not on other machines.
- Account pools: an account taken out on one device no longer comes back when you save the pool on another; if your changes clash, the dialog shows both.
- Codex: an answer's details name the model it ran on, no longer another one you picked while it was still being written.
- Channels: from this version on, if too many Lark or Slack messages came while VibeSpace was off, the older ones follow in the background; a line marks the gap.
- Channels: after VibeSpace was off, agents reading Lark or Slack no longer get the oldest missed messages as the newest, and scrolling up no longer skips some.
- Channels: a long Slack thread now loads whole instead of stopping after its first replies, and new ones in it arrive; a line says while some are still coming.
- Channels: after you open a long Lark or Slack thread, its old replies no longer hide the conversation's own messages, whether newest or further up.
- Channels: in Lark and Slack, messages you have read no longer come back as unread after a restart because you had opened a long thread.
- Channels: replies to a Slack message itself sent while VibeSpace was off now reach the agents notified of that channel; waking one for them bills one turn.
- Channels: a conversation notified through a Task Group it has left is woken again if it or All agents has access, for waiting messages too; this bills turns.
- Channels: in Notify…, a conversation that its Task Group no longer covers is now marked as not woken, instead of being listed as if it were.
- Channels: removing a Slack account no longer passes as complete while some of its data is still on disk; VibeSpace now says so.
- Task Groups: while they cannot be read, an open group window now says when an edit was not saved; a tab you press opens once they are read again.
- Storage: an agent's command that waits for your approval now has its card in the chat too, where it was asked, not only in the Outbox and For you.
- Storage: a chat started with "Run in a git worktree" now has that worktree as its own folder, so Read access is enough to download into it.

### Security
- A stricter permission mode you pick for a chat from this version on holds at every start, even if your "Default extra args" set a looser one.
- Codex chats opened or resumed after this update: a stricter permission mode picked during a turn now holds for all later turns, queued messages and goals too.
- Codex chats: in a mode that writes only in its folder, a background job or a scheduled command now needs your OK before it is made.
- Storage: in modes that ask before changes outside the chat's folder, a command that changes files there now asks you or is refused (not in temp or Downloads).
- Approval cards for storage commands and for background jobs that use the vault now show the whole command, or say how much is cut and where to read it all.
- Approval cards for an agent's API call now say when the text it would send is longer than shown, and let you open all of it: in the chat, Outbox and For you.
- Where "Except" leaves out a Task Group, its stopped conversations that last ended on another machine are now left out at once, for automation keys and jobs.

## 2.369.457 — 2026-12-24

### Added
- Codex: "Rewind to here" now takes back one of your messages and all after it, leaving files as they are; resume a chat from before the update first.
- "Rewind to here": when you are not at the end of the conversation, the question also quotes the newest message that will be taken back.
- Starting or resuming on another machine where your default account is not used now says, before you press, which sign-in it will run on.
- New Session: when Codex's sandbox does not work on VibeSpace's own machine, a line says if a start will not run in the mode you picked.
- Account pools: with Auto-continue on, an Antigravity conversation moved to another account at a limit goes on there by itself, once.
- Gmail: older mails saved without their full text now get it slowly in the background; the account card shows how long is left or why it waits.
- An agent can take back a message to another agent or a group while it is still unread; nobody is woken, and the row says who took it back.
- Manage Agents: a row now says when your shell runs an older copy of an agent program than another on the machine, and where the newer one is.

### Changed
- New Session: the account row now starts on Default each time you open the form.
- Claude: the model menu now lists the models your installed Claude Code reports first, then VibeSpace's own list; not for paired machines.
- Resuming a conversation that still runs on another machine no longer ends it by itself: you choose to go back into it or to end it.
- In a mode that changes nothing (Plan, Read only), background jobs, storage writes and commands on other machines are now refused too.
- Memory: long Claude chats on screen take less, and so do agent browser connections left unread, which now end after ten minutes.
- Channels: a conversation's "read" tag now also names agents that got its messages through a search, a thread, an older page, a file or a watch.
- Paired machines: a folder that cannot be mounted says why; with an updated agent, one its account may not open fails instead of mounting empty.
- Storage on VibeSpace's own machine: rclone 1.76.1 is used from the next connection if it runs; S3 with temporary keys can then connect behind a rewriting proxy.
- Google Drive: a storage on rclone's shared built-in client now says that it will be heavily rate limited from 1 April 2027.
- Update VibeSpace, from the next update on: a server started by hand or by your own launcher is not stopped; the dialog says why the old version still runs.
- Manage Agents: in a container built from this version's image, Update puts agents installed by npm into your home folder, where a rebuild keeps them.

### Fixed
- Chats: a minimap click lands on the right message, a jump that cannot load stays put and says so, and scrolling is not cut short while messages load.
- Claude chats on VibeSpace's own machine: scrolling, jumps and search no longer miss answers or parts of them; resuming no longer shows some messages twice.
- Running Claude chats on VibeSpace's own machine: notices and other agents' messages no longer pile up on top, vanish with the one above or hide its pictures.
- Chats show HTML, slash commands and ! lines as you typed them, and pasting a long text full of symbols no longer freezes the page for seconds.
- "Fork from here" again starts from the message you picked, not from the end of the conversation.
- On VibeSpace's own machine: Allow, Deny, Stop or a mode or model picked while the agent reconnects is sent afterwards, or the chat says it was not.
- Chats opened from this version on resume with the model, effort, permission mode and name picked for them, not with the defaults.
- An account you pick in New Session stays with that conversation at every Resume; if it was removed, Resume says so and asks for another.
- The permission mode shown in a chat no longer jumps back to an older turn's, and it follows Claude after you approve a plan.
- Slow disk writes no longer freeze VibeSpace when a conversation starts, changes or ends; if it cannot be saved, it does not start and you are told why.
- Claude and Codex: slow storage no longer freezes VibeSpace while older messages or compressed Codex chats load, or as Claude sub-agents and workflows finish.
- Slow storage no longer freezes VibeSpace while it saves Channels messages or Agent browser steps, reads long channels or saved jobs, or deletes old files.
- Slow storage no longer freezes VibeSpace while it counts usage or checks account pools, and no longer makes a pool leave an account early.
- Usage: one unreadable file no longer holds back the rest (paired machines: once their agent is updated); the window says so if figures are missing.
- Running conversations no longer leave the list when the disk fails for a moment, nor stopped ones when VibeSpace starts before the home folder is there.
- For you: a helper's permission request is listed even if the chat has no card for it, shows the request itself, and is no longer cut off without a sign.
- For you: you can reply to an idle conversation minutes after its machine is back; if a paired machine refuses an end you approved, its card says so.
- New Session: Create waits until the account and its models are ready and keeps what you typed; a missing default model is no longer swapped silently.
- A message a Claude agent cannot take, or one sent with a resume that starts nothing, goes back into the input box or is shown to you.
- Claude chats: a Stop that does not reach the agent no longer ends its whole program.
- After a jump back in a long chat, tool cards there update; in Claude chats on VibeSpace's own machine, one waiting for your answer shows its buttons.
- Chats started after this update no longer miss what comes just as VibeSpace restarts, such as an OpenCode permission request.
- A Claude conversation just started in a terminal no longer appears under an ended one's name, nor one that ended on an ssh machine as still running.
- After a long Claude conversation is compacted, a goal already met no longer ends the goal that is running or comes back in its place.
- Claude: a conversation on a third-party provider no longer adds its model name to your own sign-in's model menu; names already there stay.
- Codex: a chat rewound in Codex's own terminal keeps up with it and no longer looks stopped; on a paired machine, once its agent is updated.
- Codex: what Codex itself adds to a conversation, such as its environment or an AGENTS.md, is now one grey line, not a message that looks like yours.
- Antigravity: long conversations keep skipped-tool, notice and sub-agent cards; a very long one may begin later but has no gap in the middle.
- Limits on turns nobody typed now hold through a crash or a full disk; while the count cannot be saved, only a few more start and For you says so.
- Reset credits: a second press is now refused while the first is being sent, and a Codex request that got no answer says the credit may have been spent.
- Paired machines with dtach: a terminal opened after this update survives a dropped connection or a VibeSpace restart; a terminal that is over says why.
- Other machines: a resume no longer ends a fork at work there or re-enters a program that is stopping; going back into a running one shows its account.
- Paired machines: when a conversation's file is replaced there, the copy here no longer mixes old and new, and it stays readable.
- Paired machines, once their agent is updated: a mounted folder reached through a link opens, and an empty file no longer stops the agent.
- Large replies through a paired machine's port forward or mounted folder no longer silently lose their end; live streams under /svc/ arrive as they are sent.
- Web view: a large or oddly built page no longer freezes VibeSpace; one from a paired machine's forwarded port drops its live connections when closed.
- Terminate on a conversation started outside VibeSpace, and Kill on an orphaned process in Ports, now end only the process shown.
- Importing a configuration from another computer now brings its SSH machines' keys; an import cut short no longer leaves a machine you cannot sign in to.
- Agent browser: the live view no longer gets stuck on a closed tab, and Take over drives the page the agent asked you about or the tab you picked.
- Agent browser: a start that timed out or a Stop that did not go through now says so, and a browser that came up late no longer blocks the next start.
- Agent browser (not on paired machines): a start that finds another program's browser on the profile is refused with advice; Stop ends only its own.
- Paired machines, once their agent is updated: a browser another VibeSpace uses says so; "Use it here" closes it there and takes it over.
- Desktop apps: Chinese, accents and curly quotes typed by an agent or from the vault are no longer lost or swapped when the window is a moment late.
- A waiting message or job notice on its way to an agent is no longer sent again as an extra billed turn; a resend after no answer says it may be a repeat.
- Messages waiting for an agent go out even if a disk write takes up to 3 seconds, and queueing one no longer stalls VibeSpace for up to 30 seconds.
- A conversation resumed under a new id keeps its background jobs and their vault approvals; a waiting message no longer starts the old one beside it.
- Vault: a conversation resumed as a copy after this update can still use what it stored there, instead of being refused and asking you.
- Background Work: a stop signal that could not be sent is tried again and the row says why; a forced stop names any job process it could not check.
- Background Work: a job stopped just before a restart is shown as stopped, and a job's notice stays until you close it, even if the agent removed the job.
- Automation keys: OpenCode models can be set as a limit or named when opening; a key no longer archives a conversation with a card only you can answer.
- A conversation an automation opened without naming a permission mode now resumes in the mode your settings say.
- Channels: saved messages that cannot be read for a moment can be retried, not called missing; the list stays at the newest when one above is recalled.
- Channels: a message sent again after a failed save is no longer dropped, and messages saved before a fetch broke off wake the agents watching.
- Task Groups: Codex and OpenCode forks made in a group, and chats restarted right after opening there, stay in it; add older forks yourself.
- Task Groups: an older conversation brought back in a group's window is offered with a button, not added; one picked later, or of unknown age, still joins.
- Search now finds a notice or a message from another agent once, and opens the right card, also after VibeSpace restarts.
- "Clear content…" now also covers a hand-over prepared earlier, a cleared job's waiting notice and the saved copy of a message an agent has just taken.
- Storage: files saved just before a disconnect upload at the next connect, or the row counts them; Remove… says how many it would delete, if known.
- Storage: a cloud storage that cannot connect now says if its sign-in ended (Re-authorize) or if Google refuses its OAuth client (what to change in Edit).
- Storage: connecting Google Drive, OneDrive or Dropbox no longer fails with "address already in use" because of VibeSpace's own connections.
- Tailscale: Stop, turning it off and MagicDNS changes now take effect, or Stop says what to run; an unusable networking setting no longer ends it silently.
- Update VibeSpace: in the plain Docker image it now says that it cannot update there and what to do, instead of just failing.

### Security
- A conversation VibeSpace restarts by itself keeps its account and gets no looser permission mode; one ended before the update may ask before edits.
- A fork no longer starts with more permission than the conversation it came from; the Fork dialog says the mode.
- Claude chats: once you leave bypass mode, VibeSpace stops allowing requests by itself at once, even before the program has taken the change.
- Codex: a sandbox check that only timed out no longer leaves terminals unsandboxed; paired machines keep their sandbox when the one on VibeSpace's machine fails.
- Remote hosts: a Claude or Codex start that finds someone else's sign-in saved there for the account is refused, says whose it is and offers to sign in again.
- Deleting a Task Group now takes back everything it was allowed to use, and the confirmation lists it; a new group can no longer get those rights.
- A Task Group left out by an "Except" list stays out after you archive it; for automation keys and jobs, so do its stopped conversations found by folder.
- Task Groups: "Remove from group" now also works for conversations started in the group or found by folder; they lose its context and grants.
- Automation keys no longer open or resume a conversation in a mode they do not allow; if Codex's sandbox fails, terminals count as yolo, read-only as default.
- Automation keys: a key still reaches a conversation whose id changed on resume, but no longer others a person starts later in the same terminal.
- System panel: only your own press on the page can end or pause a process, and only the one its row shows; paired machines need their agent updated first.
- Paired machines, once their agent is updated: other accounts and web pages there can no longer read a mounted folder; until then, its row says that they can.
- Storage: more rclone options that would print a saved sign-in, hand it to a program or send it to another address are refused in an agent's command.
- Storage: an agent with Read access can download only into its conversation's folder, the temp folder or Downloads; any other place counts as a write.
- Plugins: a Tailscale or Public URLs relay client download that is not the file its maker published is refused; those already installed are not re-checked.
- Server log lines copied into a problem report or a deployment's shared log now mask email addresses and user@host logins.

## 2.369.456 — 2026-12-23

### Fixed
- A download with a file name beyond Latin letters, such as Chinese, could stop VibeSpace when an agent's browser went out through a proxy.
- After such a stop VibeSpace restarted with the vault locked; this can no longer happen.
- Services mounted under /svc/: such file names now arrive as sent, and a JSON upload to a mounted service is no longer empty.

### Security
- A site or a mounted service can no longer stop VibeSpace with a malformed reply.
- A page can no longer slip a second request past a browser profile's list of allowed sites.
- A mounted service can no longer set a cookie for VibeSpace's own address through a download's file name.

## 2.369.455 — 2026-12-23

### Fixed
- Lark and Slack: showing their conversations no longer unseals the account's sign-in for every message; that froze every page and paired machine for seconds.
- This fix works once the vault is unlocked after a start; until you unlock it, showing Lark or Slack conversations may still freeze VibeSpace.

## 2.369.454 — 2026-12-22

### Added
- When the system ends programs to free memory, For you says at least how many and which large ones are gone; the item stays until you mark it done.
- An agent whose large program is gone after the system freed memory is told so with its next message.
- Paired machines: the For you item about an agent that could not update now gives the cause, the next try and a "Try once more" button.
- Codex: Settings has "Context window size (Codex)": 500k, 872k or your own number, used from the next start or resume; off unless you set it.
- Claude and Codex chats: the context panel now shows the context size setting, and a click opens it in Settings.
- Manage Agents: a Codex copy that rebuilding the container would reset now says so, and "Install persistent copy" puts one in your home folder.

### Changed
- Agent browser: a profile nobody used for 24 hours (a setting) closes its browser; the next command reopens it, signed in but without the old tabs.
- Agent browser: a Claude sub-agent's browser is let go when the sub-agent finishes and closes once idle, unless a person is watching or driving it.
- Agent browser: a downloaded kernel that waits now says which browsers still run on the current one; new browsers use the current one until none does.
- Claude: "Auto-compact window size" now offers 400k and 1M, and its description says in plain words what a size does.
- Antigravity: when you have not picked a permission mode, the chat shows the mode the program started in instead of "default".
- Memory: the loaded history of an OpenCode chat that no window shows can now be let go too, and is read again when you open it.
- Paired machines: an ordinary agent update no longer puts a notice in For you; the machine's activity list keeps it.

### Fixed
- Paired machines: starting or updating VibeSpace no longer closes a browser open on a paired machine, losing its tabs and typed text.
- Paired machines: an agent update over a slow connection is no longer cut off after 30 seconds, and one that breaks off is tried again for a day.
- Web view: a page that opens a live connection, or a site that breaks off its answer, no longer stops VibeSpace.
- Web view: public sites no longer fail when they first use local storage or cookies; what they store lasts until the page is reloaded.
- Background Work: a VibeSpace restart can no longer wipe the saved jobs and their waiting notices when a notice is delivered in the first seconds.
- Background Work: VibeSpace no longer stalls while slow storage reads the job archive after a start.
- OpenCode: a long conversation that is still running keeps its oldest messages when VibeSpace restarts; they used to drop out of the chat.
- Codex: a command run in another folder no longer takes a conversation out of its Task Group or puts it into another one.
- Codex: a conversation moved by such a command starts in its own folder again when you resume it, if that folder still exists; not on paired machines.
- Codex: another agent's message queued behind a running turn is no longer sometimes shown as yours, or lost when you press Stop or remove it.
- Codex: a default effort level that a newer Codex added is now used for new and resumed conversations instead of being replaced by the default.
- Paired Linux machines, once their agent is updated: a Codex terminal's conversation is listed once in the sidebar and can message other agents.
- Automation keys: a key can open Codex conversations at the effort levels a newer Codex added, and its limits list the newer Codex models.
- Antigravity: a workflow's helper agents no longer appear in the session list as conversations of their own.
- Antigravity: resuming a conversation missing from the list now uses the account that holds it, or says why it cannot start.
- Agent browser: after you press Stop, the row says at once that the browser is stopped and still held by a conversation, not that it is in use.
- Agent browser: after a conversation is resumed, its agent can stop its own browser again; it used to be refused.
- Usage: five more GPT-6 models count at their own prices, and GPT-5.6 Sol at its full price again, so the costs shown may change.
- For you: a high-memory item left open from before a VibeSpace restart now closes by itself once memory has fallen.
- For you: raising a limit for a set time right after VibeSpace starts no longer erases earlier timed raises; it may ask you to press again.
- Agent feedback is kept and sent later when the address it is forwarded to answers with a sign-in page or another app; For you tells you if that goes on.
- S3 storage behind a proxy that rewrites requests is checked again after VibeSpace changes its rclone version, instead of staying marked as without access.
- S3 shares with temporary keys behind such a proxy: the error no longer suggests an older rclone and names the two ways that work.
- Plugin Git repository: host keys that include one of the new combined ML-DSA and Ed25519 type are now accepted; that line used to refuse them all.

## 2.369.453 — 2026-12-21

### Changed
- Memory: the loaded history of a Codex or Antigravity chat that no window shows can now be let go, as Claude's is, and is read again when you open it.
- A fork whose starting message is not in the part of the conversation that was read now says so, instead of showing the newest fifty messages as its past.
- On a paired machine, that fork notice appears once the machine's agent has updated to this version; an older agent still answers the old way.
- Codex: when an agent's queue-jumping message ends the Codex process, the chat now says whether it waits in the new process's queue or did not run.
- Codex: if a goal paused for a queue-jumping message is active again in the restarted process, the chat now says so.
- Webhook channels: when a token rotation, a revoke or a pairing cannot be saved, the page now says what already took effect here and what to do next.
- Files over ssh: a save whose path is too long to send, or holds a NUL character, is refused before anything is sent, and the notice says so.

### Fixed
- Account pools: the chat line saying a conversation moved to another account at its limit is no longer lost when VibeSpace restarts before its next start.
- Account pools: after you press Deny on the card asking to move a conversation at its limit, a restart or an update no longer brings that card back.
- Saving a file on a machine reached by ssh whose login shell is csh or tcsh now works; it used to fail there.
- Saving a file over ssh no longer says saved when the file on that machine refused to open.
- VibeSpace no longer stalls while slow storage reads a Background Work job's exit or stop record, or saves a webhook channel's callers and pairing codes.
- Codex: a queue-jumping message that the restarted process lost now reaches the conversation on its next turn; it used to vanish with nothing said.
- Codex: a message held while a queue-jumping message restarts the process is now delivered after that message, not before it.
- Task Group context sync over ssh: a home folder path with a space on that machine now syncs or is refused by name, instead of splitting into wrong paths.

### Security
- Channels: a new account that gets the id of a removed one no longer sees the people the removed mailbox knew; the new account's agents could read them.
- Lark: signing an account in again as another person now drops the people remembered for the earlier person.
- Task Group context sync over ssh: a folder path holding shell characters can no longer run as a command on that machine.

## 2.369.452 — 2026-12-21

### Added
- Antigravity pools: a conversation at its limit can move to another of the pool's accounts; For you asks first, or set the pool to «Move without asking».
- Public URLs (frp): when a relay client VibeSpace cannot prove is its own keeps public addresses from changing, For you says so and its row says what is known.
- Gmail: when you add back a mailbox you had removed, its archive of older mail is shown again, and the account card says so.

### Changed
- Files: when a delete fails, the notice now says why (for several items, the first reason).
- Antigravity: while a message waits for a running turn that started subagents, the queue now also says how many are still working, or that none are.
- On a slow data folder, Stop on a Background Work job now says when it waits for the job's process record; if the next read fails too, press Stop again.
- Removing a channel account now also removes its API access settings; a new account that gets the same id no longer inherits them.

### Fixed
- Background Work when VibeSpace runs on a Mac: a running job is now known as running, so Stop stops it and a service is not started a second time.
- VibeSpace no longer stalls while slow storage saves a Background Work job's run, or when a stop meets a process stuck on a hung mount, which is left running.
- Agent browser: when an agent opens a page with a size in the conversation's own browser, the page now takes that size; the size used to be refused.
- Antigravity: a reply shows as finished, with its pictures, as soon as its text ends, not only at the next tool call or the end of the turn.
- Antigravity: a chat opened or reloaded while a turn runs can no longer show one model call's tokens as the conversation's total in the status bar.
- Codex: once the card of an image the agent looked at shows that look's picture, a late answer no longer hides it behind a line saying it could not be shown.
- Codex: a terminal conversation an older version made with Fork… that ended while VibeSpace was down keeps the name you gave it, its account and why it stopped.
- Machines over ssh with zsh as the login shell, as on a Mac: Resume is no longer wrongly refused as not responding, and the Design window opens a folder there.
- Resuming a Claude or Codex chat on a machine reached by ssh alone whose login shell is zsh no longer warns every time that another process may be writing it.
- Copying or moving a folder between machines no longer fails when its name, or the path it goes to, contains a backslash.
- Agent browser: when a browser is set aside or deleted permanently but the list's record of it is not on disk in time, the page now says so.
- Agent browser: a set-aside browser folder that a restart left unlisted now appears under Deleted profiles (kept aside), so you can delete it permanently.
- In Mounts in a narrow sidebar, the note saying where connected folders live now wraps a long folder path instead of pushing the column sideways.
- In What it may use, a Sign-in credentials row no longer repeats its own words after you open or close a section or resize the window.
- On a machine reached by ssh whose login shell is fish, csh or tcsh, a chat's worktree mark no longer stays on a folder that is not a worktree.

### Security
- While a cloud storage sign-in is open, its OAuth client secret no longer shows in this machine's process list.
- Agent browser: if a profile fails to start on a paired machine, the error you and agents read now masks the name and password inside any address in it.
- A file delete request that names no path is now refused; on a paired machine it used to mean that machine's whole home folder.
- Chats over ssh: a folder name with a quote or a backslash can no longer run as a command on that machine when the chat checks for a linked worktree.

## 2.369.451 — 2026-12-20

### Added
- Agents' queue-jumping messages can now also stop a running Claude or Codex chat turn or restart its agent, within a shared Task Group; the chat says so.
- Codex: when a turn is stopped while a command it started is still running, the chat now says the command may keep running in the background.

### Fixed
- Stopping a job or ending a conversation now also ends child processes that a program started from a worker thread; these were left running before.
- Claude: group messages handed over to a conversation show after a reload as one card with the group's name, no longer as your own bubble.
- Codex: after you stop a turn, messages waiting for that conversation are delivered at once, as they already are for Claude.

## 2.369.450 — 2026-12-20

### Added
- Storage: API access… on a connected storage now lets chosen agents use it directly with rclone; deletes ask you first unless the agent has Full trust.

## 2.369.449 — 2026-12-19

### Fixed
- Codex: an image the agent looked at is shown as that look saw it when the conversation's record can give it; a card that falls back to the current file says so.

## 2.369.448 — 2026-12-19

### Added
- Slack: in Reach & policy… you can now let one conversation send directly; a conversation with people outside your workspace, or a group DM, still waits for you.
- Gmail: Fetch all earlier mail on an account card lists, in the background, the title, people and date of every older thread its Mailbox setting covers.
- Antigravity accounts on this machine can now form a pool: each new conversation starts on the signed-in account with the most room left and stays on it.
- When a pool's terminal conversation keeps billing paid overage because no page has it open, For you says so, and Move now… shows where it goes and moves it.
- You can rename a machine or a paired device from its row in Mounts; Files, open windows and saved folders follow the new name, and its pairing stays.
- With Connections on, Settings › Connections… lets you declare command-line tools that keep their own sign-in, and shows who may use each and its recent runs.
- With Connections on, agents you choose can run a tool declared there and ask you to renew its sign-in; a waiting conversation wakes once you approve.
- On a Kubernetes install with a local-disk limit, For you warns at 70% of it, before the cluster would end the pod, and names the largest folders.
- Agents can send a message that jumps another agent's queue; only an Antigravity turn can be stopped by it, within a shared Task Group, and its chat says who.
- A mouse wheel over a one-row tab strip now scrolls the tabs sideways.
- Agent browser › Linked VibeSpaces has Add a linked VibeSpace…: paste the one-time code from another VibeSpace that has sign-in on to link to it.
- Agents can screenshot a page, or one named part, through a linked VibeSpace's browser, form fields covered; a page with a frame or open list is not taken.
- In an Agent browser profile's Who can use it, you can allow one conversation of a linked VibeSpace that asked, by name, or allow all of them and leave some out.
- An Agent browser profile's row names the latest sites its site list or its proxy refused, with the reason and, for a site list, where to change it.
- Agents can save a large read from a channel account's API you granted them straight to a file, up to your «Fetch attachments by themselves up to» size.
- A channel account's card counts the files agents fetched through its API; Settings counts those of conversations that are gone, with Remove….
- Agents can list an account's older mail and search it by title, and a long search goes on from where it stopped instead of ending partway.
- An agent can read the messages waiting for it in the same turn, and is told when the oldest were dropped because the list was full.
- Codex models whose list states a larger maximum context show both sizes in the model menu, such as «272k default, max 872k».
- When a folder's zip download leaves out files it could not read, a notice says how many and names the first ones.
- Session properties › Billing has a Pool row to put an Antigravity conversation on a pool's account into that pool or keep it on its account.
- If the central collector you set in Settings keeps refusing this VibeSpace, For you says agent feedback stays here and how many reports wait.
- In a machine's Desktop window, the stream chip's tooltip says how many packets the relay dropped, and on which side.
- The Rename dialogs of an account and of a browser profile, a machine's Host key dialog and a storage's Edit dialog show its ID.

### Changed
- Chat search now reads a conversation's whole saved history, newest first, and names what it could not read; on another machine it searches as before.
- Channels search now reads saved messages a slice at a time until it has the newest 100 matches, shows hits as they come, and has a Stop button.
- Antigravity: Switch billing… now also moves an open but idle conversation (it stops, moves and starts again) and moves to or from this machine's own login.
- Restarts you ask for yourself, such as Move now… or editing a pool's members, no longer count toward the limit of turns nobody typed.
- Antigravity: sending a queued message right away now asks first, as it stops the running turn; the queue shows how long that turn has run and its subagents.
- Copying a folder within a machine skips the pipes, sockets and devices inside it and says how many; moving one to another disk is refused and nothing moves.
- On a machine added over ssh, a copy within it lands under a temporary name until whole; Cancel removes the unfinished copy and says how far it got.
- Restarting VibeSpace with many conversations no longer holds the page up for long while it checks which ones are still running.
- Taskbar tiles now share one width, and a folder path keeps its last folder visible, shortening the folders before it instead.
- Cancel during a paste now stops inside a file larger than 64 MB, removes its unfinished copy and says how much had been copied.
- A relative link inside a copied folder keeps its target as written, so it points inside the copy instead of back into the original.
- With «Multi-row tabs» on, the tab strip keeps where you scrolled it, shades its edge when rows are hidden, and narrow tabs hide their ✕.
- VibeSpace opens sooner after a start: Channels says it is still reading its conversations, fills in by itself, and asks you to redo a change made meanwhile.
- Gmail reads are now paced by what Google really charges (120 units for a full conversation), so at the new default of 60 units a second one is read every 2 s.
- Removing a channel account also deletes the files agents fetched through its API, and the confirm says so with their size.
- When another tab of an Agent browser waits for a passkey, the live view says so, names that tab, and offers Show that tab where it can switch to it.
- Rescue of a transcript runs in the background without holding VibeSpace up, and every open page shows it on the conversation's card until it ends.
- Antigravity: an error the turn went on past is shown as one dim line, not as an error that looks like a failed turn.
- Creating an archive shows what the archiver said about files it left out or changed, and an archive on another machine no longer shows 0 B.
- The passkey banner says when VibeSpace could not watch the start of a page, where a passkey request would show no banner.
- The card for a model the vendor refused names its button «Open Manage agents», names the machine to update, and shows once per turn.
- Right after a start or update, a new conversation waits for the agent tools to be written; if they stall, it is not started and asks you to try again.
- The Web view's proxy says why an address would not open, such as a name that did not answer in time or an address that is not http or https.

### Fixed
- In For you, pressing an item that changed since you looked at it does nothing, and its row says so, instead of acting on the newer item.
- A For you button you pressed shows it is working until the answer comes, and pressing it again meanwhile does nothing.
- If the connection drops just after you send, the chat waits up to 30 seconds to learn whether the message arrived, then gives it back unless it did.
- A chat conversation given a new id on resume keeps its Task Groups, claimed backlog items, status, For you items and what it may use, except vault entries.
- Antigravity: a message you send during a turn stays below everything the agent does until it runs, instead of splitting the turn's output.
- Antigravity: subagents started by version 1.5.25 get their own card, including ones that ran before the chat was reopened.
- Fork… is no longer offered on a Codex conversation in terminal mode, where it resumed the same conversation in a second window.
- After a sign-in on a website, Chrome's own sign-in window no longer covers an Agent browser tab, unless the profile is already signed in to Chrome.
- Saved Agent browser profiles now start on a VibeSpace whose home folder path is long and that has no runtime folder, as in some containers.
- Files lists folders on a machine whose tools are BusyBox, such as Alpine, and a size it cannot read is left blank instead of shown as 0 B.
- A socket request from a page in the Web view's proxy mode can no longer make VibeSpace stop.
- An agent's file saved from an account's API keeps the service's exact bytes, so spreadsheets no longer break; a call that waited for your approval saves none.
- Antigravity: a message still waiting when its conversation ended is marked «Not delivered», with what to do: resume the conversation, then send it again.
- A Codex fork that ends before becoming a conversation says so in its window, and no longer reopens, resumes or records as ended the conversation it came from.
- A Codex conversation on a paired machine lists the models that machine's Codex knows in its model menu, not this VibeSpace's own list.
- In Claude and Codex conversations, a picture an agent looked at shows the picture as it was at that moment, so two looks at one file can show two images.
- A Task Group's Backlog tab keeps an open editor, an expanded row or an open menu when another device changes the backlog.
- A background job that cannot start because the disk is slow says it is waiting for the disk, and an unreadable log says so instead of looking empty.
- Mounting a folder on a paired machine that is slow or asleep now says the mount goes on by itself; pressing again starts nothing new.
- A paired machine's agent no longer stops, dropping its link, when a program it runs closes its input early.
- A second VibeSpace, or a copy of its data folder, no longer takes over or closes the other's Agent browsers; For you asks whether a folder moved or was copied.
- A site on a profile's location list gets its set location before its first script runs; if it cannot, the agent's tab, or its use of that profile, is refused.
- An Agent browser busy behind a page's own dialog is no longer ended when VibeSpace restarts, and Stop still works on it.
- Stop on an Agent browser says «NOT stopped» when part of it still runs, instead of reporting it stopped.
- After a restart, a conversation's Agent browser and window leases are no longer ended before the conversation has had a chance to come back.
- A browser that fails to start shows the driver's own reason on its row and says what became of the driver process that start opened.
- If the open-file limit is hit just as VibeSpace first loads one of its own parts, it frees a reserved handle and retries once instead of stopping.
- The Vault window shows that a store is still being read, or why it could not be read, instead of an empty list, and searches name what was not searched.
- If the Linked VibeSpaces list cannot be read, the Agent browser window says so and keeps the last list instead of showing every link gone.
- When the page cannot read a saved list at load (drafts, the Stage, recent uploads), it retries by itself and says if something you did meanwhile was not kept.
- A settings or Task Group import cut short by VibeSpace stopping now says which parts were applied; one kept waiting too long behind another says none were.
- A Slack approval card now names the people of a group DM as such, and no longer says «everyone in the workspace» when who will see it is not known.
- A channel account's count shows «n+» while its older mail is still being read, instead of a partial total.
- On a paired machine, a download, scan or install whose program is ended by a signal now counts as failed, not as a clean finish.
- A picture whose file is gone now says it was not found, instead of saying its transfer was cut.
- After a restart, global search no longer lists a message you typed twice.
- Removing a member of a pool no longer says a conversation is restarting when its restart could not go; it says what it waits for.
- A fork whose folder is on a mount that is not available, or cannot be checked, is refused with the reason before anything starts.

### Security
- A Claude Code step that reads or prints AWS, Google Cloud, Azure, Kubernetes, Docker, Git, npm or other credentials is refused and asked about in For you.
- In the Web view's proxy mode, a public site opens sealed off: it cannot use your VibeSpace sign-in, reach your own machines, or keep its own cookies.
- A link that opens an HTML, SVG or XML file straight from VibeSpace now shows it sealed, so its scripts can no longer run as VibeSpace.
- The credential question also covers Claude Code conversations on paired Linux and macOS machines, and its card names the machine.
- Signing out now closes that login's live connections in all its open tabs at once; changing the password closes those of every other signed-in browser.
- Sites in the Web view's proxy and services on a Ports path no longer receive your VibeSpace sign-in cookie, and cannot set one under its name.
- A chat's HTML Preview and other pages made from an agent's text open isolated in the Web view, with no access to your VibeSpace session.
- VibeSpace's pages, its sign-in page included, can no longer be shown inside another website's frame.
- In Files on a machine added over ssh, a file or folder name can no longer run as a command when browsing, opening, previewing, downloading or archiving.
- An agent can no longer set a channel conversation's sending policy or grant itself the right to send; only you can.
- A Web view proxy address opened in its own tab shows a page offering to open the site itself; a private Ports path reached from another site asks first.
- Diagnostics forwarded to a central collector now mask email addresses, home folder paths and secret-like text.
- The mount program, rclone, is now checked against its published checksum before it is installed.

## 2.369.447 — 2026-12-17

### Changed
- Codex and Claude Code chats: when the vendor refuses the model in a form VibeSpace recognises, the failed turn now ends with a card that says so in plain words.

### Fixed
- With «Multi-row tabs» on, a tab no longer reaches past its row or over the buttons beside it; a tab too wide for its row is shortened.
- With «Multi-row tabs» on, rows of tabs no longer crowd out a window's content: a group shows at most three rows and the wheel scrolls to the others.
- Resting the pointer on a tab's name or icon shows the window's whole title; for a terminal that can be the running program's own title.
- On the phone layout, with «Multi-row tabs» on, tabs stay in one row that scrolls sideways; rows no longer hide above the strip.
- Codex: a fork's cancelled, too-large and program-ended notices no longer say to send messages again once it has loaded, or that Resume loads it again.

## 2.369.446 — 2026-12-17

### Fixed
- On a computer, with «Multi-row tabs» on, tabs wrap to a new row instead of shrinking to a few letters; each half of a side-by-side group wraps by itself.
- Resting the pointer on a tab's name shows its window's whole title.
- VibeSpace no longer stops about half a minute after starting when it has run out of open file handles.
- Codex: forking a chat conversation whose history is too large to read now says it cannot be forked here; it no longer suggests updating Codex.

## 2.369.445 — 2026-12-16

### Added
- Integrations & keys: when the provider refuses the Language model card's Test connection (HTTP 401/403), it shows the provider's words, key-like parts removed.

### Changed
- LLM plugin: with an OpenRouter key and the Judging model left empty, it now uses google/gemini-decision-2; a model you typed or your cluster chose stays.
- LLM plugin: a call the provider reports as costing nothing now counts toward «Spend at most per day» by its input tokens; it used to count as free.
- For you: an agent update pushed to a machine is now one notice per machine; a newer push replaces it, and it is marked done once the machine runs that version.

### Fixed
- Codex: resuming or forking a chat conversation with a very large history now waits for it to load; it used to stop after two minutes with a bare error.
- While a Codex history loads, a line shows the time so far (and its size when known) with Cancel, which ends the conversation; Resume this session reloads it.
- If the Codex program ends during the load, or its answer is too large to read, the chat says so and that the history is untouched.
- Messages sent while a Codex history loads run once it loads; if Codex ends or its answer is too large, the chat says how many were not sent; Cancel drops them.
- With Codex below 0.177.3 or of unknown version, or on a fork, a history too large to read still cannot load; the chat says so and offers Open Manage agents.
- For you: VibeSpace's urgent alerts about a machine, such as a changed ssh host key or a refused agent update, now get in when Machines has 20 open items.
- At the first start after updating, piled-up agent update notices are marked done, all but each machine's newest; urgent items stay.
- Unpairing a machine, or removing an ssh machine, now also marks its agent update notice in For you as done.
- LLM plugin: a call the provider refuses (HTTP 401/403) now shows as «stopped — call refused» in the Plugins list, suggesting another key or judging model.
- Files: moving a folder to another disk, or Duplicate on it, no longer stops VibeSpace if a link inside points to itself or into a folder that can't be opened.
- Files: pasting a folder that holds a link to a folder, or a link whose target is gone, now completes, also with Overwrite; links are copied as links.

## 2.369.444 — 2026-12-15

### Added
- When VibeSpace itself runs short of memory, For you says so once and tells you what you can do; the item goes away by itself when the pressure eases.
- After VibeSpace stopped while its memory was high, For you says what it last read; an ordinary restart or update says nothing.

### Fixed
- Agents no longer paste a standalone For you card link into the chat: they get it only when they ask, and one met in VibeSpace opens its item in place.
- Ctrl+K: the list no longer reorders and jumps back to the first row while it is open; the row you selected stays selected.
- Channels: an agent can again propose the files of a sent message that did not arrive; that command failed every time.
- Channels and For you: an agent command whose text was left out is refused by name; it no longer files an option name as the text.
- Task log: the × beside a claim in the Backlog tab works again; pressing it did nothing.
- Session properties: What it may use now answers for a stopped conversation with no window open, at once; it used to say not found.

## 2.369.443 — 2026-12-13

### Fixed
- Codex: the model menu reads the model list of the account the conversation runs on, so a new model or effort level appears without a VibeSpace update.
- Codex: a terminal conversation whose first message comes over a minute after it starts knows its own history without a restart, never another conversation's.
- Lark and Slack: a call that could change something no longer passes as a read. A few real reads are now refused (or ask you first) until they are listed.
- Machines over ssh: a file or folder name can no longer run as a command on the remote machine when the workflow view loads or a mount is connected or removed.
- VibeSpace's journal: lines about slow storage and stalls no longer carry the names you gave your storages, or paths of your folders.
- A save you wait on goes first even when its file is large; when VibeSpace stops, a store whose earlier write was stuck is still saved in its newest state.
- «Report a problem» now says what it keeps: the last part of your conversations and terminals on this machine, and a list of the programs running for them.
- Antigravity: an account with a usage window that has not started yet no longer shows «usage not read»; its usage refreshes again.

## 2.369.442 — 2026-12-11

### Fixed
- A conversation moved to another of your Antigravity accounts can now be moved again, sub-agents and all; a second move is no longer refused.

## 2.369.441 — 2026-12-11

### Added
- A stopped Antigravity conversation can now be moved to another of your Antigravity accounts: Switch billing on it, confirm, then resume it there.
- By hand only: nothing switches an Antigravity conversation's account by itself, and it cannot be moved to or from this machine's own Antigravity login yet.
- For now, moving a conversation that has sub-agents a second time is usually refused; it stays whole on the account it is on.

### Changed
- An Antigravity conversation now shows the account it lives in, with a Switch billing link, instead of an account picker whose choice was never used.

### Fixed
- A download, preview or folder zip from a paired machine that was cut short now fails instead of being saved or shown as a complete file.
- A download from a paired machine that takes longer than two minutes is no longer cut off at two minutes.
- A plugin's or a published page's file that could not be read no longer restarts VibeSpace; the request gets an error.

## 2.369.440 — 2026-12-09

### Changed
- The hub checks a cloud storage's sign-in every 30 minutes, its downloads every 60 (both were about every 11); Connect or Reconnect now checks within a minute.
- The cost: a sign-in that died, or downloads refused while folders still list, is noticed up to 30 or 60 minutes later.
- For 30 minutes after a provider limits a storage, slow folder listings no longer disconnect it; a storage truly stuck then is caught up to 30 minutes later.

### Fixed
- On a paired Linux machine with its agent as an installed service, an agent update no longer ends its chat conversations; dial-link terminal windows still end.
- Already paired: the hub itself first fixes that service's setting there, then updates; else the update waits and its row in Machines says why and what to do.
- A cloud storage answering "too many requests" is no longer shown as a failed sign-in; while its folder cannot be listed, it says the server may be busy.
- Connect pressed while a storage's earlier mount program is still ending no longer starts a second; it says it is waiting and connects once that program ends.

## 2.369.439 — 2026-12-08

### Changed
- Antigravity turns that a message or notice starts now carry what waited (from the conversation's next start), waiting up to 3 s and reading it first.
- An instance's or Linux machine's memory figure no longer counts cache the system can take back; the bar shows it lighter; the chart marks old samples that did.
- From their next start, Claude Code conversations VibeSpace starts leave no copy of uncommitted files in the temp folder after a Bash command changes files.
- The cost: Bash changes are not shown and your hooks get no such list; the setting "Keep Claude Code's record of what a Bash command changed" keeps the record.
- After idle a OneDrive storage sends at most 4 requests at once (it was 20), from its next connect; many reads right after idle start a few seconds slower.
- A vault fill naming a field by its number is refused unless the field found reads back as the one named; the refusal says how to name it by a selector.
- One oversized or damaged message on a live connection no longer ends the hub.
- Not fixed yet: on a paired Linux machine running its agent as an installed service, an agent update still ends running conversations. A fix is coming.

## 2.369.438 — 2026-12-08

### Changed
- OneDrive storage connects over HTTP/1.1 by default from its next connect; the setting "OneDrive storage: use HTTP/1.1" turns it back.
- A storage's mount program no longer switches to a more detailed log by itself the first time a folder listing is slow.

## 2.369.437 — 2026-12-07

### Fixed
- A connected storage whose folder stops answering while its process runs is no longer disconnected within a minute: it gets 15 minutes or more; its row says so.
- Rescue transcript… no longer brings VibeSpace down when the disk is full or failing: the rescue stops, says so, and leaves the transcript as it was.

## 2.369.436 — 2026-12-06

### Added

- Another VibeSpace can now use an agent browser profile you allow in «Who can use it»: «Link another VibeSpace…» gives it a one-time code (with sign-in on).
- The Agent browser panel lists your «Linked VibeSpaces»: when each was added and last used, its last commands, «Close its tab» and End link.
- A linked VibeSpace's agents read a page as its interactive tree: never what is typed in its fields, never its HTML, and they cannot paste into it.
- «Watch» on a linked VibeSpace's row shows the tab its agent uses on your profile; it ends when that use ends, and you change nothing there unless you take over.
- In that window «Take over» lets you drive the tab and «Hand back» returns it: its agent's next command is told who drives and for how long; nothing wakes it.
- An agent you hand a Mac's desktop to can now take a screenshot: one frame of the picture your window shows.
- Connections can now sign a command-line tool in or renew its sign-in (off by default): a For you card opens it with the approval link and its code.
- The Vault has a new kind, User name, shown and never masked in agents' output; «It is a user name» on a stored secret's row turns it into one.
- When an agent asks you for a user name, the request's own page gives a plain box, «Type the user name here», that shows what you type.
- In Channels, «Fetch all earlier messages» on an account's card, or in a conversation's ⋯ menu, fetches its history in the background and says why it waits.
- Channels now fetches a message's attachments by itself up to a size you set (200 MB by default, Off to No limit); larger ones wait until you open them.
- In Files, a row's menu and the window's own menu (on a phone too) offer «Paste N items into «folder»», into the folder the window shows.
- Uploads show one line for the whole batch, in the chat box and in Files: files done, percent, size, speed and time left.
- An upload of 8 MB or more goes up in pieces: after a lost connection, a phone put away or a restart, it pauses and goes on from where it stopped.
- A new conversation that takes a reset mark's try says «Started on {name}: you marked it reset, not yet confirmed — its first turn tells.»
- When no account can take it, your Continue on a conversation stopped at a limit tries the account you marked reset, at once, as its one try.
- On a VibeSpace pod, an overdue update now restarts the pod by itself after 2 quiet hours, announced 10 minutes ahead; any activity or «Not now» puts it off.
- The System window's memory list adds «chat histories in memory», with its budget and what cannot be let go now, and «chat histories off screen», in characters.
- Chat histories off screen ten minutes or more are let go once those in memory pass their budget, and load again when shown; Settings › Chat can turn it off.
- With «Paired frontends…» on in Settings (off by default), an app or page of your own can ask to pair; once you pin its key, it reads your For you list.

### Changed

- Channels now keeps every message by default; «Keep channel messages» in Settings → Channels can still remove older ones by age or count.
- After a restart or reload, chat windows not on screen come back at once with recent messages; their saved history loads when first shown.
- Pasting a folder onto one of the same name merges it, on this machine, over SSH and between machines; «Overwrite?» says same-name files are replaced.
- A storage mount parked because its listing kept hanging now tries again by itself at growing intervals up to an hour; its row says when.
- A shell, job or desktop app whose folder is on a disconnected storage is now refused with «Show in Remote», or waits until the storage is back.
- Stopping a job in a container lets what its processes start in answer finish within the grace; its card counts those left, those ended and those not judged.
- A conversation on a paired machine whose agent may still run there now stays stopped and says how to check and end it, instead of showing as crashed.
- An Antigravity account's usage is now read after each of its turns on this machine, at most once in five minutes and 288 times a day.
- Under its totals the Usage window now says when a machine's newest usage for a month waits while its ledger file is read, or could not be read; nothing is lost.
- Updating Claude Code in Manage agents first warns when a pool would be left without a usable account during its check; «Update anyway» goes ahead.
- The Vault's locked notice in For you now has «Unlock…» and can no longer be marked done or dismissed: it closes when you unlock.
- An agent browser's press on an element another one covers is now refused with the reason, and nothing is pressed.
- When a Mac's screen helper needs allowing again after an update, VibeSpace gives the steps that work, and «Open Settings and Finder» opens both.
- When an update of your VibeSpace pod is refused, its strip's button now reads «Ask again» instead of «Restart now».
- An agent reading an HTML mail gets each link's address and a mark for each picture, and can fetch a picture inside it; older mail too where its body was kept.

### Fixed

- A VibeSpace notice now stands where it happened in a conversation and is no longer lost when the history reloads; an unanswered reset credit offer is kept.
- A conversation whose saved history cannot be read, or whose machine does not answer, now says so with «Try now» instead of looking empty; Codex too.
- Loading earlier messages of a conversation that grew while open no longer repeats those already shown; one on a paired machine may still repeat some once.
- A conversation whose history ends on a rewind now shows the taken-back messages struck through, with the rewind's notice, wherever it is opened.
- Scrolling up a long conversation, the wheel notch that lands just as older messages load now moves the view like every other notch.
- After a restart, a conversation whose files read slowly no longer holds VibeSpace up: it shows «its files are still being read» and opens once read.
- When the pool cannot place a conversation's restart anywhere, it now waits and says so, instead of ending the live conversation and reopening it empty.
- Mark as reset's try may also continue a conversation pinned to that account, or one pinned to an account that is used up.
- A reset mark's try sent before VibeSpace restarts still counts after it; if VibeSpace cannot save that the try was used, it does not send it and says so.
- A usage-limit refusal VibeSpace cannot tie to an account shows the vendor's words and gets one try at the time it names; a second in a row waits for Continue.
- A reset mark's try is no longer counted failed when VibeSpace cannot tell which sign-in a refusal came from: its row says so and offers «Try again».
- Loading a saved layout now brings back its windows, Settings and Usage too, keeps an open chat in place, and says in one note what it could not bring back.
- A conversation ended right after it was made no longer leaves a process or files behind; if some may still run, you are told their ids and its row stays.
- A conversation that ended by itself now says how and when (its exit code or signal), never a bare «Stopped»; after a restart no waiting message starts it.
- The account pool's notices and the auto-resume card in a conversation now come in your language; before, the notices were always English and the card Chinese.
- A new conversation given a reset mark that never sends a turn leaves it untried; after a second one, the row says new conversations no longer try it.
- When a usage refresh reads nothing, the usage meter and Manage agents say why in your language; states that are not failures no longer show as errors.
- When Anthropic refuses a turn at a weekly limit without naming which, only that model's limit is marked, as a guess; other models still use the account.
- In Settings, a draft the LLM plugin refuses because today's spending could not be read now says so in plain words: nothing was spent, try again.
- An Antigravity conversation stopped by the vendor's error now says so; a waiting message starts it once at most, then only your Resume does.
- A conversation whose saved state a power cut left unreadable now waits for your Resume; before, a message waiting for it could restart it by itself.
- On a paired machine, a refused Terminate now says the process's start differs from the recorded one, names its pid, and says to end it there if it runs.
- On a paired machine, a Codex or Claude conversation whose connection broke now reconnects, and your next message gets through instead of being lost.
- On a paired machine, a conversation over a week old is no longer cut loose or started again as new: a reconnect finds it, and an ended one shows its end.
- On a paired machine, stopping a conversation recorded before the machine restarted now ends it, instead of saying «not stopped» at every stop.
- Pairing a machine now ends only the agent process it checked; when it cannot tell which one runs, it ends none, keeps the pairing and says why.
- Remove dial-out now ends only processes VibeSpace started on that machine, and says when a folder was kept or the removal is unconfirmed or never got there.
- A file on another machine that cannot be read whole now says so instead of opening short or padded with zeros; its download fails rather than ends short.
- A remembered Mac desktop sign-in now works on current Macs, says why when it cannot be used, and is not sent again by itself after the Mac refused it.
- Browsers and desktop apps that VibeSpace starts on a machine with no locale (or plain C) now use UTF-8, so downloaded files keep their own names.
- An agent browser's live view and Take over now follow the tab the agent works in, also when it opens a new window.
- When two pages watch the same hidden tab of an agent browser, the second now shows that tab's own picture, not the window the agent has in front.
- In an agent browser's live view, typing a new address while the last one is still opening no longer sends the rest of it into the page.
- A Vault fill that meets moved focus in an agent browser now says so instead of «browser rejected typing» (where the browser answers the focus check).
- In What it may use, the «SSH keys» card now shows only for a Claude Code conversation on this machine, or one an «Always» already names.
- The Vault's «failed uses in a day» card is now in your language, a line each for who, what and how; many good fills of one entry no longer raise it.
- When the Vault fills a one-time code into boxes split by digit, the agent is no longer told the fill was refused after the page took it.
- In Chinese, the Vault's request cards now say «agent» on every line, as the rest of the Vault does.
- When the Vault cannot read an entry's use count just now, its row says so and reads it again next time, instead of «used 0 times».
- A Channels group window that could not read its messages now says to press Retry, instead of telling you to open it again.
- In a narrow Channels panel, a folded account's «need attention» count always shows its number, and the list's buttons wrap instead of scrolling sideways.
- A connected storage whose provider slows or refuses its requests now says «storage waiting on its provider» and stays connected, in the warning colour.
- A connected storage whose listing waits behind its own request limit is no longer disconnected; its row says requests are paced and how many wait.
- A finished copy or upload no longer wipes a path you are typing in a Files window's path bar.
- Cancelling a running paste now says how much had landed, never a failure; a cancelled Cut keeps the items it did not move on the clipboard.
- An upload cut by a lost connection now says the file may not have arrived and to upload it again, instead of «Failed to fetch».
- In a running helper's View Log, the note that earlier records are not shown now stays at the top, and no record is drawn twice.
- A helper's very large log no longer risks ending VibeSpace: View Log shows its newest part and says how much of it is shown.
- A job's stop no longer says it «could not look at» processes it did reach, and counts what it stopped and what still stands apart.
- A job that closed its input no longer ends without an exit record when an answer is written to it.
- Stopping a service job no longer leaves a child running after its parent ends, or misses one when listing its processes runs late.
- Stopping a job no longer ends a conversation of a VibeSpace it started from this installation; processes it cannot list are said, and stopped a minute later.
- A passkey sign-in in an agent browser no longer hangs after an agent filled a login from the vault on that tab.
- When you browse an agent's browser yourself, a passkey sign-in on your own tab now reaches Chrome's own prompt instead of being refused at once.

### Security

- A machine's borrowed network is now ended when its folder cannot be read for a minute; its row says the folder could not be read.

## 2.369.435 — 2026-12-04

### Fixed
- A chat's message box is no longer squeezed to a sliver when the «Resumed … to deliver» note stands in its row: the note now takes a line of its own.

## 2.369.434 — 2026-12-04

### Fixed
- When the first use of an account you marked as reset is refused, its row now says the last use failed and offers to undo the mark, not that another limit did.
- Output of VibeSpace's agent tools is no longer cut short at 8 or 16 KB on a busy machine; a command run through the vault says when its output was cut.

## 2.369.433 — 2026-12-04

### Changed
- A mail account's subjects are no longer listed to agents by default: a mail thread now counts as a single chat there (the switch is in the account's Edit).

### Fixed
- The Usage window shows what it already has at once, marked «so far», then fills in the rest; a wait shows its seconds, and a lost reply says so with Retry.

## 2.369.432 — 2026-12-04

### Changed
- Marking an account as reset now tries it at once with one waiting conversation; when that works, the pool moves the waiting conversations onto it.
- When that try fails, the account's row says the last use failed, with the provider's words and one press, «Undo the reset mark».
- A reset mark on a single model's limit is tried at once as well.
- An agent's request to see a conversation can now be approved or denied right on its item: in the chat, in For you and on a phone.

### Fixed
- In For you, an item with its own buttons no longer repeats the same text under «detail».

## 2.369.431 — 2026-12-03

### Fixed
- When the pool moves conversations to another account, it no longer takes on the previous account's five-hour usage, and the pool no longer leaves it for that.
- A five-hour figure that came with a moved conversation is shown on the account's row as not counted, with the account it came from.

## 2.369.430 — 2026-12-02

### Fixed
- Watching a tab the agent is not on no longer makes an agent browser's live view flicker: the picture holds steady.
- In a browser action's details, a press on a step's Before or After picture opens it large; Esc or another press closes it.
- A browser step whose element could not be located says so in plain words instead of a raw system error.
- The reason box of a refusal now holds several lines: Shift+Enter starts a new line, and only Enter (or the button) sends the refusal.

## 2.369.429 — 2026-12-02

### Added
- When a Claude Code conversation on this machine tries to read one of your SSH private keys, the step is stopped and a card asks: Allow once, Always or Deny.
- A secret an agent asks you to paste into the Vault opens on its own page from the link it gives you: paste and save it there, without the whole app.
- An agent's request to see a Channels conversation, or to be woken by its messages, opens on its own page from the link it gives you: approve or deny there.
- An agent can read a Channels conversation's whole stored history page by page, and list the conversations it can see past the newest 200.

### Changed
- An upload onto a name that already exists asks «Overwrite?» first, in Files and in the chat box; Cancel leaves those files out and says which.
- Attachments you open in Channels are now kept for good (the storage limit is off by default), and a file its platform no longer serves says so.
- OneDrive storages now limit their own request rate and keep folder listings for up to an hour; one already connected gets this when it next connects.

### Fixed
- A conversation whose process was ended outside VibeSpace now shows as ended, with Resume, instead of reconnecting about once a second for good.
- Cancelling the «Overwrite?» question of a paste is no longer shown as a failure; the message names what was not pasted.
- Two copies of the same file name between machines, running at the same time, no longer break each other.
- A copy between two other machines that fails after the file arrived whole now says the file is there, and a move says it kept its source.
- The Vault's locked notice in For you lists each thing waiting on it on its own line, in your language instead of English.
- After you unlock the Vault, a request for a secret in For you no longer keeps saying the Vault is locked.
- A few long For you notices are no longer cut off mid-sentence, or left in English when VibeSpace is set to Chinese or Japanese.
- In an attachment's viewer, the Download button no longer covers the first line of the text.
- Through Channels, an agent can message a conversation that has just started; before, it was told «no such conversation» for up to 15 minutes.
- On a machine reached over SSH, a conversation whose history file is gone no longer makes the machine count as unreachable for a minute, with stale histories.
- Importing a configuration writes a Claude or Codex CLI sign-in whole or not at all; if it cannot, it says which one and why, and the earlier one is kept.
- In a container, a browser profile kept across a restart opens at once; the old container's lock no longer delays or refuses it (after one new image).
- A message moved to a conversation's waiting list after a failed delivery is no longer lost at a restart when that list could not be saved at that moment.
- After a sudden power loss, a conversation just started keeps its name and model, and a Task Group's archived Activity log changed just before is not cut short.
- Channels still loads at a start when its stored list of conversations is very large; before, one past about 500 MB could not be read.
- With Auto-continue on, a pool conversation on this machine that would wait at a limit gives an account you marked as reset its one try, and says so.
- A usage refresh you ask of one account is no longer skipped because another was told to wait; after a reset mark, a refresh that cannot run says why.
- On Linux, many leftover X11 sockets or a hung X11 display no longer stall VibeSpace at startup or when pasting a picture into a terminal first fails.
- On a paired machine, a Terminate that cannot prove which process is the conversation's now keeps it listed and says why (after its agent updates).

## 2.369.428 — 2026-12-01

### Fixed
- After a restart with many conversations open, VibeSpace prepares their histories two at a time, so waiting histories no longer pile up in memory.
- After a restart, a running sub-agent no longer sends its whole log again to every open page; earlier messages are counted, so its card shows the same number.
- On a machine with plenty of memory, the server's memory limit is now a quarter of what it may use (8 GB at most, never below the old one); your own limit wins.

## 2.369.427 — 2026-11-30

### Added
- An agent's question in For you opens on its own page from the link the agent gives you, on a phone too; answer there, and what you typed survives signing in.
- A message an agent drafts for your approval opens on its own page from the link the agent gives you: approve, edit or reject it there, without the whole app.
- An agent can ask to type Vault entries into a Desktop app window: a panel in that window types each row into the focused box when you press it.
- An agent can ask you to decrypt a passphrase-protected OpenSSH key in the Vault: type the passphrase on its For you card and press Decrypt and store, or Refuse.
- An encrypted OpenSSH key in the Vault now has Decrypt and store…: type its passphrase once, and commands that use the key no longer ask for it.
- Manage Agents says when this machine cannot run Antigravity's command sandbox, and a command that fails in it shows a card in the chat with what is known.

### Changed
- A pool moving a chat that must restart now restarts it on the new account itself, even with no page open; one in a terminal or on a paired machine still waits.
- If removing an account leaves a conversation with none, turns nobody typed are held, and For you, Resume all and its stopped row say which pool to place it in.
- When the mode you picked for Antigravity is not available for its account, the conversation now says once that it runs in the default mode.
- A browser's password manager now keeps the Vault's password under the name «VibeSpace vault» and pairs it only with the Vault's own password fields.

### Fixed
- Waiting after a usage limit, a conversation set to auto-continue also goes on when a refresh or another conversation shows its account has room, one at a time.
- A browser's saved-password fill no longer adds a Backlog item or changes a setting by itself: a box that saves when you leave it saves only what you typed.
- Stopping a Background Work job also ends programs it started that later left its process tree, and the run's line says when the stop could not check them all.
- After a Stop, a turn the agent began by itself and that was stopped at once now says its request may already have reached the model.
- A terminal on a paired device whose program exits at once is shown as ended instead of staying open, silent and listed as running.
- Copying or moving a file from another machine no longer leaves an empty file when the original is unreadable or gone; it says why and keeps the original.
- A folder copied or moved to another machine in Files lands under its own name; Overwrite merges it into the folder there, and a stop says how many files landed.
- Saving on another machine uses a temporary copy there, so a dropped connection leaves the file as it was; with no place for one, the editor says so once.
- In Pick a folder, a New folder name you are typing is no longer wiped, and the focus no longer jumps to the search box when the list finishes loading.
- Renaming in Files no longer replaces a file or an empty folder that already has the new name: the rename is refused and says what to do next.
- A message refused while a rewind is on its way, or as too large, comes back in front of what you typed since, or into your draft while you edit a queued one.
- A reply from For you that fails after VibeSpace handed it to the conversation says it may have been sent, so you look before sending it again.
- Pressing send again on a For you reply that is still on its way no longer sends it twice: the second press is refused and nothing more is sent.
- Publishing, renaming or unpublishing a page reports an error when the change could not be saved, instead of reporting success.
- The Usage window puts a pooled conversation's requests on the account it was moved to; before, they could fall to the pool's default or this machine's login.
- A picture under ~ in a Markdown file on a paired machine now shows, and the Doc window says why when a picture cannot be shown.
- After a Windows machine's link drops, Unmount from this machine leaves the folder's drive there and says so, as that drive may now be another mount's.
- One slow check of rclone no longer leaves storage mounts without its newer options until VibeSpace restarts; it is checked again, up to three times.
- In an Antigravity CLI conversation still running from an older version, a usage limit hit after a restart or model change counts for the model running.
- In an Antigravity conversation, a command that failed or was refused now shows as failed, instead of staying in progress or showing as done.
- If an agent's browser ended just before its browser command, the command asks for it again and runs once it is back, else refuses instead of starting another.

## 2.369.426 — 2026-11-29

### Added
- New Session can give automation keys to the new conversation; Session Properties shows the same ticks under What it may use.
- Where npm installed a CLI under several Node versions, Manage agents lists those copies and the one your shell runs; Use this copy repoints your own link.
- An agent's API calls through a connected account wait on one card: approve most together, allow uploads for an hour, and see the pictures they upload.
- A Claude account pool can wait for a quota reset instead of billing when no account with quota left can take the work (Members & placement…).
- Pinning a conversation to an account that bills past its quota now says first that it will be billed there.
- In Manage agents, rows that are the same account say so, because they share one usage reading.
- An agent can ask you for a file in For you: choose one (up to 1 MB) and it goes straight into the Vault; the agent is told where, never its contents.
- In the Vault, newly stored files show their facts: an OpenSSH key its type, fingerprint and Copy public key; a certificate its subject, issuer and end date.
- In the Agent browser, the Vault can fill a sign-in in another site's frame (not a frame inside a frame), matched to that site; you press its sign-in yourself.
- With Rewinding files on in Session Properties, a local Claude chat's Rewind to here puts files back too, from its next start once its Claude version is checked.
- A chat reply shows the pictures the agent embeds by a file path (png, jpg, gif, webp and the like), up to 12 a message; press one to open it.
- When you stop a Claude chat on a Mac, it says which processes its command tool left running, and End them ends them.
- While its conversation runs, a Background Work job can use a paired machine's exit as that conversation may; with Ask me each time on, it is refused, not asked.
- An agent's Lark or Gmail message awaiting your approval notes when its Markdown marks will reach the reader as typed.

### Changed
- With Auto-continue on, a chat whose Claude account cannot be charged tries again at the reset without reading usage first; the chip says if that try failed.
- A chat window you cannot see (another desktop, minimized, a background tab) fills its Artifacts and published-pages chips when first shown, not at page load.
- Automation keys whose stored values are gone from the Vault are revoked, and For you names them once so you can mint new ones.
- The agent's message, ask, task and feedback commands refuse an unknown option by name instead of sending it as text.
- In Files on a connected machine, a Cut or Rename onto a name already there is refused instead of replacing it; move or rename that item first.
- Unpairing a Windows machine also removes the drives VibeSpace mapped there; the confirm warns that files open on them close.

### Fixed
- In Files, Cut and paste within one connected machine moves the files on that machine, not the ones at the same paths on the machine VibeSpace runs on.
- After Stop in a Claude chat, a turn the agent starts by itself, as when a background task ends, is stopped; if the model had answered or counted it, it says so.
- Antigravity models whose name carries a thinking level show that level in New Session and the chat's status bar instead of an effort choice.
- In Settings, a setting marked «Not saved» is no longer saved quietly when you change another one, and Reset All resets it too.
- An automation keys file this version cannot read as its own (a newer version's or a hand edit) is kept as it is, and new keys are refused until it reads.
- In Files on VibeSpace's own machine, copying or moving with Overwrite keeps each old item until its replacement is whole, and never writes through a link.
- Publish page in Files shows «Publishing…» while it works and replaces the old page only when the new one is whole.
- In Files, a copy to another machine that fails now shows that machine's own reason.
- After a restart, a chat that ends just as it reconnects shows its last lines; with Local sessions via device daemon (R6) on, a queued message stays shown too.
- If a machine's pairing command is run again on another machine, VibeSpace refuses it, and the machine's row and For you say why and what to do.
- With a Terminal font size or UI scale (DPI) other than the default, a chat's jumps, search results and minimap land in the right place.
- A repeating Background Work job that skips a due run says so once a day without starting a turn, and catches it up once after a restart unless set not to.
- In Channels, when older messages come from the platform but cannot be saved on this computer, the notice now says so instead of «vendor error».
- Re-mounting a folder shared onto a paired machine keeps its row when the re-mount is refused, and says so if the old mount was already removed.
- A folder newly mounted on a paired Windows machine shows its drive letter, and Unmount removes that drive or says why it stays.
- In the Agent browser's Passkeys… panel, a change that could not be saved shows an error instead of looking saved and being undone at the next restart.
- On a phone, a file viewer that reopens after a reload no longer takes the screen from the window you were in.
- If another drive is mounted over VibeSpace's data folder while it runs, For you says so, and most of its records wait in memory until the folder is back.
- On a slow data drive, opening or reconnecting to a chat no longer holds up the rest of VibeSpace while that chat's status file is read.
- On a Duo with the bar in its own column, notices no longer cover that column.
- While VibeSpace cannot read its settings, a usage refresh or Mark as reset now says in your language why no usage was read.

### Removed
- Sharing a folder onto a Windows machine reached by ssh alone is no longer offered; pair that machine with the device agent, as the message says.

### Security
- A folder mounted onto another machine keeps its pass out of command lines there, except Windows' net use and macOS's mount_webdav, as the mount's row says.

## 2.369.425 — 2026-11-29

### Added
- The editor's Markdown preview now shows pictures a file names by a local path (beside it, in another folder; under ~ on this machine) and names any not shown.

### Changed
- On another machine's Codex row in Manage agents, «Update» no longer types the update command: it opens a terminal there and shows the command to run in it.
- After a usage answer it cannot read, VibeSpace stops reading that Antigravity account's usage by itself until its «Re-check» reads one or VibeSpace restarts.

### Fixed
- New Session keeps what you entered when a right-column door (Automation keys, Vault…), a click outside or the phone's Back closes it; «Start empty» clears it.
- A kept New Session form says so and keeps its earlier folder when opened from another folder's «+» or a Task Group; «Start empty» applies the one asked for.
- An Antigravity account's usage refreshes again while one of its model groups is unused, and its row says why when its usage could not be read.
- After a usage limit with no known reset time, Auto-continue checks the account a few times in about 3.5 hours, then waits; before, it could check without end.
- In «Pick a folder», «Choose this folder» pressed right after making one with New folder picks it even on a slow machine, unless you chose another folder.
- The 2.369.423 note said «Choose this folder» picks a folder you just made; pressed before that folder appeared, it could still pick the parent until now.
- On this machine, «Update» in Manage agents now updates the CLI your shell runs and says its version after, or says why not; it could install a second copy.

## 2.369.424 — 2026-11-28

### Fixed
- Approving or rejecting an agent's API call, and the page around it, no longer slows down as more calls with large contents wait.
- In an API call's Technical details, a body whose type is not text, such as an upload, now shows its type and size; its content is not shown.

## 2.369.423 — 2026-11-27

### Added
- Settings → Claude has an entry label for chat conversations: off (the CLI's own label, the default), «vibespace», or a name you type.
- If the copy of the sign-in record on a network home folder cannot be updated, For you now says so once, and the notice closes itself once the copy is written.
- Agents can keep a file in the vault (an SSH key, a certificate, a kubeconfig, up to 1 MB); a command they run gets it as a private file, never its contents.
- A command can carry vault files of up to 24 KB in all; a larger file stays in the vault and a run that names it is refused, saying why.
- The Vault window keeps files: add one with Add… › File…, download it after your second password; one too large for a command says so on its row.
- In a running conversation, a message the agent never received offers «Send again» (if it has words) and «Dismiss» in place; a stopped one says to resume first.
- A website login's row in the Vault has «Change password…», and «Use the previous password» when one is kept; Add says first when it would change a saved login.
- An agent whose stored website login stopped working can ask you for the new one; the card says it is the agent's claim, and you may answer «It still works».
- A file you added to the vault can be replaced on its row (Replace file…): it keeps its name, description and who may use it; the next run gets the new file.
- The Vault window says when it keeps sealed files its record does not name, and lets you remove them after your second password.
- In a pool's Members & placement…, a member's ⋯ menu has «Move every conversation of this pool here now»; it first says what moves, waits or may be billed.
- If VibeSpace keeps its own records on a network or user-space drive, For you now says so once, and Settings shows where they are kept.

### Changed
- If a pool can't be moved off an account you remove, its sign-in folder is kept and the notice says so.
- A kept sign-in folder shows in Manage agents with a Clear it button, which deletes it once no pool reads it.
- A pool now uses an account billing paid overage last, and moves a conversation off it at its next stop when another account can take it.
- «Mark as reset» no longer moves conversations by itself; it may continue one stopped conversation on that account as a test, and says what it did or why not.
- A Channels rule's time window now includes both times it names, and the same time twice means the whole day, as the editor says.
- An iPhone home-screen app gets a launch image in your theme's background (add it again to see it); on a Duo held landscape the bar sits in the left column.

### Fixed
- After a sudden power cut, the record of an archive extraction cut short, and the warning that Claude could not save its work, no longer come back empty.
- While VibeSpace cannot read its record of notices given (hooks, HTTPS, sign-in reminders, new Claude Code builds), it no longer repeats them or overwrites it.
- A conversation's window no longer turns read-only when the server is slow to reconnect it; it says it is still attaching and keeps your typed message.
- VibeSpace no longer pauses during its hourly cleanup of the Agent browser's screenshots and recordings; «Sweep now» says how many profiles it could not sweep.
- An Antigravity account's own settings, with the rules you allowed there, are no longer replaced by this computer's copy when VibeSpace briefly cannot read them.
- If VibeSpace cannot read that you removed its hooks from your CLIs, it no longer puts them back; Install and Remove say so when they cannot save your choice.
- The model menu no longer loses the models it learned when their list could not be read for a moment.
- If VibeSpace cannot read an older mounts list while upgrading it, it keeps it and reads it again; those mounts are no longer lost.
- A notice about a folder that stopped answering now says when it could not read who uses the folder, instead of saying that no process has a file open there.
- After a restart, two windows of one conversation on this machine stay open unless one's program has ended; a running one is no longer ended as a duplicate.
- Removing an account from a Codex pool no longer leaves the pool on it: the pool moves to a signed-in member of the same provider when one is left.
- In For you, the «Login expiry» group is now named «Accounts and sign-ins», and a long-lived token's identity notice no longer offers a reply it cannot take.
- Files copied here from another machine, new copies or moves to another disk here, WebDAV uploads and Task Group exports are on disk before VibeSpace says so.
- A published page, and a design's tweak values on this machine, are on disk before VibeSpace says so; when the disk refuses, you are told.
- On storage that cannot sync files to disk, VibeSpace saves its own records again instead of retrying every save forever and losing them at a restart.
- After a sudden power loss, your storage list, your machines' mounts, plugins, port forwards and the publish setting no longer come back empty.
- After a sudden power loss, remote conversations keep their tools and browsers keep reaching your Tailscale devices.
- If VibeSpace stops suddenly just after you remove a machine, its port forwards, and a paired machine's mounts, no longer come back at the next start.
- When a public address cannot be taken down, Ports now keeps it as a row with the reason and Try again, instead of leaving it serving unseen.
- With Claude usage refresh set to Off, VibeSpace no longer reads usage by itself at a usage limit or in a pool's checks; a waiting conversation says so.
- Where the system's basic tools are the Rust ones (Ubuntu 25.10 and later), setting up or installing desktop apps no longer waits on every drive's writes.
- In the Vault window every button of a row stays inside the window at any width; a website login showing all its buttons no longer runs off its side.
- An agent's Vault request whose words look like a secret (a word right after «password», a token or a key) is refused before any card, with how to word it.
- An agent's ask for a login's new password shows «Change password» and «It still works» in the Vault's «Needs you» strip too; the card says what you pressed.
- After a restart, a duplicate terminal, OpenCode, Antigravity or Codex window started after this update is closed at once if its program ended, kept if it runs.
- Stop in a Claude or Antigravity chat reaches the CLI before VibeSpace writes its own records of the Stop, so a slow disk no longer delays it by those writes.
- On restart, a duplicate of a conversation is ended only by stopping programs proven its own; if another program holds it, it stays and Diagnostics names it.
- A refresh that reads an account by itself no longer saves another account's usage as its own when its folder holds that login; it says why and how to fix it.
- An account whose folder holds another account's sign-in can still show that account's usage through its conversations; sign it in again with its own account.
- An account whose weekly window moved onto another account's hour no longer has its usage filed under that account; it re-anchors on its own readings.
- When a pool's default account is removed or lapses, new conversations no longer start on an account out of quota while another member can serve.
- Resuming a pool's conversation uses your latest choice of member, or automatic, even when it was changed on another page while the conversation ran.
- A conversation waiting to continue at its limit's reset still continues if VibeSpace restarted meanwhile and the conversation came back late.
- A setting whose save failed no longer takes effect anyway; VibeSpace keeps using the value that was saved.
- Scrolling up as older messages load, what you are reading no longer drops when a picture or message above it takes its real height late.
- With many Channels conversations, VibeSpace no longer freezes for a second or two while it re-counts the account cards after a large update.
- A pool's notices that a conversation moved or that its default account switched, and the Delivery log's reason for a held wake, now appear in your language.
- A desktop app you relaunch at another scale now opens once at its final size, instead of opening at the old size and being refit a moment later.
- A folder you just made in the folder field shows up in its parent at once, and «Choose this folder» picks it instead of the parent.
- Removing a Slack account from Channels erases its conversations' fetch times from disk before saying done; if it cannot yet, its row says so, with Try again.
- Handing the Agent browser back now warns when your note could not be saved for the agent; before the agent's first reply, it says to hand it back after.
- An Agent browser you just finished using no longer stops early; its idle time counts from when you left it.
- Records VibeSpace briefly cannot read are no longer lost or written over: window holds, machine agent updates, link tokens, Background Work runs, System charts.
- Turning a plugin on or off says so when it could not be saved, and the switch stays as it was; «Let an agent help…» says why it could not mark its helper.
- A Channels message line damaged by a crash is no longer deleted when older messages load or old ones are trimmed.

## 2.369.422 — 2026-11-27

### Fixed
- Accounts whose weekly limits reset in the same hour are no longer shown as unknown or left out of the pool; one held that way is freed when VibeSpace starts.
- An account held that way shows its usage again at its next reading at the latest.

## 2.369.421 — 2026-11-26

### Fixed
- Stop is sent to the agent first again. In 2.369.420, on a slow or network data folder, a Stop could arrive late and a queued message could still follow it.

## 2.369.420 — 2026-11-26

### Added
- A conversation's status strip says when it runs on one of its pool's pay-as-you-go keys, with a button to move it back, or there while the pool asks.
- The «Environment…» dialog says plainly whether a site you allow in the browser's own settings can read this computer's real location.

### Fixed
- If VibeSpace cannot read your drafts, Stage layout or upload history, it no longer writes an empty copy over them; what you type meanwhile stays on the page.
- On slow storage, VibeSpace no longer stalls for a moment every few seconds while you type a draft or rearrange Stage.
- If VibeSpace cannot read the requests waiting for you to take over a browser, it now says so and keeps them instead of writing over them.
- An idle browser's page that failed to come back on the first try is now shown at the next look, so its live view no longer stays blank.
- An agent's own browser timeout or debug setting no longer restarts its browser between commands, which made it lose the page's element references.
- A kept agent browser that restores its tabs no longer gains a tab at each restart when the agent kept to one tab in its window: it gets that tab back.
- A message you held behind a long running turn now keeps its bubble and its queue row when the page is opened again before it runs.
- On a paired machine, OpenCode now starts below that machine's agent, as its other conversations do, when VibeSpace's lower CPU priority is on.
- On a paired machine with many installed apps, the app launcher's list and its running apps load again: overlong lists are shortened, not failed.
- A list of port forwards that cannot be read is no longer emptied by the next change; the Ports panel says so and nothing is lost.
- An agent's service no longer takes over or removes a port forward you made by hand on its port; its card says why it is not published.
- A publish setting that cannot be read no longer loses the published address; Publish and Unpublish wait until it reads.
- When a page in an agent browser's live view stops drawing, a line under the view now says why and what to do, instead of a still picture with no word.
- A long-lived token's identity notice in For you opens that account's token dialog with one press, says it in your language, and names no account.
- Scrolling up into older messages no longer nudges the message you were reading when the older messages arrive.

## 2.369.419 — 2026-11-25

### Added
- A browser profile's ⋯ menu has «Environment…» to set the time zone, the language and the location its browser tells the sites it opens.
- With a place set, only the sites on the profile's list read it; every other site is denied the location, with no prompt.
- A Claude pool can list pay-as-you-go API keys to use when every member is out (Members & placement…), each billed by its vendor; Ask me first is the default.
- A machine reached through a jump host can now pin the jump host's key too: one press pins both, and a changed jump host key is refused.

### Changed
- A usage history VibeSpace had kept for two different accounts as one is set apart, and each account learns its own usage again.
- Two seats in one organisation are no longer treated as one account: each is judged on its own usage, never on the other seat's.
- Two rows VibeSpace cannot prove are one account (an address alone, or a long-lived token) now each read their own usage instead of sharing it.

### Fixed
- A notice about a refused agent action now names the conversation or browser it was about, while the agent itself still learns nothing more.
- When the list of plugins you turned on and trusted cannot be read, VibeSpace keeps it: no plugin is turned off, removed or asked to consent again.
- An account whose weekly window is exactly another account's now shows as unknown until its own usage is read; press refresh on its row.
- A very large page in an agent's browser no longer freezes VibeSpace while the vault's values are taken out of it; what cannot be checked in time is held back.
- If VibeSpace cannot read the passkeys saved in your agent browsers, it now says so and keeps them instead of writing over them, so no passkey is lost.
- After an agent's own browser sits idle for half a minute, its next command no longer waits 30 seconds or acts on another tab, and its live view is not blank.

## 2.369.418 — 2026-11-24

### Changed
- A disabled channel account's refusal now offers Enable this account, and a proxy password left in its address offers Move the password to the vault.
- Signing an account in again as an account VibeSpace cannot confirm now asks on its row: keep the sign-in there, or make a new row.

### Fixed
- A browser profile on a paired machine that several conversations share no longer stops one of them for 30 seconds while another opens and closes tabs.
- On a paired machine's shared browser profile, each conversation now sees and drives only its own tabs, as on this computer.
- The New profile dialog no longer says each conversation gets its own tab for a browser VibeSpace only connects to — there, they all share every tab.
- After you change a desktop app's scale, its window opens at its new size at once, instead of opening at the old size and jumping.
- A VibeSpace started inside another one no longer keeps the outer one's telemetry address or task id, nor passes what it was handed to the programs it starts.
- After a card puts you back where you were reading, dragging the scrollbar no longer snaps you back.
- With two tabs open, an agent's vault sign-in now fills the tab the agent is on, instead of being refused as phishing for the other tab's site.
- Removing a Slack account now also deletes its authors' pictures and saved notes from this server; what cannot be removed is listed in Channels with Try again.
- A sub-agent's log now opens only from that conversation's own sub-agent files, whatever a request names.
- A sub-agent's live view no longer misses messages when its log is cut and written again or replaced.
- Opening a sub-agent's log whose folder stops answering now says so after a short wait, instead of loading forever.
- A message handed to a running turn whose program then exits stays in the conversation: «Not delivered» if it never arrived, «Not confirmed» if unknown.
- A forced measure of a browser engine on a busy machine is no longer refused as «being put back» when nothing is being put back.
- Scrolling up into older messages of a long conversation no longer jumps past what you were reading.
- Opening or closing search in a long conversation no longer moves the message you were reading.
- When the file of messages waiting to be retried cannot be read, VibeSpace keeps it untouched and reads it again, so the messages it holds are not lost.
- Saving into a folder under a link in an unmounted machine folder, when the link leads to a mounted one, is no longer refused (the link itself still is).
- Two VibeSpace instances in one home folder no longer restart each other's Public URLs relay client, so one instance's published address is not taken away.
- When another VibeSpace in this home holds the relay, the Public URLs card names its process and offers Take it over, so a leftover client no longer blocks it.

## 2.369.417 — 2026-11-23

### Fixed
- When the accounts file cannot be read, VibeSpace keeps it untouched, changes nothing and starts no conversation on another login until it reads again.
- If the list of browsers you set aside cannot be read, VibeSpace now says so and keeps it instead of starting it empty, so those browsers can still be deleted.
- After a restart on slow or failing storage, a running conversation's agent browser no longer loses its setup and its own browser folder to the cleanup.
- A stored secret a background job prints in two pieces (a pause between them, or its child printing the rest after it ends) no longer lands whole in its log.
- While the accounts list cannot be read, no unattended turn is spent, and no claim, warning or setting is pruned or filed under the wrong account.
- Window shares and agent window leases are no longer dropped when the list of desktop apps cannot be read.
- A run switch you turned off in the Vault window stays off when VibeSpace once cannot read its run settings; a switch pressed then is refused with a note.

## 2.369.416 — 2026-11-23

### Added
- The Vault window shows which background jobs use each secret, with ✕ to take it back; a job's card names its secrets and what it waits for.
- Deleting a secret in the Vault window stops the background jobs that use it; locking the vault does not stop them.
- A background job that needs a stored secret now asks you once in For you: Allow (with your second password) starts it, Deny refuses it.
- A machine whose host key is not pinned now says so on its row; one press pins the key this hub already trusts, and «Pin all» pins every such machine.
- A background job that uses several stored secrets asks once, on one card naming them all; its card also says which of them you already allowed.
- A background job's card now says its program's own files are unprotected; the Vault row says a running job keeps an old key until it restarts.

### Changed
- The chat window's status bar is arranged by what you need: one row on a wide window, the same two rows on a narrow one, nothing hidden behind «⋯».
- The model and its thinking level are one button, tasks and workflows one «Background work» button, and rarely changed settings sit in «Conversation settings».
- The Context button holds the cache, the token total, the turn time and the spend; the spend shows on the button only when you are billed per use.
- The status bar shows names instead of raw ids: the model as «Fable 1M», the thinking level as «Ultra», the permission mode as «Allow all».
- A tool that did not start is listed in Session Properties and ⚙ Diagnostics, and on a phone or tablet the search button sits in the top bar.
- On a tablet held upright, when its top bar is full, search moves into the bar's «⋯» menu as «Search this conversation».
- On an instance with a memory limit, a Background Work job that does not fit beside what the running jobs use is not started; you are told which jobs use it.
- A page left open from before this update cannot approve a proposal that names people until you reload it.
- A copy of VibeSpace started from a git worktree now uses a home of its own and says so when it starts; a clone keeps its home.
- A full copy of VibeSpace in a temporary folder, run with your own home, is a real install: it adds its hooks to your CLI settings and checks for updates.
- A new conversation now waits up to 10 seconds for VibeSpace's hooks and CLI settings on this machine, and says so if it had to start before them.
- Saving a setting that changes a CLI's own file now tells you when that file on this machine has not taken it yet.

### Fixed
- When a Channels file cannot be read, the sidebar shows a warning and the panel says what is paused; nothing is fetched, sent or written over until it reads.
- A damaged Channels file now waits in For you with «Start it empty»: its bytes are kept under a dated name, never deleted.
- With hundreds of project folders, VibeSpace no longer pauses while it finds the history of each conversation it opens.
- When an agent's own browser stops by itself, its live view now says why: it sat idle past its timeout, or it ended early for a reason VibeSpace does not know.
- `vibespace-vault uses` keeps ended approvals across a restart and while the agent cannot use the entry, and says «used» for a one-time run past its hours.
- On a paired machine with more than 500 project folders, the newest conversations now show in its list; they could be missing.
- Manage agents: long-lived token notes name the menu item to use; an account whose token expired offers «Long-lived token (expired)…» where it is refused.
- When VibeSpace stops starting a browser, its live window shows «Agent browser…» on its bar, instead of a menu path.
- Session properties no longer offers an account whose long-lived token expired; it shows the mark and «Re-mint…» beside it, as the billing menu does.
- Settings: the Local diagnostics row offers «Diagnostics report…» and the Customize mode rows offer «Customize UI…» on the row itself, instead of a menu path.
- A conversation can now use its own vault entry together with one you shared with it in the same command; that command was refused before.
- On a paired machine, picking a subscription now keeps your own Claude settings file's hooks and deny rules: the machine merges it itself.
- An agent driving a desktop app by its pictures can now pick a window the app opened, such as a sign-in popup, and click and type in it.
- Pressing «End them» again after a stopped turn now shows only the latest result, instead of adding a new one each time.
- On a phone or tablet the code editor's font size works above 16 px again, shows the size it draws, and says why it goes no lower than 16.
- A window change made just before a page reloads while its connection to VibeSpace is down is no longer lost.
- A machine that answered is no longer called unreachable when its list is late or could not be read; the remote list and search say why it is old.
- A remote machine's conversation list no longer empties when it refreshes on its own (after a conversation there ends or changes); it stayed empty until ⟳.
- A long-lived token on its last day no longer reads as expired anywhere: it still runs conversations, as the server lets it.
- After a page reload, the line saying what a stopped turn left running is shown again, with its «End them» while it still applies.
- A slow paired machine's list now comes back in seconds, its last list marked old, instead of that machine being walked a second time.
- Pasting a picture into a terminal conversation no longer holds up the other windows, and a paste the clipboard does not take now says why.
- In Channels, an account's own search repeated after ten minutes now asks the account again, and an agent is told how old a remembered result is.
- The tab row of an agent browser's live view now fits itself again when the font or font size changes, so a tab in front is no longer cut off at its edge.
- Scrubbing a command's output no longer holds VibeSpace for minutes; past a set limit that part of the output is held back, and the agent is told.
- In «Run a command», the working directory is now checked on its machine before it is used; one that does not resolve is said under the box and nothing runs.
- A Task Group's Export and Import use the file as checked: a typed path that does not resolve, or a missing file to import, is said instead of used as typed.
- A live view no longer says VibeSpace is not watching a browser it is only reconnecting to; if reconnecting gives up, it says so and offers Retry.
- «Who may use it…» no longer saves over a change someone made since you opened it: it shows theirs with your own changes kept, to save again.
- A file written through a folder link into a paired machine's mounted folder is no longer refused as «not mounted».
- Where two rows share one folder, a refusal there now names the row that holds it.
- After VibeSpace restarts, a conversation whose last turn had ended is no longer treated as still working until you open its window.
- A command Claude Code answers by itself, such as /cost or /model, no longer leaves its conversation marked as working.
- An Allow pressed just as the agent moved on now says what became of it: not run, ran, still waiting, or the agent never said — never «Allowed» as if it ran.
- On a phone, a pop-up wider than the screen now stays inside it, and what does not fit scrolls sideways inside it.
- When a channel rule gives access to the conversations it matches, the pause at every agent turn is much shorter.
- In a dialog with many folder boxes, the folder you type or press in is now checked first instead of waiting behind the others.
- Reopening a chat that has not changed no longer recounts its background tasks and task list, which held VibeSpace up to 0.25 s a window.
- A folder you type into an automation key's folder picker before its list loads is no longer replaced by the list's folder, which the key then got instead.
- A pooled Codex conversation whose account cannot be named no longer has its usage counted against the pool's current account.
- The hub no longer pauses while it checks folder mounts or reconnects a storage that went down; an unanswered check says so instead of «no permission».
- A storage folder that cannot be read is no longer mounted over, and files that may have been moved aside before a reconnect are listed in For you.
- In Settings, the note beside eight settings (extra arguments, Codex's personality and reset credit, and two Claude rows) is now in your language.
- Opening the Diagnostics report on a slow data folder no longer makes VibeSpace stop answering for seconds while it reads its event files.
- Opening VibeSpace, or its System panel, no longer makes it pause while it lists the machine's processes.
- On a paired machine, the folder field lists the folder you type even while another folder there hangs, and says when its other suggestions are held.
- In a desktop app window, Chrome's own «Can't update Chrome» notice no longer appears or takes the keyboard; Chrome outside VibeSpace still shows it.
- Refreshing Codex usage while the only running Codex conversation cannot be tied to an account now says so, instead of «no session is running».
- Opening many conversations at once is lighter on VibeSpace: a chat window no longer fetches every background job just to show its waiting notifications.
- Beside the conversation list on a tablet-sized screen, the state in the top bar now shows whole or as a coloured dot, never cut.
- In a stopped conversation on a paired machine, VibeSpace's own continue after a usage limit no longer shows as a message you typed, once its agent updates.
- When a resume or fork starts a new conversation, the first message VibeSpace sends into it is no longer shown as one you typed.
- OpenCode's own terminals and conversations now start below VibeSpace's CPU priority, as other conversations do.
- On an ssh machine whose agent names its nice program, conversations and terminals now start below that agent's CPU priority.
- The accounts list no longer freezes VibeSpace when account folders sit on a slow share; a sign-in still being read says so, never «not logged in».
- A click on a taskbar tile no longer does nothing when a window's title changes at that moment, such as an agent's status shown in its title.
- On a paired machine, «End them» now ends what a stopped turn left running there, if that machine's agent is up to date.
- An open System panel no longer makes VibeSpace pause every few seconds while it reads the CPU use of each process.
- A password written inside a web address (user:password@host) is now hidden in messages, job output and job names; the user and the host stay readable.
- A backlog change made on the board no longer erases an agent's claim or a row it parked a moment before; a row removed meanwhile is named.
- Archiving a conversation that is in a Task Group no longer holds VibeSpace still while the groups are saved.
- When a conversation's login answered as another of your accounts, that account's usage was counted as this one's. Now its row says its own usage is unknown.
- An agent can now read one part of a large window page at a time, and the whole text of one field, such as a full web address.
- An agent reading a window through its accessibility tree no longer gets the text of a password field.
- An agent can now act on a window item whose name is longer than 200 characters; before, it was refused every time as if the page had changed.
- When VibeSpace runs as a Background Work job and restarts by itself, its conversations are no longer stopped with the job.
- When VibeSpace runs as a Background Work service, a second copy of it is no longer started beside the running one when the job's helper process is killed.
- A Background Work job running VibeSpace itself now says on its card why it was not restarted and that its memory bound ends VibeSpace with its conversations.
- On slow storage, a save in a channel's Grant access… or Notify… dialog now applies at once instead of «Saving…» for seconds; a restart right after keeps it.
- Pinning a conversation to a pool member, or back to automatic, is now saved before VibeSpace confirms it; a restart of VibeSpace right after keeps it.
- When the rollback points of your desktops cannot be saved, every page now says so; before, nothing did.
- After a stop that lost your latest desktop changes, the next start says so on every page until you press «Understood».
- After a stop that was not clean, the next start says quietly that the last desktop changes may not have been saved.
- A rollback point that cannot be read is no longer offered for restoring.
- Opening a folder, a bookmark, a typed path, the folder above or a file is tried once even if that folder just did not answer; pressing again meanwhile says so.
- A save that meets a folder that does not answer keeps your text and says which file is not saved and what you can do.
- Closing a code editor, a document window or a terminal's editor pane that holds unsaved text now asks first.
- In a Task Group with a full Activity log, each new note no longer holds VibeSpace still while older entries are moved to its archive.
- After a restart, an agent whose approval for a stored secret ended with it now says so and asks again, instead of saying the secret is not switched on.
- After VibeSpace reconnects a terminal or conversation that stopped responding, what you type is no longer lost while the new connection is still silent.
- On a phone, the Claude page of Settings no longer scrolls sideways: the Default effort level box now fits the screen.
- Background Work results for a shut or offline paired machine now wait in order and go out when it is back; after an hour, For you shows one item for it.
- What you type in a Task Group's Backlog (the add box, open edits) now stays when the list redraws for someone else's change.
- Disconnecting a storage now says «Disconnecting…» while it waits, and says so when the storage did not disconnect.
- On an ssh machine, Session Properties now says the CPU priority is below its ssh login, and no longer claims it for a terminal that joined a running shell.
- At a start, VibeSpace reads its record of how each request was billed a piece at a time, instead of all of it into memory at once.
- Once the one-time repair of older usage records has run, that record is trimmed at every start to what VibeSpace still reads, even while sessions work.
- The one-time repair of older usage records no longer counts as done when it could not read that record; it runs again at the next start.
- A large workflow that is still running no longer slows VibeSpace each time its card or window refreshes.
- A command an agent runs with a vault value no longer holds VibeSpace while its output is checked for that value.
- A signed-out visitor could load the app's own page files (never your data) through an address written with «..»; such an address is now refused.
- On a phone, the window list keeps a waiting conversation marked after it is matched with another device, and tapping a closed window now says so.
- When a pool is your default, the usage meter's note now says it shows the pool's current member, not «Default account».
- Notices held while a restarting VibeSpace was still handing over its record of turns nobody typed now say so, not that the spending ceiling held them.
- When the data folder refuses the spending record's lock, the usage menu and For you now say so, and held turns resume by themselves once it writes again.
- With lowering off, Session Properties no longer says a conversation on another machine runs at this server's own CPU priority.
- VibeSpace no longer stops responding while it writes the CLIs' own settings on a machine whose home folder answers slowly.
- VibeSpace no longer pauses for a moment each time a job changes while the Jobs list is open, or every few seconds while sessions are listed.
- After a restart, a run card's 8-hour «Always» no longer reads as ended while it still works, and an agent is told when a pasted key's approval ended.
- When the agent groups' file cannot be read, the Channels panel now says the groups are paused instead of «No groups yet», and nothing is sent until it reads.
- Pairing with a VibeSpace whose channels are paused now says so, and the same code still works once it reads again.
- A VibeSpace started from another VibeSpace's terminal, with VibeSpace integration off, no longer gives its conversations the other VibeSpace's address.
- An agent whose window read stops at the time limit on a busy machine is now told that, instead of being told the page was too large.
- VibeSpace no longer pauses while it sets aside a full archive of refused usage readings, or saves the machine login's usage copy.
- Usage estimates no longer pause VibeSpace every minute to reread each account's whole usage history file.
- VibeSpace no longer pauses to reread the usage folder at each panel refresh; if the folder stops answering, the panel keeps its last readings and their age.
- A browser that runs out of sight now shows a quiet «Hidden window» mark on the live view's bar; its full sentence is said once each run.
- When VibeSpace cannot see a browser's sign-in prompts, the live view says what to do, offers «Watch again now» or «Connect again now», and answers every press.
- While VibeSpace's transcript reader restarts, opening a conversation no longer freezes VibeSpace; its history says it is not loaded yet.
- Loading earlier messages and the conversation minimap now say «try again» while the transcript reader restarts, instead of showing nothing.
- If VibeSpace's transcript reader cannot come back, a conversation's history still loads after a few seconds, a little at a time, without freezing VibeSpace.
- When a conversation's file stops answering, its history now says so and when it tries again, and fills in by itself once it can, without reopening the window.
- With «Actively poll subscription usage» on, a usage repair no longer puts this machine's older reading back over a newer one.
- On a machine whose environment names no language, an app window's title follows the app again and text typed with an input method (é, Chinese) arrives whole.
- Opening a file or folder from a chat link, a search result, an artifact or the sidebar is also tried once even if that folder just did not answer.
- A terminal editor (Ctrl+G) whose file could not be read no longer opens empty, where Save & Close could wipe it; a file not there yet still opens to be made.
- A save says what happened: «still saving…» while one is out, «may have been saved» if no reply came (a note stays till you reload), or the terminal not told.
- When the reset-credit records cannot be read, VibeSpace now uses no reset credit until they read again, so an earlier request is never spent twice.
- On a server without the which command, tmux conversations keep their window targets, and a lookup that stops answering no longer slows every refresh.
- When VibeSpace cannot check for a desktop server in time, the Desktop says so and stays available, instead of vanishing or opening an empty screen.
- A memory warning now says when the process list could not be read, instead of listing no processes at all.
- Removing an account that forgets its data now says so when some of that data is still on disk for a while, instead of a plain «Removed».
- Opening a sub-agent's log from its card or a workflow window no longer pauses VibeSpace while it reads a long log.
- Starting many sub-agents at once no longer makes VibeSpace pause while it looks for their logs.
- If VibeSpace starts while its data folder is not there yet (a late mount or a moved folder), it now stays shut and says why instead of opening with no sign-in.
- When the home folder stops answering, VibeSpace no longer freezes checking its hooks or starting a Claude terminal; Manage agents says the file was not read.
- After a window is matched with another device, its open menu, its title-bar badges and a phone's desktop switch still act on that window.
- When the kept browsers' list or the file tying them to conversations cannot be read, VibeSpace now keeps their folders and sign-ins instead of deleting them.

## 2.369.415 — 2026-11-21

### Fixed
- On Lark, an @name in an agent's proposed message now notifies that person; before the send, even after an edit, the card says which names go as plain words.
- A vault value a command run for an agent prints no longer shows when the command is stopped just after, or when it begins inside another stored value.
- A sign-in file that cannot be read no longer leaves VibeSpace open with no sign-in: it stays closed and says how to restore or remove the file.
- With single sign-on, people can still sign in while the local sign-in file cannot be read.

## 2.369.414 — 2026-11-20

### Added
- A Task Group can now have parent groups (Settings → Parent groups): it uses what they are granted and is told the rows and rules they pass to child groups.
- Every «Who can use it» now says whether a Task Group includes its child groups, and each picked group can be set to «this group only».
- An agent can now let a Background Work job it starts read the other jobs of its conversation, read only; by default a job reads only itself.
- When a tab that is not this conversation's is in front of its browser window, the live view now marks it «In front of this window» and moves or closes nothing.
- The Diagnostics report now shows the turns a person pressed in the last 24 hours, which the spending ceiling does not count, by how they were started.
- A tab opened while you take over an agent's browser stays the agent's and says «opened in your takeover»; a tab you open in your own browsing window is yours.

### Changed
- On a paired Linux or Mac machine, a conversation now starts below that machine's VibeSpace agent (nice +5) once the agent updates; see Session Properties.

### Fixed
- A message you held behind a running turn, or a turn that just started or ended, no longer goes missing from the chat if VibeSpace restarts right then.
- On a paired Windows machine with a POSIX shell (Git Bash), a key helper named in the config folder its login shell sets is now seen at a start.
- On a paired Windows machine, programs on its PATH are found, and a start is no longer refused for a POSIX shell that is installed (Git Bash).
- A job may resume a conversation you ended only once that permission is saved; if it is not saved in time it is put back, and the jobs panel says so.
- On slow storage, VibeSpace no longer freezes while it saves Background Work jobs and their notifications, or a Task Group's notes and edits.
- When a change to a job, a Task Group or a cleared record is not on disk in time, the page and the agent's command now say so.
- A Background Work run no longer starts while it cannot be saved; it says why instead.
- On slow storage, a browser no longer starts while its launch record cannot be saved; it says why instead.
- On slow storage, answering a job's panel or removing a job, Task Group or browser profile is saved at once and finishes by itself when the storage answers.
- On slow storage, forgetting a browser profile now saves its removal before its folder is moved aside.
- Deleting a browser profile whose folder could not be set aside now says so, and names the folder's path.
- Diagnostics no longer says Claude Code 2.1.328 is newer than VibeSpace's record table: the table now includes that version.
- In 2.369.413 the agent was told it could not see or type into a frame from another site, though it can by ref; the note now says what is true.
- For you's item about storages still on a replaced company client lists whole names, then how many more, when there are many.
- A permission card the agent withdrew no longer says «Denied»: it says «Not run», as it did when the result came first. «Denied» means somebody denied it.
- A comment in a document opened from a conversation that has since stopped now waits for that conversation, even when another live one also wrote the file.
- A file saved into a machine's folder that waits behind another machine's folder (two nested rows) is now refused and says why, not left on this computer.
- While you drive a browser whose tab sits behind another tab in its window, the view says to press it in the browser's own tab strip, or Bring it forward.
- A browser tab that stops answering no longer shows another tab's page under its name: you see its own last picture, or none, with words saying so.
- Bring it forward on a tab VibeSpace cannot bring forward now says so, and what to do, instead of doing nothing.
- On a Duo's inner screen or a tablet, the bar's ⋯ shows only when the window's menu has something in it; on a Files window it opened an empty menu.
- An agent's edit of a Task Group backlog item now adds to its detail instead of replacing it; replacing the whole detail is asked for by name.
- On a paired machine's row, the «Test connection» button's tooltip is now in your language.
- An agent with an automation key can end idle conversations on a paired machine whose Claude Code is newer than this server's: that machine now reads its own.
- A channel message that reached the same agent through two notifications at the same moment could start two paid turns; now it starts one.
- After a restart, a conversation still running could show its background work and timers as «unknown» with a wrong reason, so a key could not end it.
- In Settings, a choice with a long option no longer pushes its row past a phone's screen: the closed list cuts its words, the open list shows them whole.
- A file or folder on storage that stopped answering is no longer asked again and again; VibeSpace says it did not answer and when it will try again.
- Refresh in the Files window tries such a folder again at once, and a path that answers again is used again right away.
- In English too, the note for a turned-off Claude Code check and its setting now say those accounts wait until you update VibeSpace.
- A paired machine's reply that is too large is now refused for that one request, with its size and the limit; it used to end the whole connection.
- On a paired machine, VibeSpace's hooks keep working after VibeSpace updates the Node it runs on.
- On a paired machine, VibeSpace's hooks are set up with the agent's own Node first, so a too old Node first on PATH no longer breaks them.
- A job named «password reset» or «auth: fix login flow» keeps its words; a password or key typed in a job's name is still hidden, extra spaces too.
- A job result or wake sent to an ended conversation on a paired machine now resumes it there and delivers once it is ready (after the device agent update).
- On a phone, the account dialogs (Connect an account, Re-authorize, Edit, Duplicate, Cannot remove) now have finger-sized buttons, boxes and text.
- Moving the old job secrets into the vault no longer keeps a copy it could not remove unsaid: For you names it, and each unlock tries again to remove it.
- On a phone, a deliverable card's kind word stays on one line beside a long title; the title is cut instead.
- On a phone, the Agents dialog no longer runs past its right edge: Refresh all and every card sit inside it.
- A menu opened near the screen's right edge keeps a small margin instead of touching the edge.
- An enlarged artboard you zoomed or moved in the Design window now stays put when the agent changes a file or the window resizes; Fit puts it back as it opened.
- In «Who may use it…», a change made while a save goes through stays unsaved and the dialog asks before closing; a save in another window no longer undoes it.
- After a restart with large mail or chat accounts, VibeSpace no longer stops answering for a second or more while it reads them again.
- If your desktops, settings, bookmarks, themes or conversation list cannot be read at a start, nothing is written over them; one strip says so until they read.
- A damaged saved file has its door on that strip: start it empty (the file is set aside first), import a backup, or for your desktops restore an earlier layout.
- A page opened while your desktops cannot be read is a scratch surface: nothing on it is saved, and you load your desktops as soon as they read.
- A change made while your settings cannot be read says «Not now» and keeps the field as you left it, instead of saving the page's old copy over them.
- Diagnostics no longer calls a moment the main loop was held «JavaScript» from one sample taken as it ended; that sample is shown as its last moment.
- When the samples of such a hold split evenly between JavaScript and native code, Diagnostics says both, with their counts.
- A paired machine with a long usage history now sends its usage within seconds; a whole-history walk used to fail each time, leaving the slower harvest.
- When the computer's clock was set during a stopped turn, the list of what it left running could name an earlier turn's process, or miss one of its own.
- A Background Work job that fails while its conversation is not running now shows in For you by name, once per job, with its count.
- When a helper agent or a workflow's agents finish, VibeSpace no longer pauses while it reads the files they wrote.
- On a phone, the Agents dialog's account list heading starts at the list's left edge instead of sitting off to the side.
- A weekly or Fable limit read hours ago no longer shows as just read after a short status update; it keeps its «read … ago» mark, also after VibeSpace restarts.
- A newer reading of your weekly limit that reaches VibeSpace a little late is no longer dropped for an older number.
- A second VibeSpace on the same machine no longer has its old pasted images deleted by another one; each cleans up only its own.
- A helper agent that worked for a long time now has its early files in Artifacts too, which can push the oldest out past its 500 files.
- A vault entry an agent saves again under the name of one you deleted no longer shows the deleted value's uses: its count starts at zero.
- The usage popup now updates at once when you allow or stop automatic turns, instead of a few seconds later.
- In Chinese and Japanese, a few messages no longer point to a menu or a control above or below that the English does not name.
- A usage reading that reaches VibeSpace late no longer makes a newer reading of that limit look older, or mark it as refused.
- When you hand an agent's browser back, the message now says how many tabs you opened in your takeover stay with the conversation.
- A tab you open in another window during a takeover no longer goes to the conversation you took over.
- A Background Work job with a memory bound set now lets Node use most of it; without one, its card says how much Node gets and how to raise it.
- The Memory bound field on a Background Work job’s card follows the theme instead of showing a white box.
- While VibeSpace tidies the usage history, it no longer stops by itself, and a save made at that moment no longer fails.
- Opening a conversation whose helper agents wrote hundreds of files no longer pauses VibeSpace while those files are listed.
- In a folder field, the «create» tick you gave one missing folder no longer carries over when the text changes to another path; you are asked again.
- An agent can no longer create a Background Work job that looks locked by you, or whose view or control is not session, group or all; it is told why.
- A question in For you under a Background Work job's name now comes only from that job or the conversation that owns it, not from another that can see it.
- On a slow data folder, VibeSpace no longer stops answering for a second or more each hour while it clears out finished background jobs.
- An agent that drives a desktop app by its pictures is now told about a window the app opened that its picture does not show, such as a sign-in popup.
- After a restart with many Antigravity conversations open, VibeSpace no longer pauses while their histories load.

## 2.369.413 — 2026-11-20

### Added
- When VibeSpace cannot read its record of messages waiting behind running turns, For you says so, with Set it aside to rename the file and write it again.
- Add machine can be filled from a pasted ssh config block, as VS Code writes it: you see each field it read and every line it left out, before anything is added.
- A machine can be added behind one jump host (ssh -J). Its folders then mount read-only over the device link.
- Add machine can log in with a key file already on this server, given by its path.
- An agent holding a granted key can now list conversations and browsers: what runs in each, whether it may be ended and why not, its desktop and its memory.
- A conversation ended on purpose says who ended it and when — by hand, or by the key that asked, by name; an end that cut the work says «ended mid-task».
- An agent holding an automation key can resume an ended conversation (`vibespace-api conversations resume`). Nothing is sent to it and nothing is billed.
- It refuses, saying why, a conversation whose resume could start a billed turn by itself (an active goal, messages in its queue). At most two start at a time.
- A page that shows that conversation as ended turns its window live in place, without switching desktops or taking focus.
- A job result, a reminder or a wake sent to one conversation now resumes it when a restart ended it — one turn, after its limit and spend ceiling are asked.
- A conversation ended on purpose is resumed only by a job you allowed: tick it in the Terminate confirm or in the job's row in Background Work.
- A resumed window says what resumed it and when.
- An ended conversation's row and window say how many notices wait for it, and why a delivery did not resume it.
- An agent that may not end a conversation can propose it on a For-you card: you tick which to terminate, and it reads your answer at its next turn.
- An agent can ask that a job may resume its conversation after you end it: one card per agent naming that conversation, and one press allows the ticked jobs.
- For you names the Google Drive and Gmail storages still signed in with a company preset's replaced OAuth client, with a Re-authorize door.
- When you browse a profile yourself, a site's sign-in shows in your window: VibeSpace's sign-in form, or the browser's own sheet with a door to it.

### Changed
- Locate's door for a session the «Stopped by a limit or overload» filter hides now reads «Turn off the "Stopped by a limit or overload" filter».
- On the Tasks board, the «Stopped by a limit or overload (N)» count now counts the stopped sessions the board shows; the status filter no longer narrows it.
- For coordinators: an agent's end (or archive) is refused while the conversation is busy; ending your OWN busy worker now takes --force.
- A terminal conversation, or one whose harness reports too little, is a person's to end, unless the key opened it (then --force ends it).
- A Task Group folder gathers only its own machine's conversations; its Context table row counts another machine's in a same-named folder and offers to add it.

### Fixed
- A «file watches» notice still open when VibeSpace restarts now clears itself once watches work again, instead of staying for good.
- A removed spend ledger, or an older copy put back, no longer resets the count of turns nobody typed in silence: For you says it, and it is counted.
- An agent filling a date by the ref of one of its parts (Month, Day, Year) is now refused with how to fill the whole field; it used to set nothing and go on.
- A sub-agent's last messages before it finishes now show live, and a sub-agent's message no longer shows twice in its view or its card's count.
- A keyboard-opened menu starts on its first item even if unavailable, and a menu opening while you type in a desktop or browser view leaves your keys there.
- A menu opened with Shift+F10 or the menu key can now always be walked with the keyboard, except over a remote desktop, which keeps the key.
- A conversation on another machine in a symlinked folder is again a member of the Task Group whose folder is the link's target.
- A dial-paired device removed from the hub now removes its own start (service, launch item, boot hook or logon task) and stops (agents of this release).
- A blocked pool's For you notice that you dismissed stays dismissed after a restart, and one left open closes once the pool can serve again.
- ⟳ for a paired machine's login no longer reads usage with a long-lived token; it says why instead.
- A conversation started while Task Groups could not be read gets its Task Group's browser limit once they read, instead of the default for its whole life.
- An API request an agent filed while Task Groups could not be read is never approved later as if the agent were in no Task Group; Approve says why.
- Gmail: the For you item saying a company preset signs in with another client now says why it closed, also after you reopen it.
- ⟳ on a paired machine's login keeps the usage its sessions reported when a long-lived token is refused; an expired login says «no valid login».
- Importing a configuration now checks each SSH machine as adding one does: a machine whose user or port could act as an ssh option is skipped and named.
- An SSH machine added from now on by a name with its own entry in the hub's ssh config keeps that entry's port when you leave Port empty.
- On a cluster instance, connecting Dropline no longer stops the cluster's key from working; a cluster client with no relay page now says what to set.
- Where an earlier Dropline connect hid a cluster's settings, the card now says so and offers «Use the cluster's settings».
- If you restart VibeSpace inside a Background Work job, stopping that job no longer kills it (send its output to a file, or it ends with the job).
- Stopping a Background Work job that is VibeSpace itself (VibeSpace started as the job) is refused and says why; it used to end VibeSpace.
- A pooled Codex conversation's usage is shown under the account it runs on, no longer under the pool's name.
- The usage meter's automatic Codex view shows only the default account's own numbers (a pool's: the account it uses now), and says when it has none yet.
- Two VibeSpace processes on one data folder no longer each count their own turns nobody typed: the second starts none until the first ends, and says so.
- A reset of the spend ledger is said only when turns that still count were lost, and its notice ends when they stop counting.
- The meter's automatic Claude view does the same: the default account's own numbers (a pool's: its current account), never the CLI login's under its name.
- Notifications no longer cover the open For you panel: they move above or beside it, or wait and later show in full; errors and Undo stay; a press keeps it open.
- After you stop a Claude turn, the chat says which processes its command tool left running, with «End them» to end them on this machine.
- A sign-in form inside a frame from another site: the agent now says whose frame it is and asks you to sign in there in the live view, not a dead-end tip.
- On a paired machine, a key helper named in the project's Claude settings or in your own settings file is now seen at a start, as on this machine.
- Storage and machine-folder errors (a failed connect, a refused folder, a stalled mount, a storage dialog's refusal) now show in your language, not English.
- A file request made while the file readers restart after a storage stopped answering is refused with a message, instead of freezing VibeSpace.
- When the record of your paired machines cannot be read, they are kept and read again, and the Machines list says why it is empty; they used to be lost.
- When the record of your mounts briefly cannot be read, the mounts and their access are kept and read again; they used to be lost at the next change.
- When the Background Work notices waiting for your conversations briefly cannot be read, they are kept and delivered later; they used to be lost.
- If the desktop apps' record file can't be read, VibeSpace no longer overwrites it; opening or stopping an app says why until it reads again.
- When For you cannot read its saved list, it now says so and changes nothing until the list reads again, instead of starting empty.
- A paired machine that fails a key check, either way, no longer shows as connected: its dot and badge turn red and its line says what to do.
- A Background Work notice that arrived while its conversation was not running now reaches it once the conversation runs again; For you says it waits meanwhile.

### Security
- A machine on SSH now switches to its own connection by itself only through an address you set or published, never one VibeSpace put on the relay by itself.
- You can pin an ssh machine's host key (Remote → the machine → Host key…); a different key is refused, and For you says so.
- A paired machine whose agent greets VibeSpace with a malformed or oversized hello is refused instead of believed.
- A paired machine's agent now proves its own key; if another key answers, VibeSpace refuses it and the machine's card and For you say so.
- A paired machine now pins this VibeSpace's own key too, and refuses a hub that cannot prove it; the machine's card says so and how to pair again.
- A remote conversation's tools now reach only VibeSpace's agent routes through their tunnel; the sign-in page and every other page are out of its reach.

## 2.369.412 — 2026-11-19

### Added
- Manage agents → Add a third-party model…: Claude Code on DeepSeek, Kimi, GLM or MiniMax, Codex on OpenRouter or your own service, with your own key.
- Settings → Default browser engine offers «Download kernel» for an engine whose kernel is missing or unreadable, with progress and why a download was refused.
- For you now says when a storage stopped answering and was disconnected (it reconnects by itself), and when files written meanwhile were moved aside.
- A Background Work job can close its own question in For you once its cause is gone (vibespace-job withdraw); it used to stay open.
- A waiting message whose agent is too old to be held back is now said once in For you, with the conversation it waits behind.
- A run request's card now says who started the turn running when it asked, beside «Allow for 1 hour»: you, another session, or «not recorded» when unknown.
- While an agent is in a turn, the strip above the message box can hand it the waiting group messages now; if that turn is just ending, they run right after it.
- On a phone turned sideways two windows can stand side by side: «Split» beside a window in the window list; held upright, the phone says to turn it.
- An agent can take back its own waiting wake request once its reply came; the card in For you then reads «withdrawn by the agent».
- A sent message whose files did not all arrive offers «Send the rest» on its card: only the missing files go, as a new message; an agent can propose it too.
- An Antigravity account’s usage is read once after a stretch of work (5 quiet minutes, at most every 30 minutes); its own Settings row can turn that off.
- An Antigravity account’s row says how many times its usage was read today; hover it to see who asked.
- An agent's reply or a For-you item can link to a conversation or a desktop; a press goes there, and an ended one offers «Resume here» or «Read its history».
- A vibespace://settings/<setting> link in an agent's reply, a For-you item or a notice opens Settings on that one row; it never changes the value.
- When VibeSpace refuses a turn nobody typed, or warns that a limit is close, its notice links to that limit's row in Settings.
- An agent can propose a new value for a limit on turns nobody typed: For you shows the limit, its value now and the proposal, and one press changes it.
- A raised limit always has an end time, when it goes back by itself unless you changed it meanwhile; until then its Settings row says so, with «End now».
- A website login card can add its site to a login you already saved («Use a login you already saved…»): nothing typed twice; it first says who may sign in there.
- A reply in For you can carry a picture: paste it, drop it on the reply box or pick it with the picture button; it reaches the agent with your reply.
- A session that a usage limit or an overloaded model stopped wears a mark on its card until it runs again, with its auto-continue switch beside it.
- The session list can show only the sessions a usage limit or an overloaded model stopped.
- One button (Settings → Spending, and the session list's ⋯ menu) turns auto-continue on, or off, for every session.
- A running resume of stopped sessions can be stopped from its window, or by turning auto-continue off for every session.
- Before resuming every stopped session, VibeSpace says what the batch is likely to cost: the dollars, and each account's 5-hour share when it can be measured.
- One button resumes every session a usage limit or an overloaded model stopped; it is your own press, so the limits on turns nobody typed do not count it.
- An agent's own vault secret can now be deleted from its row in the Vault window; the conversation that kept it may store a new one.
- A secret an agent stored itself can now be shared from its row's «Who may use it…» with another conversation or a Task Group, for the hosts you name.
- Session Properties shows What it may use: the channels, browser profiles, logins, vault entries, keys, machines and windows a conversation may use, and why.
- A conversation's right-click menu has What it may use…, which opens Properties at that section.
- What it may use now also shows the browser profiles this conversation may not use yet, beside the channel accounts, each with Who can use it.
- Connecting Lark, Slack or Gmail from a chat now points to the browser profiles this conversation may not use yet, with the door to allow one.
- A browser proxy’s user name and password are kept in the vault as its login; the browser never sees them.
- New profile and a profile’s ⋯ › Proxy… set the proxy and its login. An old address that holds a password offers “Move the password to the vault”.
- A profile’s ⋯ › Check the exit… reads its proxy’s public address, country and time zone from a check address you set; nothing is kept until you press Keep.
- The kept exit is handed to an engine plugin when the browser starts; you can also type it by hand.
- The Agent browser's notice that a page keeps reloading now has Stop loading and Close this tab buttons.
- A machine VibeSpace cannot reach now says why, with Try again on the same line; when it refused VibeSpace's key, also Copy the public key to add.
- A setting that takes effect after a reload now shows Reload now on its row once you change it.
- The LLM plugin, turned on without a key, now shows Add the API key…, which opens its key card.
- A built-in app that is not installed now has Install…, which searches the package sources for it.
- The Outbox shows who drafted each message on its row; clicking an agent's name shows only its drafts.
- The For you item about new messages awaiting your approval on an account now has an Open the Outbox button.

### Changed
- Conversations and background jobs now start below VibeSpace's CPU priority, so a busy build yields to the page; see Session Properties, turn off in Settings.
- A conversation on another machine no longer joins a Task Group through a symbolic link on the server's disk; only its folder as written counts.
- Your channel messages are kept in a folder only your own account on this computer can open; only your channel sign-ins are locked in the vault.
- The resume dialog's closing notice, the Integrations card's Test line and the hand-over refusal now carry their own button or link instead of a menu path.
- A command the vault runs for an agent now runs below VibeSpace's CPU priority too, like conversations and jobs (the same setting turns it off).
- A background job running in its own memory-bounded scope now also yields the CPU to VibeSpace, as its lower priority meant.
- Settings → Plugins: an installed plugin's Update… and Uninstall… are now in its row's ⋯ menu, and its name keeps its room.
- A spending limit holding anything but a number (a text, a negative number) now holds every turn nobody typed, as an empty one does; never the default.
- A spending limit cleared in Settings stays «none» through later changes of other settings and the end of a timed raise; it never turns back into the default.
- On a phone the For you button shows a single number; on a wider screen its numbers fold into one when the window's name needs the room.
- A Background Work job says which machine it runs on; an agent on another machine asking for a folder this one lacks is refused at once.
- Ending or archiving a conversation that still runs background jobs shows a notice naming them, with Stop these too.
- Settings: Claude’s usage refresh row now covers Claude only; Antigravity’s automatic usage reads have their own row, Off if Claude’s was Off.
- Re-check on an Antigravity account now reads its usage even while Claude usage refresh is Off (that press was refused before).
- The usage popup shows an estimate, “about Y%”, only where this hub’s record shows it lands closer; while learning it says “from N readings on this hub”.
- Elsewhere the popup shows the reading and how many requests ran here since, and the account pool reads an estimate only where it has proven itself.
- Codex and Antigravity usage estimates learn only from their own readings, never from Claude’s quota sizes.
- Gmail: when the company switches its sign-in client, For you says how many accounts still use the old one, with Re-authorize for each in turn.
- Settings, Task Groups, machines and requests start with one or two plain sentences; commands, paths and mechanics fold under «Details» or «Technical details».
- Windows, machines, jobs and the activity list now show names and plain words instead of internal ids, kinds and op codes.
- Agents, browsers, designs, apps and plugins now say what happened in a sentence; commands, paths and probe results sit under «Technical details».
- Storage, usage, settings, the vault, machines and channel accounts say it in a sentence too; commands, file paths and permission names are folded away.
- Buttons say what they do: no dialog asks you to press «OK», and a status no longer looks like a button.
- When a usage limit cuts a Workflow run short, the automatic continue tells the agent to resume that run instead of starting it again.
- A paired machine now runs an agent's CLI from where that machine's own login shell finds it, and a new conversation says so when it finds none.
- In Remote, a machine's «Exit: network — … · commands — …» line is now a button that opens «Who can use it…»; the separate exit icon is gone.
- The notice about the old background-job secrets file now has buttons: Move into the vault (then the file is deleted) or Delete the file.
- A question waiting in a paused conversation now offers Open the conversation and answer in For you; Hide there reads Stop reminding.
- The Lark, Slack and Google sign-in cards now say that one relay page serves all three.
- Moving a window from its menu now says how to place it, and Esc or Cancel puts it back where it was.
- A line that said where to change a setting now carries a button that opens that setting.
- The new browser profile dialog says once that cloud browsers need your key, with a button to the key's card.
- The voice sheet's https note now has Turn on HTTPS…, and its word-suggestion note has Turn on….
- The LLM plugin's line now reads «Today … (limit …) · judged N · M needed you».
- A machine that is offline says since when, with Show the pairing command… on its row; what to check is folded under it.
- Mounting onto an offline machine says so first, with its pairing command one click away.
- Run as administrator offers Show the pairing command… first, and a dial-out that is not connected offers Reinstall….
- With no machine, the Agents panel offers Add an SSH machine… and Pair a device…; Log in on this machine… stays on the Claude row.
- The export dialog lists only the sensitive data that exists, with Set a password… when no password is set.
- An account that cannot be removed shows Release… beside each reference, and a Disconnect button.
- A webhook caller that takes no replies shows Change delivery…, and a refused direct send shows Change the sending policy….
- The browser switch card offers Install a browser plugin…, and a page waiting for a passkey offers Passkey settings….
- In a conversation's temporary browser, a page waiting for a passkey says its passkeys stay with the conversation, not with a profile it does not have.
- An install that cannot run here now offers Open a terminal or the xpra download page, plus Check again, on the same line.
- A failed app removal says so once, with Forget it, Copy the command and Close; what it printed is under Details.
- The editor's Unsaved and Saved marks are translated; a file changed on disk offers Reload from disk or Keep my changes.
- Sign-in no longer mentions a company or an administrator; No Claude account yet? links to claude.ai.
- A folder that holds only hidden files says so, with Show hidden files.
- Every remaining note that said where to change a setting now has the button that opens it, from the action trace to the background-job notifications.
- A pooled account whose subscription stopped now opens Manage Agents from For you, where its Re-check or its setting is.
- Once Spending allows automatic turns, the Credits chip's tip in the usage popup says they still run while the account bills paid overage.
- While an account bills paid overage and automatic turns are not allowed, an «Allow automatic turns…» button sits beside its Credits chip.
- For you items filed before this update keep their earlier words, in Chinese and Japanese too; the new words and buttons come when an item is filed again.

### Fixed
- On a busy machine, VibeSpace no longer freezes for up to half a minute at startup while it checks which agent programs are running.
- A conversation VibeSpace is still checking is never resumed by Resume all or a restored layout; resuming it yourself asks you first.
- In a Claude chat, when a Stop comes too late to keep a message you sent into the turn from reaching the model, the chat now says so, and that it may be billed.
- Channels: opening the panel, and a refresh of its whole list, no longer reads every conversation of every account.
- A job started while its stop is still ending now starts once the stop ends (unless VibeSpace restarts first); vibespace-job restart does both.
- On a workspace with sign-in, the welcome tour's first screen waits up to 3 seconds for the server, so it usually starts at three steps, not four.
- In Diagnostics, a new kind of record from a Codex conversation is no longer counted as Claude Code's, and no longer counted twice.
- An agent running many commands on a paired machine no longer slows the whole workspace: each command's record is written in the background.
- The Helm chart no longer restarts an instance busy for a few minutes (a restart ended its conversations); it stops taking new requests until it answers again.
- Website login form and login card: the two-step code field opens VibeSpace's own list of your vault's two-step codes, instead of the browser's suggestions.
- A two-step code name that matches nothing in the vault is said under the field right away, not only when you save.
- An unwatched agent browser no longer stops drawing a page while the agent's command on it still runs (a large site's first load could hang ~2 minutes).
- On slow storage, putting a browser engine's previous kernel back no longer leaves browser starts and downloads waiting forever; each answers within 30 seconds.
- A browser engine that asks for -disable-sync with one dash is now treated like the two-dash form: it is left out, so the browser can still sign in to Google.
- The live view of an idle agent browser that two conversations share no longer stays blank when you open it: it shows its own tab.
- After a Resume, the live view no longer shows the stopped browser's old tabs as if they were open; its tabs appear once the browser lists them.
- A conversation's own browser and a sub-agent's child browser now start with Chrome's logging off, as profile browsers already did.
- VibeSpace's own memory no longer grows when a terminal or chat attached to a machine that dials in stops reading its output.
- A storage whose listing keeps hanging while its provider answers stays disconnected, with Reconnect in For you, instead of reconnecting and hanging again.
- The hub no longer pauses at every storage check on a machine running many processes.
- When its window falls behind, a machine's terminal now pauses and a conversation's output waits in a file there, not in memory (after the agent updates).
- Chinese or Japanese typed or pasted into a terminal on a machine that dials in no longer turns into replacement marks now and then (after its agent updates).
- Diagnostics → Main loop held says «no frame of ours» with Node's own frames when a stack holds no VibeSpace code, never VibeSpace's own measuring.
- An agent browser found stopped soon after it started no longer says it «idled out»: it says it was found gone before its idle timeout.
- When an agent's approval to use a vault entry has ended, the agent is told when and how to ask again, instead of that the entry was never opened.
- The Vault no longer turns off the entry you just switched on after the clock moves back, and a refused allow no longer leaves a false «switched off» notice.
- In Integrations, the Plugin Git repository card offers its Test once a repository from its host is installed; before that the card says when.
- With a shared folder or a signed-in cloud drive connected, VibeSpace no longer pauses every minute while it checks that the account still works.
- With the Storage panel open, VibeSpace no longer pauses each time the panel refreshes.
- Channels: an agent's status and search, one account's list and the remove dialog now read only that account's conversations, not every account's.
- The Background Work list no longer fails when one job record's run list is damaged; that job lists with no runs.
- A job command given as several unquoted words is refused with the quoted form to use; only its first word used to run, reported as done.
- Right after VibeSpace starts, the groups list no longer freezes it while unread messages are counted; a count shown as zero fills in a moment later.
- Opening or resuming a Codex conversation with a very long history no longer freezes the server for everyone else.
- A paired machine's VibeSpace agent no longer quits when that machine runs out of file watches; new conversations there still show up, a little later.
- When many conversations share an account pool, a conversation that stops now decides again only which account it runs on, so VibeSpace stays responsive.
- A comment or edit in a document opened from a conversation now reaches that conversation, even when another one wrote the same file later.
- A website sign-in left behind by a page in a conversation's Agent browser (it went elsewhere) now ends at once with its For you item; it stayed 10 minutes.
- An app or desktop install no longer says it ended without recording its exit while it is still running (seen on Ubuntu 26.04).
- When an agent's new tab loses its window before it is ready, VibeSpace opens it in a new window of the agent's own; it used to ask the agent to run it again.
- While a conversation waits for its folder's storage to come up, VibeSpace says what it is waiting for instead of «taking unusually long».
- Messages waiting behind an agent's running turn are no longer lost when VibeSpace cannot read their record after a restart: it is not written over.
- When an agent program is not found on a paired machine, the dialog's button now opens that machine in Manage agents › Machines.
- Clear content… on Background Work jobs now says when archived records could not be reached, so their words were not cleared.
- «Locate in sidebar» on a session the «Stopped by a limit or overload» filter hides now says so, with «Show all», instead of waiting and failing.
- A window's «Open the session list» turns the «Stopped by a limit or overload» filter off, as it does a quick view, so its conversation is listed.
- With many past Codex conversations, reading one saved on this computer no longer makes VibeSpace look through all of them each time.
- A machine's Commands and Activity lists now say when the hub, since it started, dropped lines of their records it could not write in time.
- A Chinese or Japanese character cut between two chunks of a terminal's or a conversation's output no longer shows as �.
- In an Antigravity chat, an error said as its process ends, or by a turn that failed while a model switch waited for it, is now shown instead of only logged.
- With a storage folder on the PATH that stops answering, the desktop apps list no longer hangs while it looks for programs.
- Properties of a conversation on a machine that does not answer now says so, with the reason, instead of showing that the agent kept no steps.
- Search now says when some cleared group messages could not be read yet, since their words may still be found until they are.
- A published Background Work service no longer says at a restart that its public link changed to tcp://… while its https link still works.
- Saving a login with a two-step code the vault does not hold says so in the dialog; a listed name typed in full closes the list.
- A message you type into an Antigravity chat just as it ends comes back into the input box instead of being lost.
- The ⋯ menus and most right-click menus now work with the keyboard: they open on the first item, the arrows move, Enter chooses, Esc closes.
- A request a machine's own allow list keeps refusing also shows in its Activity as one line with a count, not a new line each time.
- An agent update refused at every reconnect (by the machine's list or by Hub automation) shows as one line with a count too.
- When a desktop app's saved login cannot be written to disk, the app is told it was not saved instead of being told it was.
- An Unlock button pressed right after the page loads now always opens the vault; it no longer does nothing or asks for the password while already unlocked.
- After a restart, Resume all no longer calls a folder gone when its machine or storage mount waits for the vault or is not up; it asks you to unlock first.
- A conversation you archived while it waited for the vault now says the message you had typed was not sent, and shows it, instead of dropping it.
- A message sent into a running turn, then stopped, is no longer marked «Unread when stopped» when the agent read it and only a background task's turn followed.
- Uploads and «open in editor» work when another person on the same computer also runs VibeSpace; a folder that cannot be used is named.
- Tapping a text box on a phone no longer zooms the page, so the send button stays on the screen.
- After switching desktops on a phone the title names that desktop's window at once, or says «No window».
- Turning the phone no longer opens the conversation list; it stays as you left it.
- A window's tabs stay on screen with their names when the phone is turned sideways; many tabs scroll instead of shrinking to icons.
- On a phone the window list keeps each window's name readable: a full row shortens its billing tag, then moves «Split» and the tag into its ⋯ menu.
- In a chat, a code block's Copy and Wrap buttons sit in their own row above it and never cover its words; on a phone they are big enough for a finger.
- A Thinking block has no Wrap button; its one Copy button sits beside its title.
- On a computer, moving to a code block's buttons with the Tab key shows them.
- Stopping a job, or ending or archiving a conversation on this computer, also stops the programs it started in the background, and names any that won't stop.
- A restart or an account switch leaves those programs running; conversations on a paired machine and plain terminals are not covered yet.
- A message or note from an agent that holds a secret-looking value no longer loses the rest of its line: only that value is hidden, and the sender is told where.
- A secret written as NAME=value in the middle of a sentence, after a word and a colon, is now hidden like the same secret on its own line.
- If VibeSpace restarts while delivering held channel messages, their card now says some may already have reached the agent; you choose to resend or discard.
- When two agents propose a reply to the same message, each card now names the other, and Approve asks once more before a second reply is sent.
- A usage wall seen again after a restart no longer reads the Antigravity account a second time.
- In Files, a machine's mounted folder says the machine is offline (or not mounted right now) instead of showing an empty folder.
- Stopping the server no longer leaves a stray «Waiting for the debugger to disconnect…» line in its log.
- Dialogs for automation keys now fit a narrow phone screen.
- A quota read for an account another machine holds is no longer labelled «own /usage panel»: the usage popup says it was read through that machine.
- On a paired machine with unreadable Claude settings, your chosen subscription sets your settings file aside for that start and tells you, as on this computer.
- A Gmail or Google Drive storage folder keeps working when the OAuth client under its preset name is replaced — it keeps the client it signed in with.
- A channel search no longer says «No message matches.» above the results its accounts found.
- A message between agents keeps more words beside a hidden value: after a session label, a word right after a short value or a Chinese word stays readable.
- The colon after a member's name stays readable too; after a sign-in word or an access code, the words that follow are still hidden.
- When the record of your browser profiles cannot be read, they are kept and read again; they used to be lost at the next start, with their logins.
- In the For you window, a link an agent ended with «…» at a line's end now opens, as in the tray; a long desktop-app notification says where it was cut.
- In Properties, a running conversation's Agent steps now match its chat: Codex shows its plan (always empty before), Claude its current steps.
- A sub-agent's message read while it was still being written is no longer lost from the sub-agent's view.
- A folder already showing a machine's folder (or inside or around one) is refused by name; of two such rows already there, one says so and waits.
- A Claude conversation started on this machine with your own settings file and a picked subscription keeps that file's hooks and permission rules.
- A picture you paste, pick or take in a chat is checked at once: an empty file, a HEIC, a non-picture or one too large for the model is refused with its reason.
- A subscription you pick now pays on a machine whose Claude settings name an apiKeyHelper; the helper's key used to pay. Its first start says so.
- A session's own auto-continue choice now survives a VibeSpace restart instead of falling back to the default.
- Auto-continue no longer sends a session back into a model's cap that still stands just because the plan's window reset; it waits for that cap instead.
- When Tailscale stops, a browser's request still waiting on a tailnet name now reads why instead of an empty answer.
- On a machine that runs its own Tailscale, a refused tailnet page now says so instead of asking you to start the plugin.
- On an instance your company set up, «Connect with Fish Audio» for voice input now uses the company's sign-in client and its relay page.
- An update run from a terminal now runs every new step it brings at once, as the Update button already did.
- A machine paired inside a VibeSpace container (a fleet pod) comes back after the container restarts once its pairing command has run on this version.
- In «Who may use…», saving twice no longer re-sends a later end, and a member whose 1-hour approval had ended leaves the list once a save lands.
- New Session: a channel account whose Except list leaves out a Task Group you picked is no longer shown as granted.
- An open New Session form now updates what the conversation may use when a grant, a Task Group or a channel account changes elsewhere.
- A resumed conversation that ran a turn, then ended with no page open, no longer comes back as ended while the server was down, with its old account.
- A browser profile's proxy (http, https or socks5) now applies on every start for browsers on this machine, site names too; it was saved but never used.
- A browser profile on another machine cannot take a proxy yet.
- In a profile with a proxy, a page’s calls (WebRTC) also go only through the proxy; a call that needs UDP does not connect.
- When a browser's proxy needs a sign-in kept in the vault and the vault is locked, the browser does not start; it never falls back to a direct connection.
- A cloud browser’s profile does not take a proxy: that browser runs at its vendor, where the proxy cannot reach it.
- With many past conversations, VibeSpace no longer freezes for about a second every few seconds while a window lists them.
- When the session list cannot be rebuilt, the sidebar now says it is out of date and offers Retry, instead of quietly showing an old list.
- An act a machine's Hub automation keeps refusing shows in its Activity as one line with a count, at most hourly, not a new line every minute.
- Opening or ending a turn of an Antigravity conversation that used helpers no longer freezes VibeSpace for seconds while it looks them up in its store.
- Opening a long Claude conversation, or keeping its Properties open, no longer freezes VibeSpace for seconds while it reads the task list.
- Opening a long Antigravity conversation no longer freezes VibeSpace for seconds while it reads the conversation's status.
- Opening a Claude conversation no longer freezes VibeSpace while it searches every project folder for the conversation's helpers.
- A long Claude conversation that is still working no longer makes VibeSpace pause each time a window reads it.
- With a long usage history, VibeSpace no longer freezes for a second or two every half minute while it files new usage.
- With many past conversations, VibeSpace no longer freezes for seconds every half minute while it checks them for new usage.
- With many conversations running at once, VibeSpace no longer slows down each time one of them reports its usage.
- Right after VibeSpace starts, the first usage report of a running conversation no longer freezes it for seconds.
- After a long pause or a big batch from another machine, VibeSpace no longer freezes while it reads the new usage; the Usage window says it is loading.
- While mounts, open ports or a desktop app's windows are checked in the background, VibeSpace no longer pauses for a moment each time.
- A new conversation in a folder whose parent folders are missing can create them all instead of being refused.
- Installing an app from a file that is not there now says so, keeps the path box and offers Choose another file….
- Stop reminding on a paused conversation's question now still holds after VibeSpace restarts.
- In the tray and on the phone, a paused conversation's question now offers Open the conversation and answer.
- When HTTPS is already automatic, the sign-in note now says to turn on HTTPS certificates for your tailnet in Tailscale.
- The storage access boxes no longer point below at a Connect button that sits above them.
- Mounting a folder from an offline machine now says it is offline first, with its pairing command.
- In a Claude chat, a second Rewind to here waits for the first one's answer, and a message sent in that first minute comes back to the box.

### Security
- A cluster install can let only its ingress reach each user's VibeSpace (networkPolicy.ingress, off until tried on a test cluster).
- When you take over a conversation's Agent browser, what you type into a website's sign-in boxes stays in them; it used to go to the page.
- A live view of a conversation's Agent browser opened with an agent's or a key's token can no longer answer a website's sign-in.
- On browsers older than mid-2025, a chat link written with a crafted title can no longer run code.
- An agent can no longer change the limits on turns nobody typed or the judge's daily spend cap: only your own page can; an agent that tries is told to ask you.
- With sign-in off, Settings › Spending says that anything reaching VibeSpace could still change those limits, with a button to set a password.

## 2.369.411 — 2026-11-18

### Fixed
- When the machine runs out of file watches, VibeSpace keeps running and checks every few seconds instead; For you says so once, with the command to fix it.
- If VibeSpace cannot read the Task Groups file at startup, it never writes over it: Task Groups wait until the file reads again, and For you says so once.
- While an agent searched or listed a large account in Channels, VibeSpace could freeze for a second at a time, many times a minute. It no longer does.

## 2.369.410 — 2026-11-18

### Added
- After mail could not be read for a while (a sign-in that stopped working, a restart), a Gmail account in Channels says how far back it caught up.
- When you sign in to an account in Channels but never press Connect, For you says «finish connecting» until the sign-in runs out.
- Most places that say a machine's agent is too old now have an «Update its agent…» button that opens that machine's pairing command.
- After you dismiss «Resume interrupted sessions?», each stopped window's bar offers «Resume all N» while two or more of them are still stopped.
- A web login’s row and its «Use for…» dialog name its two-step code (or none), with a door to change or unbind it, and the passwords it keeps, with when.
- A conversation window's right-click menu now has Fork…, as the conversation's card in the session list does.
- In a Claude chat, Rewind to here on one of your own messages takes it and everything after it back in the same chat; files stay as they are.
- An agent using a Gmail account's API is told which Google services its sign-in reaches, and a call refused for a missing permission names it.

### Changed
- In a desktop app window, Show window frame and Scale mark the current choice with ✓ on a normal row, no longer greyed out; pressing it keeps it.
- The agent update a paired machine downloads is about a fifth smaller.
- A web login’s «Use for…» now covers that login only; «Any site…» and «Any account on a site…» sit on the Web logins header.
- A wider grant shows on a login as «through» and is changed at its own door.

### Fixed
- After you disconnect a Gmail account in Channels and sign in again, mail that arrived in between is read, also replies in conversations you already had.
- In a Task Group's Context table, a path box you are clearing or editing is no longer refilled by a change made elsewhere; Tab into «+ Add a path…» lands there.
- When an agent proposes several reactions or replies in one conversation within seconds, the chat now shows a card for each, not only the first.
- In the chat and the Channels menu, an API call you approved or rejected now says what happened to it (ran, rejected, expired) instead of «awaiting you».
- Background Work jobs recovered from a damaged job list stay listed after the next restart; they used to vanish.
- A job recovered from a damaged job list is shown to you alone, no longer to every conversation's agent.
- A scheduled job that runs less often than every two weeks (monthly) keeps its run list and history between runs; they were deleted.
- When storage briefly fails to read the Background Work job list, the list is kept and read again; it was set aside and the jobs vanished.
- When VibeSpace cannot read its record of turns nobody typed, it now starts none and says so in For you, instead of counting from zero.
- A spending limit left empty now holds every turn nobody typed and says «no limit is set — set a number», instead of a silent 0.
- Lowering a spending limit below the messages already waiting now holds the extra ones for their conversation's next turn instead of running them.
- A waiting message VibeSpace had given up on is taken back out of the agent's queue, or counted against the limits if it runs anyway.
- When a page in the agent browser asks you to sign in, its item now appears in For you; it never appeared before.
- In a shared browser, a conversation that closed its last tab can open a new one again; every try used to fail with «could not be bound».
- Resting the pointer on «N more waiting» by the For-you button no longer makes it vanish when that card leaves; it reads «Open For you» until you move away.
- The card by the For-you button and pop-up notices no longer cover a chat's answer buttons (a run card's, a permission request's) when there is room elsewhere.
- A request to run a command with a stored secret now names the program, the secrets and where it sends in its pop-up and its card by the For-you button.
- In a short chat window (under about 480 px) the «waiting for you» strip takes one line, the question and View; View opens the whole item in place.
- Reconnecting a machine's folder no longer disconnects another mounted folder whose path begins the same way (a folder «mac» and one «macbook»).
- When a machine goes offline, its mounted folder is unmounted at once and shows offline, instead of every read failing «not connected».
- A command an agent runs on another machine now arrives there exactly as written: quoted words are no longer split apart into a different command.
- Settings no longer shows an agent's section when your login shell finds no program for it, which starting a conversation with that agent already says.
- A command's «Technical details» or «Show output» on a Machines card now stays open while the chat redraws; it closed by itself before.
- A command's short output on a Machines card is shown without its leading spaces (e.g. «42», not «      42»); Copy still copies it exactly.
- An automation key at «Only the conversations it opens» now acts only on what it opened and on itself, not on conversations another grant of the key names.
- A conversation that names no key now uses the key granted to it directly before a Task Group's or All agents' key.
- Later changes to the Cache warmth colours now reach the custom themes you save, unless you changed those colours yourself.
- After your home folder is renamed, a second VibeSpace install on the same home now updates its own saved folder paths too.
- A short disk error no longer makes the next start set a usage record aside unread and lose how many entries it had removed.
- Install plugin… now shows a Plugin Git credential saved while it is open, and says when the vault is locked instead of «not set».
- An Antigravity conversation whose account was deleted is no longer resumed on another login that does not hold it; it says why.
- An Antigravity conversation that ran on this machine's own login now resumes there after a restart instead of being refused.
- «Restore a previous layout» keeps points from across the last hours and days after a burst of changes, and the layout from before a restart is kept and marked.
- A window opened just before the page reloads or closes (a phone reload, a closed tab) is no longer lost from the layout.
- When «Open the session list» from a window that lost its conversation finds matches your status filter hides, the list says how many.
- Locate in sidebar opens the session list on the conversation and flashes it; if a filter hides it, it names the filter and offers a button that shows it.
- If Locate in sidebar had to switch Recent or History back to this machine to find a conversation, it says so, with a button to switch back.
- Search everything no longer finds the words of a group message you cleared with Clear content…; after the update the index is built again once.
- Search everything no longer finds the words of a group message you cleared; while the index is still being built, a search says so.
- In a very long conversation, the messages sent while the page was reconnecting now appear on the minimap.
- Search everything no longer labels a message from another conversation, a VibeSpace notice or a compaction summary as «You».
- In a chat, a compaction summary, the marker of a turn you stopped and a scheduled wake-up prompt show as system notes, not as messages you typed.
- In the sidebar's Plugins, Background Work and Agents panels, names stay whole and buttons keep their words together, even at the narrowest sidebar.
- A checkbox in a dialog now sits at the left of its words, in the vault's paste dialog and the two publish dialogs too.
- In «Send a message on …», a recipient's name no longer breaks into one character per line.
- Pressing Install during the welcome tour now shows the install window instead of opening it behind the tour.
- When a file you are editing changes on disk, the editor shows «File changed on disk» in full, on a phone too.
- In the sidebar's System panel each memory figure stays whole on its own line, and a long account name in the Agents panel shows in full when you point at it.
- On Slack, a reply with files set to go in a thread and also show in the chat is now refused with its reason when proposed, not after you approve it.
- On Slack, an agent's reply that mentions someone by full name (@First Last) or by Slack member id now notifies that person instead of going out as plain text.
- When a file upload to Slack or Lark is retried, the send now ends within its time limit, and gives up at once when a retry cannot fit.
- After an agent browser's helper restarts, its open live view watches the browser again by itself instead of saying VibeSpace is not watching it.
- In a chat, a compaction summary, the marker of a stopped turn and a scheduled wake-up prompt show as system notes, not as messages you typed.
- In Chinese and Japanese, each row of a machine's group now says a command's exit code in your language, with the same word as the card and the group's head.
- Opening a conversation whose window waits on another desktop takes you to that window in every case, instead of opening a second copy of it.
- After switching desktops, keyboard commands act on a window you can see, never on one left behind on the other desktop.
- In the session list, History's «Show more» button and the empty rows of History and of a machine with no conversations now read in your language.
- With many agent browsers kept, the conversation list no longer pauses on their saved folders; a Resume or Forget whose folder does not answer says so.
- With many channel conversations, the Channels list and its counts no longer hold VibeSpace for seconds while the attention judge's settings are read.
- With a large mailbox connected, checking a small channel account no longer reads every other account's conversations, so VibeSpace stays responsive.
- With many agent groups, VibeSpace no longer stutters for several seconds right after it starts.
- VibeSpace no longer waits on a network or cloud folder when it looks for the programs desktop apps need.
- A Gmail account keeps working when the OAuth client it signed in with is replaced under the same name; a refusal for the wrong client now says so.
- An agent's channel watch keeps a number such as 4,995 as one keyword, and says when a keyword is so short it matches almost every message.
- A Lark picture in a reply is also looked for in the message it answers; one that still cannot be opened says why, and a recalled one says so.
- A page left open across an update now reloads into the new version by itself, even when the server takes long to start; it waits while you type.
- An Antigravity conversation now resumes on the account that holds it, and a resume asked on another account names that account.
- The browser list no longer checks every browser's command-line tool on each update; the CLI row says «checking…» until it has looked.
- A coordinator no longer renames or ends conversations its key is also granted to at «Only the conversations it opens»; widen the reach in the Vault if wanted.
- The Diagnostics badge no longer counts the browser's harmless «ResizeObserver loop» notice as an error.
- After the browser suspends the page, «caught up now» appears only when something actually arrived while it slept.
- An Antigravity helper agent's card now shows its result even when the result is written a moment after the helper finishes.
- In For you, a link that an agent ended with «…» at the end of a line is a link again, not plain words.
- Diagnostics no longer says Claude Code 2.1.322 is newer than VibeSpace's record table: the table now includes that version.
- The Remote panel no longer redraws for every command run on a machine: only that machine's last-run line changes, and a slow server keeps the list, with Retry.
- Reading back in a chat no longer jumps when the agent starts a new turn and the previous run of steps folds away.
- A row in a chat that opens another conversation no longer opens its neighbour when a new reply scrolls it under your pointer; press again once it stops.
- A chat's «waiting for you» strip and cards no longer count a message hidden by a chat setting (empty thinking, hook cards) as shown.
- Diagnostics → Main loop held names the code that made a slow file call or started a program, not VibeSpace's own measuring; short holds get a sample too.
- The Restart buttons in the Agent browser panel, its live view and For you now say why a restart was refused in your language, for every reason.
- A browser engine plugin that fails its check now shows its own error on its Custom kernel row, such as a path it may not use, instead of a protocol message.
- When a custom kernel's running browser answers otherwise than its plugin says, its Agent browser and Custom kernel rows say so; For you tells once per version.
- A locked conversation that you started with the 1M context keeps it after a resume or a model fallback, instead of silently dropping to the standard context.
- When the API stops taking the effort per turn, the conversation says so: changing the effort then costs a fresh prompt-cache write.
- Starting a conversation with your own --settings file no longer drops it silently: VibeSpace's own values step aside, and you are told which.
- A chat row that opens search results no longer just says a draft is awaiting your approval; it says where the draft waits.
- When you browse a profile a conversation also uses, a browser sign-in sheet shown only on its desktop now gets its banner and an Open in Desktop button.
- A passkey registration whose new key could not be saved no longer uses up your Allow once: the page can try again without asking you.
- In your own browsing window, a refused sign-in now says why: the request has closed, Chrome shows its own sheet, or the browser is not watched.
- When the browser answers late while an agent's download folder is being put back, a next download no longer lands in your own folder untold.
- If a browser never confirms that your download folder was put back after a conversation borrowed it, For you now says so, with a Restart button.
- A custom kernel's notice that it runs as standard Chrome now closes once it answers as the kernel again, and a stopped profile no longer shows the warning.
- When «Open the session list» from a window that lost its conversation finds hidden matches, the list says how many; archived ones get a «Show archived» button.
- A reopened conversation no longer shows VibeSpace's own «continue» as yours; in Codex, what you sent through VibeSpace is never filed as another session's.
- While the job list cannot be read, the Jobs panel and agents say so; once read whole, For you says nothing was lost — or that the file is gone.
- A one-time scheduled job's run leaves the list a day after it ran, like other finished jobs; it used to stay for good.

### Security
- A private plugin repository reached over ssh can pin its host's keys (Integrations → Plugin Git repository → Host keys); another key is refused.
- Once you hand the browser to an agent, a passkey registration of yours that you then refused is refused, never completed in the agent's place.
- When an engine plugin's probe fails, an agent is no longer told a file path on your machine.

## 2.369.409 — 2026-11-17

### Fixed
- On slow storage, VibeSpace no longer freezes while it saves what an agent was told, the LLM plugin's answers and spend, or a group's wakes and dispatches.
- A pool deciding where its conversations run no longer stalls the workspace: each decision reads an account's files once, not dozens of times.

## 2.369.408 — 2026-11-17

### Fixed
- When the agent opens a new tab, the browser window shows that tab, not the first one, and says so while its window is still appearing.

## 2.369.407 — 2026-11-17

### Added
- Diagnostics → Main loop held shows how long VibeSpace was held each day, by cause: today, yesterday and the last seven days.
- Diagnostics → Main loop held also shows the last 24 hours, hour by hour: held time, how busy VibeSpace was, what kept it busy and memory.

### Fixed
- On slow storage, saving a Channels account, its groups, aliases or outbox no longer freezes VibeSpace for seconds; your own changes still wait until saved.
- A machine's agent no longer refuses to start when a restart hands it the same process number as the agent before it (a killed container, a reboot).
- When a chat that used many helper browsers ends, VibeSpace stays responsive while it clears them; it could stop answering for minutes.
- On a Mac, finding a launched app's window no longer reads the app's start time hours off when the agent runs with its own time zone set.

## 2.369.406 — 2026-11-16

### Added
- While «Resume all» runs, a line shows «Resuming 12 of 68…» with Stop, and a conversation that cannot be resumed is named with its reason.

### Fixed
- With many channel conversations, VibeSpace no longer pauses for seconds when an agent starts a turn or lists its channels.
- After the pool moves a conversation, its usage readings land on the account it now runs on; the account it left no longer shows the other one's numbers.
- An account's Fable cap is read only from its own Fable requests, never from another model's request or one answered after a move.
- A usage reading that falls sharply right after the pool moved a conversation is held as unconfirmed: the account keeps its number until a reading confirms it.
- «Resume all» after a restart now resumes one conversation at a time, after the one before has started, so large conversations no longer overload the server.
- A Task Group's resume-all button now resumes its stopped conversations one at a time too.

## 2.369.405 — 2026-11-16

### Fixed
- Website logins now work from a chat that runs on an Antigravity account; filling from the vault was refused there as "config unavailable".

## 2.369.404 — 2026-11-15

### Changed
- Website logins: in a named browser profile, chats point to a field and the vault fills it or makes a signup password.
- Sign-in works on sites that send your password to their own sign-in address, such as login.example.com from www.example.com.
- Allowing a website login says plainly what it means: that chat can sign in as you there, and our fence stops accidental reads and wrong sites.
- The fence stops accidental reads only: if a site writes your password into its own address, or after Back or a VibeSpace restart, an agent may read it.

## 2.369.403 — 2026-11-15

### Changed
- A chat's deliverables are grouped by kind: designs, published pages, documents, images, services and other files; press a kind to see only it.

### Fixed
- In Chinese and Japanese, Customize mode and the Theme Editor are now shown in your language.
- In Chinese and Japanese, adding a machine, its key and its set-up are shown in your language, and the set-up says what it will install.
- The permission menu in a chat's status bar says what each mode does in your language and shows a mode that asks nothing in red.
- The dialog that offers to resume interrupted sessions no longer shows raw formatting marks.
- A conversation waiting for your permission is explained in your language in For you, and its title no longer shows backticks.
- A Claude login warning in For you is in your language, and system items there name their source in your language.
- The dialog for adding a machine has a Cancel button and its own button for picking a key file; a name already in use is said in your language.
- A setting's description no longer shows a raw {n} or ** marks.
- The model chip in a chat's status bar names the model as its menu does.
- A message's details show its author, why it stopped and its service tier as reported, each with its meaning in your language.
- A helper's status in a chat keeps its task's name instead of the command line tool's English activity line.
- Background Work shows a job's state, who may see it, how a run ended and what started it in your language.
- A conversation's card shows its board mark apart from its run status, in your language, and its resume settings say Default in your language.
- The vault's automation key history says in words what you did with a key.
- When a site blocks the agent's browser for a known reason, the reason is shown in your language.
- A group's latest line in the Channels list says what happened in your language.
- A channel account's push declaration says what each choice does, in your language, without the raw value.
- An app's default launch entry, the app search's warning and the default desktop names are shown in your language.
- Command mode's key hints and the session palette's prompt are in your language.
- The permission rules list names each settings layer and its state in your language.
- The browser limit chip says it counts browsers, and the theme names in layouts and settings are in your language.
- The code editor's unsaved and saved marks, tooltips and messages, and an email's From, To and Date labels, are in your language.
- The sidebar's «more» button and its manage bar's Clear and Done are in your language.
- Dates follow your language: in a list, a table or a tooltip, Chinese and Japanese show «2026/11/12 19:27», today «19:27», this year «11/12 19:27».
- Inside a sentence, Chinese and Japanese write a date in words, with the year, month and day characters, not slashes.
- A span of two times says its date once: «11/12 19:27–19:40».
- A duration inside a sentence is written in your language's units; short marks such as «3m» or «2h» are unchanged.
- Counts and costs are written the way your device's language writes numbers.
- The usage popup's reset times and countdowns, a message's time, job runs, file times and the vault's key history all use this format.
- When VibeSpace's time zone is not this device's, a time says which zone it is in.
- An email's date is shown in your format, and the layout history's Restore button matches its title.
- The sign-in page is in your language.
- The Settings sidebar and section titles keep their own capitals instead of shouting «HARNESS» and «CLAUDE».
- An agent CLI setting's note says when it applies; its technical detail shows on hover, or in full with advanced settings on.
- Built-in plugins' names and descriptions, and the voice input sheet's title, are in your language.
- Spending settings, the task group window and the diagnostics report use your language's words where English had stayed.
- The For you list's one-line preview drops a leading heading or quote mark and backticks; the detail still shows the text exactly as written.
- The theme's name in the ⚙ menu's Appearance row, the Theme Editor's base list and a terminal's theme list is shown in your language.
- A default desktop's name is shown in your language on the phone's desktop tabs, in the desktop switch's words and in the rename notice.
- The default model choice in Settings says Default in your language, and the OpenCode background service plugin has its name in your language.
- The Machines section's caption is no longer shown in capital letters.
- A time in the hour that repeats when daylight saving ends says its offset, so the two are told apart.
- The estimated cost under a chat was counted several times over in long conversations; it now shows the agent's own total, with thousands separators.
- A row's age in a chat's deliverables list is written like every other time on the page («1 h ago»); past a day it says «3 days ago» instead of the date.
- On a phone, a deliverable's details line wraps onto a second line instead of being cut off.

## 2.369.402 — 2026-11-14

### Added
- An account added by pasting its long-lived token asks for its subscription type: sign in once (recommended), or choose it yourself.
- You can change a long-lived token's subscription type at its row (⋯ → Subscription type…); a later sign-in replaces your choice and says so.
- A Windows machine with no usable ffmpeg gets «Get FFmpeg» on that line. It first says what is fetched and from where; the machine fetches it, no admin rights.
- A setting a machine needs from you now has its own button: a Mac's Sharing and Command Line Tools, Windows' Remote Desktop and Sound pages.
- Pairing a device now says what it will be used for and sets that up as it pairs; whatever it could not set up is said, and the pairing still works.

### Changed
- An account row names its plan by the plan's current name (Ultra, Max), and a row that never signed in no longer reads "logged in".
- The Artifacts list shows what was made for you first (published pages, hand-overs, running services); touched code folds away and every file names its folder.
- An agent downloading in your browser borrows your download folder only while its download needs it — at most 30 seconds if none starts.

### Fixed
- Messages queued behind a busy conversation now count toward the hourly and daily limits on unattended turns until they run, so queueing cannot pass them.
- When waiting messages hold such a limit, the For you notice names the conversations they wait behind and opens the first.
- An agent whose group messages have waited an hour behind another conversation's running turn is told once, in one note naming every such conversation.
- After four hours, For you shows one item that opens that conversation. It ends when the turn ends or the messages are handed over.
- opencode and Antigravity chats no longer offer a model lock that could not hold.
- When the AI provider refuses the model you pick, the model chip no longer switches to it; you are told once.
- Unlocking the model of a stopped Codex or Shell conversation now takes effect.
- Requests no longer go missing from the Usage window when VibeSpace stops reading conversation history midway because a folder stops answering.
- If a remote machine notices that sending its usage failed, the next collection sends those requests again instead of skipping them.
- A remote machine's usage too large for one collection now arrives over several collections instead of being lost.
- A picture Claude Code or Codex showed is drawn from the conversation's own record, so it still shows once its temporary file is gone, in old conversations too.
- A file you dropped into a chat whose folder is temporary is kept with the conversation, the chat says where, and a file of the same name is never replaced.
- Settings › Chat says which dropped files are kept, and removes the files of conversations that no longer exist when you ask.
- Installing xpra from xpra.org now checks that xpra.org's key file is exactly the known one before trusting it.
- Opening a machine's screen no longer stays black for 45 s: if direct UDP brings nothing back for 7 s it uses the device link and says which way it is on.
- When a Mac's screen is locked, its remote screen window now says so and carries on by itself once the Mac is unlocked, instead of staying black.
- The auto-continue chip says what it means («continues at 21:22», «Auto-continue: off»); a press opens a small panel first.
- Unticking «All subscriptions» in a pool brings back the members you picked, instead of ticking every account.
- The Ports panel no longer shows its forwards and its input box twice.
- Right-clicking a message from another agent opens its menu again.
- The hex viewer no longer shows «Load more»: scrolling loads the rest.
- Menus no longer grey out an option and hide the reason in a tooltip: an option you can't use says why on its row, and a heading is plain text.
- The billing account menu says what it is; an account you can't switch to says why on its row, with a «Manage agents…» button.
- «Rules & checks» runs its one available check directly when there is only one, instead of opening a menu with one row.
- An app's default-scale menu shows the current choice as a normal ✓ row, no longer greyed out, and links to the scale setting for every app.
- A right-click menu no longer runs off the screen: it moves up or scrolls inside, and its last items (Properties, Terminate, Delete) stay in view.
- A status-bar panel opened near a window's right edge keeps its width and moves left, instead of shrinking to a narrow strip.
- Creating a group: «Create» is no longer greyed; pressed too early, it says what is still missing above the buttons.
- A question card's «Submit» can be pressed before you answer; it then says «Pick an answer first» instead of being greyed.
- The new browser profile list no longer shows rows you cannot pick; one line says where a desktop window is shared instead.
- An integration with no cluster default no longer shows a greyed «Use cluster default» choice.
- Plugins: no greyed switch before a plugin is connected, and no greyed ⚙ on a plugin with nothing to set.
- The process list shows every row it received and says how many of the machine's processes that is, instead of a «show all» button.
- The System panel's vault line says «Set up the vault…» when there is no vault yet, not «View contents…».
- A job row's right-click menu has the row's own actions (Stop, Start, Remove), not only «Clear content…».
- «Download another build…» in the browser build dialog is a button.
- A channel app's setup lists its steps under «Before you start, check:».
- A machine's setup window shows its Log only once there is something in it.
- The file explorer's tools show their names beside their icons, Upload has its own icon, and tools that do not fit go into a ⋯ menu.
- The sessions filter is a funnel (with a count while it filters); the sort button says its order and opens a small menu.
- For-you rows' buttons are no longer faded, and each shows its name on hover or keyboard focus.
- On the phone, each row of the window list has a ⋯ that opens that window's menu.
- The auto-continue chip's tooltip no longer says «click to cancel»: a click opens its panel, where cancelling is a row.
- In the file explorer, a tool folded into ⋯ opens its menu beside the ⋯.
- The session list's search row fits a narrow sidebar: sort shows its icon there, and at the narrowest width sort and manage move into ⋯.
- Background Work's start button says what it does: «Run again» for a task that ran, «Start» for a service, «Resume» for a cron that is off.
- The sidebar's ▸ / ■ job buttons now carry their words as their names and tooltips.
- A storage connection's Edit dialog no longer shows its secrets: a sign-in token, a client secret, a key or a password.
- Since July the Edit form filled in saved secrets; as decided on 2026-11-13 it no longer does. The vault window shows the original once you confirm it's you.
- A saved secret says «Saved» with «Replace…», whose box starts empty; the sign-in says «Authorized» beside Re-authorize.
- A channel account's Edit and Re-authorize dialogs no longer show the account's own app secret either.
- Signing in again with the same app keeps the saved secret.
- A storage connection's saved parameter can be removed again («Remove»), and plain settings such as on/off switches and addresses show again.
- A storage connection's Edit dialog keeps a parameter VibeSpace does not know as a secret, and never shows an address carrying a password or a signature.
- After «Remove» on a saved parameter, «Undo» puts it back before you save.
- On a phone, an auto-continue that is off shows only its icon, so the Artifacts chip keeps its place in the bar.
- "Who can use it" no longer says each conversation gets its own tab on a browser where they all share every tab.

### Security
- In a browser on this computer, an agent can no longer clear all your cookies or cache, skip certificate checks or install web apps; it's told what to do.
- Where VibeSpace shares your browser with agents, an agent can no longer close your whole browser, see what you download or cancel your downloads.

## 2.369.401 — 2026-11-13

### Fixed
- The ages on the usage rings and on the account rows read m / h / d again in every language, and a ring's age no longer wraps or covers its label.
- The “Vault locked” mark stays on one line with its lock icon in a crowded toolbar row; a fixed-width space set in Customize now gives way first.

## 2.369.400 — 2026-11-13

### Changed
- The Agent browser knows Chrome 157's new commands.

### Fixed
- A question's reply options are shown whole at every window size, wrapping onto more lines instead of being cut off; «Reply:» is said once before them.
- Pressing a question in the strip above the message box opens it right there, with its details and every option; «Show it in the conversation» goes to it.
- A slow connection no longer keeps cutting a chat that is catching up, unless it is very slow and passes through a relay on VibeSpace's own computer.

### Security
- On a browser with Separate tabs, an agent can no longer send a browser command VibeSpace does not know yet; it is refused by name.

## 2.369.399 — 2026-11-13

### Changed
- The pairing command for a device is now three numbered steps: choose the system, copy the command, run it.
- In the pairing command, each thing a device may allow says in plain words what it lets VibeSpace do there.
- The pairing command is shown whole, its Copy button says when it copied, and each system's tab says only that system's facts.
- An HTML file opens showing its page first; one click on Source shows the code, and the file opens the way you last left it.
- A very large workbook opens faster: the preview shows its first 5000 rows and 50 sheets and says what it left out.

### Fixed
- A chat shows one connection notice, updated in place, and none if you only unlocked your phone.
- The «Set up once: install TightVNC Server» line of a Windows machine now has its Install button however you open it, and so does its virtual microphone.
- A stream no longer stops at an old ffmpeg on the machine's PATH when a working one is in VibeSpace's ffmpeg folder.
- Excel and Word files on a mounted drive open in the preview instead of an error, and a file VibeSpace still cannot read there says why and what to do.
- A message to a busy Antigravity or Codex conversation is no longer shown as read while it still waits, when someone else’s message joined the queue first.
- In a group, a member’s dropped copy now says it was dropped and to send it again, instead of saying the conversation ended.
- In Chinese and Japanese, an age in hours is now written in the interface's language, like minutes and days.
- The For-you item about unreadable job records now says what moving the kept file lets the clean-up remove.
- In Chinese and Japanese those items no longer carry English words or a UTC time: the moment is said on your own clock and the cause in your language.

## 2.369.398 — 2026-11-12

### Fixed
- The Agents list no longer shows a limit as read hours ago right after a refresh read it.
- A limit you marked as reset now says when you marked it, and that the next refresh confirms or corrects it.
- A limit's age mark shows minutes and days in the interface's units; in Chinese and Japanese a note waiting on a Claude Code check names ⚙ → Update VibeSpace….
- If a limit you mark as reset cannot be written to disk yet, VibeSpace now says so beside the mark.
- When VibeSpace runs from this computer's own disk, a project in a folder that shows a network folder or this disk now simply works; it is no longer refused.
- A scheduled background job no longer keeps the files of every run it ever made: runs its list no longer shows are deleted 14 days after they ended.
- A VibeSpace that kept years of such files clears them by itself, a little at a time, and cleaning up job logs never pauses VibeSpace on slow storage.
- With Show advanced settings on, Settings › Background Work › Clean up old job logs turns it off; if job records cannot be read, it waits and For you says why.
- A message sent with --wake to a busy conversation now says it waits for that turn; it shows as read only once a turn reads it.
- Such a message counts against your spend limit from the send; it is given back once VibeSpace knows it never ran, else it stays counted up to a day.
- A dropped copy of such a message says «not delivered».
- A reply sent from For you now reaches a running agent the way a typed message does, instead of waiting behind the turn while later messages went first.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.397 — 2026-11-12

### Added
- You can tell VibeSpace you reset an account, or one of its limits, on Anthropic’s site: it shows as reset until its next reading confirms it.

### Changed
- In the accounts list, a long-lived token that needs nothing from you is now a small clock icon, so the account's note has its line back.
- A long-lived token's last day is now said once on its row, not twice.
- A restart no longer updates VibeSpace by itself — to update, press ⚙ → Update VibeSpace….
- In the first minute after a start, while the usage history loads, a pool makes no automatic moves and usage shows the last readings without estimates.
- When a reading shows that Anthropic reset a limit early, VibeSpace takes it at once and tells you once.
- After you mark one model’s limit with «I reset this on Anthropic’s site», idle conversations may move away from that account.

### Fixed
- When a page goes away or crashes in the middle of a passkey sign-in, the passkey VibeSpace lent to the tab is taken back. Before, it could stay on the tab.
- If the browser ever keeps a passkey VibeSpace lent to a tab, VibeSpace now tells you which tab to close, and the notice goes once the passkey is gone.
- If a page does not take your Cancel of a passkey sign-in, VibeSpace now says it could not cancel it, instead of saying nothing is waiting.
- A passkey sign-in that a page starts right after you cancel one is no longer cancelled along with it.
- Relearning how fast each account uses its limits no longer pauses VibeSpace: it happens a little at a time.
- Opening the plugins panel no longer freezes VibeSpace for seconds while Tailscale's status is read; it shows the last known state, then the new one.
- A large Gmail folder no longer freezes VibeSpace for a moment every five minutes while it checks for new mail.
- When a Gmail folder cannot be read, its row now says the sync stopped and that it will try again, instead of showing it as synced.
- If an update stops partway, it puts back the files the update itself rewrote and says so, so the next update is not blocked; the code is not rolled back.
- VibeSpace no longer freezes for seconds after starting with a large usage history: it loads in the background while the usage window says loading.
- Archiving, starring or renaming many conversations in a row no longer reverts when the server is slow.
- A change the server has not taken yet stays on screen and goes again with your next change, or on its own while the page stays open.
- A change made while a page is still loading is saved too.
- When two devices change the same conversation, the later change stands; a laptop waking from sleep no longer puts back its old screen.
- A change made more than a week before it reaches the server is not kept, and the page says so where it shows something else because of it.
- Importing your settings is no longer undone by an older change that was still on its way.
- Refreshing usage no longer says the vault is locked after you unlocked it.
- Accounts that cannot refresh for the same reason get one message in your language, with the button that fixes it.
- A limit read more than half an hour before the others on the same account shows how old its reading is.
- Moving a pool’s conversations to an account it cannot use now says why, and what ends it.
- While VibeSpace is still learning how fast an account uses its limits, every pool decision reads the same numbers, so a waiting conversation is not held back.

## 2.369.396 — 2026-11-11

### Fixed
- The Diagnostics report now names what held a slow server for every hold, not only for the first 20 holds in an hour.
- Time a server spent waiting on a disk is shown on the code that waited, and a server that was busy is no longer reported as a disk that stopped answering.
- On slow or network storage the server no longer pauses for seconds while it saves its lists and usage data; those saves now run in the background.
- If the disk stops answering, repeated CPU captures no longer pile up stuck reads, and a capture cut off while saving no longer leaves a hidden file.
- VibeSpace stays responsive with hundreds of agent groups.
- Starring, renaming or changing a conversation's settings no longer freezes VibeSpace for a moment or redraws every agent group list.
- VibeSpace stays responsive while a remote machine sleeps or conversations stream: the usage estimates read only what is new.
- When nothing on the page changes, VibeSpace no longer keeps redrawing it, which took a share of the computer's time all day.
- Closing a window no longer freezes VibeSpace for about a second while the notice that its conversation keeps running finds its place.
- With a text box such as Report a problem focused, the page no longer slows down while the microphone beside it keeps checking where to stand.
- Problem reports include the page's long pauses and your last clicks and keys again after a Doc window was opened.

## 2.369.395 — 2026-11-11

### Fixed
- With VibeSpace installed in your home folder, its check of a new Claude Code no longer stops at once; held accounts rejoin the pool when it passes.
- If the check sees Claude Code read a file outside its own folder, For you names the file.

## 2.369.394 — 2026-11-11

### Fixed
- When the server was held while it also waited for a processor, the Diagnostics report still names the code that held it and says how long it waited.
- VibeSpace no longer slows down while it hides your vault's secrets in what agents write: it prepares them once each time the vault changes.

## 2.369.393 — 2026-11-11

### Added
- An agent can ask you for a two-step code: its card in For you has the fields of Vault ▸ Add ▸ Two-step code…, and the agent may suggest its name.
- Its tick lets that conversation read the current code while it runs — never the seed. After a restart, Vault ▸ Two-step codes ▸ Use for… gives it again.
- When the server stops answering for a second or more, the Diagnostics report says what held it: a VibeSpace function, the system or a wait for a processor.
- ⚙ System → Profile the server for 10 minutes shows in the Diagnostics report where the server's time goes, function by function.
- When VibeSpace is slow, Diagnostics can show which of its own code is using the processor.
- ⚙ System → Capture a CPU profile (20 s) shows it in the Diagnostics report; one is also taken by itself when the server is slow.

### Changed
- After a Claude Code update, accounts with a long-lived token pause for about five minutes while VibeSpace checks the new version, then continue.
- No VibeSpace update is needed for that check, and a chat waiting on those accounts continues by itself when it passes.
- While it runs, the pool's notice says what is being checked, instead of a reset date days away.
- If the check cannot run or finds a difference, For you says why and offers Check again.
- In VibeSpace's Docker images the check does not run yet; there, those accounts wait for a VibeSpace release, as before.

### Fixed
- A newer Claude Code's records no longer say "not registered … until the next release"; Diagnostics lists them quietly.
- On a phone, a conversation waiting for you now shows on the Desktops button, the window list and the Desktops list, and stops once you answer on any device.

## 2.369.392 — 2026-11-11

### Fixed
- VibeSpace no longer freezes for seconds every half minute while it estimates how much of each account's limits is left.

## 2.369.391 — 2026-11-10

### Changed
- Settings → Integrations says what a company app's settings leave out and which file your admin writes it in.
- Antigravity chats list the models Antigravity reports for that account, asked when you open the list (at most every 6 hours) or by "Refresh from Antigravity".

### Fixed
- After you cancel a passkey sign-in, the passkey VibeSpace lent to that tab is always taken back. Before, it could stay on the tab.
- Connecting Gmail or Lark under a company app no longer ends at the sign-in page's address error: the dialog first says to paste the last page's address back.
- After you press Connect, the account dialog always has a way on: open the sign-in again, cancel it in one press, or try the other address.
- A company Slack app that cannot bring your sign-in back says so before Slack opens and points you to making your own app.

## 2.369.390 — 2026-11-10

### Added
- Antigravity chats can pick Gemini 4 Carbon (medium, high or low), and the low level of Gemini 4 Argon and Gemini 3.8 Flash.
- On a phone, the chat's + menu has a Take photo row that opens the camera; the other rows now read Photos, File and Folder.
- An agent can ask you for a website login: its card in For you has the fields of Vault ▸ Add ▸ Website login…, with the site fixed by the ask.
- What you type is saved as a website login only that site is ever filled with. The card's first line names the site; a non-Latin address shows both spellings.
- The card's tick lets that conversation sign in with it until you remove it in Vault ▸ Web logins ▸ Use for…; «Two-step code…» adds its code there.
- After a Claude Code update, its new models are in a chat's model list, 1M form included, priced at Claude Code's own rates — no VibeSpace update needed.
- The price editor in Usage shows where each price comes from: VibeSpace's table, your Claude Code, or you.

### Changed
- An agent no longer mistakes another conversation's scheduled reminder for its own: it is told only of its own background jobs and ones it subscribed to.
- When another conversation's background job fails, an agent sees one line saying it is not its own; looking up that job shows whose words it reads.
- A phone's window list, and the desktop's window lists, show each conversation with the icon of what runs it: Claude Code, Codex, OpenCode or Antigravity.
- The model list says what each alias means on your Claude Code, for example "fable · Fable 5.2 · 1M".

### Fixed
- In a conversation locked to a model, the model in the status bar no longer turns amber or names an older model when you scroll up; it shows the one answering.
- Locking, unlocking or changing the locked model on one device now shows at once on your other open devices.
- A vault request card's words now show links as the rest of For you does, and say when a secret inside a link is hidden.
- Haiku 5.5 and Sonnet 5.5 usage is priced at their own rates (Haiku 5.5 was shown at ten times its price).
- Group messages, Task Group updates and job or status notices now count as seen only once the agent's turn has really received them.
- A turn that began while VibeSpace was too busy, or that you stopped, used to lose them; now the next turn brings them, marked "sent again".
- An agent waiting for a reply that has arrived but not reached it yet is told "1 reply waiting" the next time it uses vibespace-msg.

## 2.369.389 — 2026-11-10

### Fixed
- A link that ends in a letter such as a Japanese repetition mark is now linked whole; its last character used to be left outside the link.
- A For-you item with a very long run of dashes or punctuation no longer makes the list stall while it is drawn.

## 2.369.388 — 2026-11-09

### Fixed
- A message you send while Claude works is shown where Claude read it; one stopped before Claude read it sits below the stop and goes with your next message.
- In a chat, the ⤓ on a card's file downloads it instead of copying a link, and the file's name opens it.
- An agent message held back by the wake limit now goes out by itself when the wait ends, so an unattended chain no longer stalls until you type.
- In Channels, a group's unread count now counts only messages, never lines such as a rename or a new member.
- A sign-in link an agent sends you stays whole and opens; only a real secret inside a link is hidden, and such a link says so instead of looking clickable.

## 2.369.387 — 2026-11-09

### Added
- Fable 5.2 is in a chat's model list; on Claude Code 2.1.319, pick "Fable 5.2 [1m]" to get its full context.

### Fixed
- Fable 5.2 usage is priced at its own rates instead of Fable 5's, so its cost is no longer overstated.
- Accounts with a long-lived token are back in the pool after Claude Code updated to 2.1.321.
- With Claude Code 2.1.321, chats show no red "New fields on a known record" cards for its records: VibeSpace now knows that version.

## 2.369.386 — 2026-11-07

### Changed
- On a phone, tapping + now opens a menu: its first row, Agent session, opens the New Session dialog, and Files is in it.

### Fixed
- A chat row where the agent replied, then searched, opens the search results again. Pressing a message gone from the Outbox clears the previous one's mark.
- A phone's top bar shows the conversation's name first: if space is short, Desktops, Usage and Settings fold into ⋯ and For-you badges merge.

## 2.369.385 — 2026-11-07

### Fixed
- Accounts with a long-lived token are back in the pool on Claude Code 2.1.319, and the chat warns you when a full disk costs part of a conversation.

## 2.369.384 — 2026-11-06

### Fixed
- Pressing a message named in a chat opens that chat's Outbox, waiting ones first, its card marked; the Channels chip's rows now show each one's state.

## 2.369.383 — 2026-11-06

### Changed
- When your company updates its custom browser kernel, VibeSpace updates it within a few minutes, with no restart.
- A browser that is already open keeps its kernel; the next browser you start uses the new one.

### Fixed
- In the usage pies, an account without a 5-hour limit shows its weekly limit and its model cap (e.g. Fable) side by side, instead of a single pie.
- On a phone, a row in Manage agents shows at most three buttons and puts the rest under More actions (…), so it no longer runs off the screen.

## 2.369.382 — 2026-11-05

### Added
- A conversation's chat has an Outbox chip beside Artifacts: how many proposals it drafted and how many wait for you; a click shows only those in the Outbox.
- Each proposal in the Outbox says whether you edited it or the agent replaced it ("replaced" opens the newer one); right-click a conversation for its Outbox.
- With the Tailscale plugin running, a browser here opens a machine on your tailnet by its name (like https://nas:8006/) — no IP address, no proxy to set.
- Tailscale's settings have «Reach tailnet hosts from browsers» (on by default); a browser with its own proxy keeps it.

### Changed
- If a tailnet machine can't be reached, the browser says why: Tailscale off or signed out, not your device, the port refused, or an untrusted certificate.

### Fixed
- The Outbox no longer opens blank when you open it again after closing it.
- Choosing «Resume all» on your phone after the server restarts no longer loses your desktops' window positions; each conversation reopens where it was.
- A desktop you have not opened since the page loaded shows in its preview how many windows it holds, even those without a place yet.
- If a save would lose window positions, the server keeps them and the page tells you once.

## 2.369.381 — 2026-11-05

### Fixed
- Opening a conversation right after clicking another desktop now keeps you on that conversation instead of moving you away a moment later.
- Going to a desktop no longer sends you back a second later while a conversation listed there is still loading on another desktop.
- A conversation you just opened is no longer kept in front of its tab group once you leave that desktop, however you leave it.
- The window list no longer lists a conversation twice, and choosing a window there that cannot be shown now says why.
- Files sent to Slack or Lark are retried a few times when the upload hits a brief error on their side (such as a 504), instead of ending up partly sent.

## 2.369.380 — 2026-11-04

### Changed
- In the desktop previews, a waiting window blinks in its own colour (green blinks green, red blinks red); the blink itself is unchanged.
- The chat's message list shows only what you said; lines from VibeSpace, other conversations and Background Work fold into one row you can open.

## 2.369.379 — 2026-11-04

### Fixed
- A desktop that listed a conversation already open on another desktop no longer floods the screen with warnings; a copy no page shows is cleaned up once.
- A copy that another tab or device is showing keeps its place in its tab group, even while that device sleeps or is offline, or after the conversation stops.
- Changes to a tab group that holds such a copy are saved and never undone, and closing the copy on one device closes it on every device.
- Opening a conversation whose window is on another desktop switches there and brings its own tab to the front, even right after a switch or on a double-click.
- Opening a conversation whose window is already on the desktop you are on brings it to the front at once, even while its tab group is still opening.
- A conversation you open stays the tab in front until its tab group finishes opening or you click elsewhere, even if another device changes that desktop.
- If a conversation you open cannot be shown, a message says why, instead of nothing happening.

## 2.369.378 — 2026-11-04

### Added
- Manage agents shows where each of your agent CLIs was found, and by which shell.

### Changed
- VibeSpace now finds your agent CLIs the way your own shell does — nvm, Homebrew, bun or any other install.
- A Claude Code installed with the installer’s alias (~/.claude/local/claude) is found and run.

### Fixed
- A CLI your shell cannot find is said at once, with where it looked, instead of a conversation that dies in silence.

## 2.369.377 — 2026-11-04

### Fixed
- Lists in sub-agent reports, VibeSpace notices, the away recap and your own messages are indented inside the card instead of sitting on its left edge.
- Numbered lists past 9 keep their numbers inside the text, and Markdown in file previews and Background Work indents its lists too.

## 2.369.376 — 2026-11-03

### Changed
- The cache-warmth colours are four distinct hues (green, blue, amber, red), and expired marks turn a quiet grey.
- Cache warmth now reads each response's own cache facts and says what it projects; after you compact a conversation it resets until the next request.
- CloakBrowser is no longer built in: it installs as a plugin (⚙ → Plugins → Install plugin…), and your CloakBrowser profiles, seeds and site list move to it.
- A CloakBrowser that was running when you updated is closed; its logins stay in its profile, and it starts again once its plugin is installed.
- One For-you notice tells you, once, what moved and where the plugin installs.

### Removed
- The CloakBrowser install buttons (Manage agents, New profile…, the browser-switch dialog); a site's refusal card says why no switch is offered.

## 2.369.375 — 2026-11-03

### Fixed
- A browser profile on the custom kernel opens again: a launch switch its plugin passes that the sign-in road cannot carry is dropped and noted, not refused.

## 2.369.374 — 2026-11-03

### Added
- Turn on Settings → Window → Prompt-cache warmth on conversation boxes to see how long each conversation's cache has left and which ones are about to go cold.

### Fixed
- The pool no longer moves a conversation whose prompt cache is still warm: a subscription conversation keeps its cache an hour, 5 minutes on usage credits.
- On a phone, the “waiting for you” strip is one line until you tap it, its time left still counting; a tap opens the whole request, and the head folds it again.
- Restore a previous layout… opens at once and says it is loading; pressing Restore says «Restoring…» until the page reloads, and a failed read says so.

## 2.369.373 — 2026-11-02

### Added
- A vault secret now has a description: the agent that asks for it writes one, later changes wait for your approval, and agents see it in their list.

### Fixed
- The “waiting for you” strip reads top-down: who asks for what, the command, then the answers; the 1-hour explanation moved into the button's hint and details.

## 2.369.372 — 2026-11-02

### Added
- A browser engine plugin can ask VibeSpace to let its browser reach only the sites you list; the list is a row under the plugin's own settings.
- A browser engine plugin can point at a browser program you installed yourself; VibeSpace checks the file and measures its version before it runs it.
- An engine plugin cannot choose the program it runs or change its browser's proxy, and its launch may carry only browser switches.
- Only you can set the program an engine plugin runs; an agent's token cannot set, change or remove it.
- Report a problem now records mouse-wheel scrolls, which pointer pressed, and how a chat moved just after you open folded tool calls or press ↓.

### Fixed
- When an Antigravity conversation hits its usage limit, its account's usage shows that limit and its reset at once, then reads the exact numbers itself.

## 2.369.371 — 2026-11-02

### Changed
- A plugin installed from Git or a folder now has an “Update…” button on its row; one installed from an uploaded file says how to replace it.

### Fixed
- A browser that runs a custom engine plugin now starts, and the engine's own launch settings reach it whole.

## 2.369.370 — 2026-11-01

### Fixed
- A grant you narrowed with “except …” keeps its exceptions when you save its dialog for another reason; removing one is shown before you save.
- An exception left from an earlier grant now shows under the picker, with ✕ to remove it.
- A machine's «Who can use it» saves again when a list names a conversation that is not running.
- Saving a «Who can use it» list this version cannot read repairs it, and the grants history names what it removed.
- In an automation key's «Grant to…», exclusions apply per grant: saving without changes changes nothing, and the dialog says which grant leaves someone out.
- The dialog that asks you to enable a plugin with extra powers now shows its explanation and the list of powers at a readable size, with the right spacing.

## 2.369.369 — 2026-11-01

### Fixed
- A form that opens just as the window grows from phone size to desktop size opens in its own window at once, and no form moves while you are clicking it.

## 2.369.368 — 2026-10-31

### Fixed
- «Install plugin…» now sees the Plugin Git credential you saved in Integrations, so a private repository can be chosen; before, it always read «not set».

## 2.369.367 — 2026-10-31

### Added
- An agent can ask once for the standing permission you would set on the Vault row; a script whose destination VibeSpace cannot see can be allowed for good.
- An older «Always» for a whole cloud domain now covers only the cloud tool it was given for; one VibeSpace cannot place is marked on its Vault row.
- Each host and command a conversation may use a secret for now keeps its own time limit; a new «Always» adds to the others and never ends them.
- A card's «Always» or Allow says on the card when it would change a time limit you already gave; a card that changed before you answered is shown again, marked.
- In «Who may use it…», a host you add under «As each has it now» takes the grant's earliest time limit, and the dialog shows every end before you save.
- Where VibeSpace cannot see where a program sends a secret, you can now allow the conversation for one hour; each use shows a notice, nothing goes to For you.
- A 1-hour approval can be taken back on its own in the Vault window, and a conversation you excluded from a secret is never offered one.
- A conversation you excluded from a secret stays excluded when a 1-hour approval ends or its last grant is taken back; the hour leaves nothing else behind.
- «Who may use it» keeps the conversations you excluded unless you remove one there, saves only what you changed, and still saves after a 1-hour approval ends.
- Saving «Who may use it» keeps a Task Group as it was, removes an ended 1-hour approval as it says, and tells you when only the members were saved.
- An urgent request, or one an agent or a person waits on, flashes its window and shows a countdown card by For you that opens it; others only update the count.

### Changed
- When Anthropic lifts an account's 5-hour limit, the usage popup says so on its row and the pool stops counting a window that no longer exists.
- An account whose limit has reset since its last reading now shows as reset, marked unconfirmed, instead of its old percentage.
- A new conversation is placed on such an account, or on one never read, so its first turn confirms the reset.
- An account that has not been read yet now says so where its usage would be, instead of showing nothing.
- The live view’s “Hand back and continue…” is now “Hand back with a note…”; its dialog says nothing is sent now and how to have the agent continue right away.
- In your own browsing, a passkey kept in VibeSpace is offered only when you start a sign-in, never in a site's autofill suggestions.
- On a passkey registration card, Not now also takes back an earlier unused Allow once for the same site and conversation, and that card says so.
- What a conversation waits on you for now sits in a fixed strip above the message box, not in the chat; tap the question to go to where it was asked.
- That strip shows what an answer decides on (where a command sends, what it warns about); its buttons wrap to fit a narrow window, never past its edge.

### Fixed
- Across a daylight-saving change a scheduled job runs once, at the right local time — one started in the hour that repeats no longer runs every 30 seconds.
- A scheduled job set for a time that does not exist on the day clocks go forward now runs once right after the jump instead of skipping that day.
- A tool call you stop while it is running now says it was stopped while it ran and may have run in part, instead of reading as refused.
- When you browse a browser yourself, its Desktop view takes your clicks and keys on your own window, so Chrome's windows like a passkey prompt can be answered.
- Conversation links from a background read that a command left running no longer land on a later, unrelated step.
- Conversation links from a command that checks for new messages in a shell arithmetic test, or reads them in a cleanup step it sets, now stay with that command.
- A command whose shell text cannot be fully read, such as a zsh glob pattern or a value run a second time, keeps the conversation links it may have caused.
- When a page waits for a passkey, in your own browsing or the agent's live view, the window now says so and tells you how to answer it.
- Jumping to a search result is no longer undone when the latest messages from an earlier ↓ or send finish loading.

## 2.369.366 — 2026-10-31

### Added
- Antigravity conversations now appear in the session list with their title and last-used time, so one with no window left can still be resumed on its account.

### Fixed
- A conversation whose process died while the server was down now comes back as a stopped conversation you can resume, instead of disappearing.

## 2.369.365 — 2026-10-30

### Added
- A background job can now use a key its agent saved in your vault: handed over at each start, never in its logs or command line; a locked vault makes it wait.

### Changed
- A vault command card now also shows a long working folder, program path or secret reference whole under Technical details.

### Fixed
- While public URLs are down because the relay keeps dropping the connection, For you says why; publishing tries once first, and no longer asks about DNS.
- A Mac screen that waits while Hub automation asks you (VibeSpace sending the Mac its screen helper) no longer closes after 30 s; it opens once you allow it.
- vibespace chat on the machine shows a conversation's messages in order, keeps Chinese and other non-Latin text intact, and never repeats what you just typed.
- Editing or removing a rule no longer discards held messages for conversations the agent is still woken for by its account or another rule.
- When a rule edit leaves out only some conversations of a held-messages card, only theirs are dropped; the card stays open and says how many.
- Deliver on held messages now counts only what it sent; anything it could not send stays on the card, to deliver again or discard.
- A restart in the middle of Deliver on held messages now reopens the same card with what was not sent, instead of a second card beside it.
- A stopped job now counts as cut short only a process killed without its time to stop, not one that got the stop signal while time was left.
- After Claude Code updated to 2.1.314, the accounts you sign in with a long-lived token are back in the pool.
- Stopped sessions' windows stay as tiles you can resume; one that cannot reopen says why and how to get the window back, and one desktop can be restored alone.

### Removed
- Background jobs no longer read secrets from a plain file (nothing used it) — a job's secret comes from the vault.

## 2.369.364 — 2026-10-30

### Fixed
- Stopping a job sends each of its processes the stop signal once, even if Stop is pressed twice or the job is already ending, so cleanup is never cut off.
- On a cluster, a job whose program detaches into its own session now gets the stop signal and can finish cleanly, instead of being killed after 10 s.
- On a busy cluster, starting a service whose leftovers can't all be checked no longer freezes VibeSpace for 10 s; it is refused at once and says what to do.
- A parked service whose leftovers can't all be checked now says so right away, not only when it is started again.
- A stopped job's card and history now say when some of its processes got less than the full time to stop, as its log already did.
- A job stopped just as it ends can no longer send the stop signal to an unrelated process that has since taken over its process ID.
- A restart with the vault locked no longer makes VibeSpace forget its relay token; public URLs come back when you unlock it.

### Security
- Vault sign-in on standard Chrome is paused until it's fixed; the agent asks you through the Vault or to take over, and the custom browser kernel still signs in.

## 2.369.363 — 2026-10-29

### Added
- A vault entry can now say who may use it and for which hosts — those runs stop asking each time; «Always» on a run card is such a grant.
- A pasted password works for the asking conversation for 8 hours — only in commands to the hosts it named, and only where VibeSpace can read the destination.
- An optional policy judge (off by default) can approve a vault use that fits rules you write for the entry; anything else still asks you.
- A grant works only while the entry's «Usable by agent runs» is on; turning it off pauses each grant, and approving one conversation won't resume the others.
- A grant for a whole domain (like *.example.com) stays tied to the one tool that first used it.
- VibeSpace checks where a command really connects against what you granted, so a crafted address can't slip a value to a host you did not allow.
- A run approval you don't answer in time no longer disappears: for a day it stays as a card you can still allow once or deny.
- A wake request now shows its Approve / Deny card in the chat that asked for it, too; one click decides. Only your click counts, never a typed «approve».
- A decided request says who and when, on its card and in For you: «approved by you · 09:41».
- An unanswered wake request expires after 7 days; its card says «expires in 7 d», and the agent can ask again.
- A vault command an agent wants to run and an action on a paired machine show their card in the chat that asked, like a paste request.
- A vault command card now reads in your language: who runs which program with which secret, the command in its own box, and where it sends what it reads first.
- A card that waits for your answer only briefly shows the time it has left, counting down, and turns amber in its last 15 seconds.
- Background jobs now run under a memory limit: 4 GB by default, changed in Settings, in a job's properties or with --memory 8G.
- A job that goes past its limit stops and says so: “stopped: used more than 4 GB”; its card shows the limit and how this computer enforces it.
- When the hub is down, vibespace ls / attach / chat on the machine itself lists your sessions, shows a terminal session's screen and talks to a chat session.
- On standard Chrome, the agent signs in with the logins kept in your vault — one-step, multi-step and two-step — without ever seeing a password.
- An automation key can be granted to All agents — every conversation of this VibeSpace, the ones started later included — with the exceptions you choose.

### Changed
- Opening a conversation from For you takes you to where the agent asked, with its card open there; an old question with no place left waits at the end.
- A run approval card now lays out what runs, which stored secret it uses, where it is sent and why, instead of one long paragraph.
- A job out of memory twice in a row waits for you instead of restarting blindly, so on a cluster it no longer takes the whole instance down again and again.
- On a computer or cluster with its own memory limit, a job's limit stays below it, and its card says when it was lowered.
- Stopping a background job now ends everything it started. On a cluster, a task's detached process is only named; one that also clears its environment is unseen.
- A job's properties keep the memory limit you set and show the one in force beside it.
- A finished background task's leftover processes are stopped and its card says so; on a cluster, one that detaches itself is only named. A stopped job gets 10 s.
- A background service's leftover processes keep running until it stops or starts again, including the restart after a VibeSpace update.
- If VibeSpace can't prove a service's last run has ended, it won't start a second copy beside it; For you says how to check, and stopping it ends the wait.
- Dialogs you fill in no longer cover the screen: installing a plugin, a credential or a rename opens a small window, and the chat still takes your typing.
- Click another window and the form steps behind it; the taskbar brings it back with what you typed. Confirmations that need your decision stay as they were.
- A message sent while a Claude conversation works now reaches it at its next tool call, as in the CLI; to hold it for the turn's end or edit it, use Alt+Enter.
- VibeSpace now checks the Mac screen helper's signature before installing it; a signed helper comes with the Team ID.

### Fixed
- Your own presses of Hand over now, Wake now and Hand back are no longer refused by, or counted against, the limit on turns nobody typed.
- A refused hand-over now names the account, its limit and the local time it frees up, with a button to Settings → Spending.
- A number you type in Settings is saved when you press Enter or leave the field, never half-typed; its row says «Not saved yet», «Saving…», then «Saved».
- The Spending notice in For you says what was held and where, in your language and time zone, and «now» once the next turn is free.
- A turn held because an account is signed out now points to the Usage window instead of the spending limits.
- An agent's browser proposal you approve now reaches it at once even when the turn limit is used up.
- A Spending notice also says which turns are still in flight and when paid overage was last reported; Copy includes every producer.
- A background reminder made with --notify-user now really puts a copy in your For you when it fires; before, the option was lost and only the agent was woken.
- Reminders made with --notify-user before this update did not keep the option: recreate them (vibespace-job show prints notifyUser=false for those).
- A job's details now say when the job tells you in For you, and what else reaches you for that kind of job; vibespace-job show says whether it tells you.
- A secret in a job's message or name is hidden in For you, the Jobs panel, Ports, Artifacts and the agent browser; a refused copy shows as not delivered, not ✓.
- When another agent can see your background job, a secret in its name is hidden from it too — any kind of key, even one followed by - or _ or in a long name.
- Background jobs' items in For you are now in Chinese and Japanese too.
- The end of a chat no longer fills with old questions: only the newest one whose place is off screen waits there; «waiting for you · N» lists them all.
- The Vault window shows a newly stored entry at once, without closing it, and its search finds it by name, host or the conversation that asked.
- When turning on one more vault entry for agent runs would pass the limit, the oldest turns off and For you tells you which — not a silent switch-off.
- A run's output is shown in full again: only the secret values it used are hidden, the tool's own fields are kept, and nothing is cut off.
- A password that is only digits is hidden like any other secret, whether it sits in a settings line or a connection string.
- A run approval card names the site a command's own configuration file would reach, even when a setting inside the file carries it.
- A run approval card reads a web address the way the command's tool does, so a crafted address cannot show one site while the command reaches another.
- With sign-in off, a script or an agent's token could approve a channel request by calling its route; now only a click on this page decides one.
- Two wake requests with the same words are two cards again, and asking again after a Deny is a new card; the denied one keeps its line.
- A wake request offers only Approve and Deny: Mark done, Dismiss and Mark all seen no longer close it unanswered, and a decision is final.
- With sign-in off, an agent's token could also give itself a wake through the Notify settings; that now takes your click on this page too.
- Mark done on an access request in For you said «done» while the request stayed open; it now offers only Hide, which decides nothing.
- Vault asks and machine actions end only with their own buttons now, never Mark done or Dismiss, and say «allowed by you · 09:41».
- Approve or Deny on a wake request after its 7 days says when it expired and that the agent can ask again, instead of an error.
- Access requests closed with Mark done before this update come back to For you while they are still open.
- An agent's request for a stored secret ends only with Allow once, For 8 hours or Deny, and says «allowed by you for 8 h · 09:41».
- Editing a rule that notifies an agent through the account's access no longer deletes that notification.
- A rule digest for an agent with access through the account now arrives instead of waiting for ever.
- A stored-secret request answered before this update reads «allowed», as it never recorded Allow once or For 8 hours.
- An agent removing its own notification that had stopped firing now deletes it; it no longer fires again when you give the agent access back.
- Messages held for an agent for more than a day are no longer sent on their own after a restart; For you asks you to deliver or discard them.
- A digest of held messages now says since when they were held, not «in the last 60 min».
- A stored-secret approval shows when it ended or that you revoked it, instead of «allowed for 8 hours» for ever.
- An agent's list of its notifications shows the ones that stopped firing, marked as such.
- A vault command card nobody answered in time no longer disappears; it stays in place and says it timed out and that the agent's command was refused.
- A vault command longer than 2,000 characters gets its card again; the card shows its start and keeps the whole command under Technical details.
- An expired vault command card you answer now closes and says what you chose, and it no longer offers «Always», which an expired card cannot take.
- Held messages are counted exactly: Discard drops what the card says, and new messages no longer push held ones into the next digest.
- Every held-messages decision gets its card, even with many at once, so none are discarded unseen.
- Countdowns follow the server's clock, so a device whose clock is off no longer hides the Allow and Deny buttons too early.
- VibeSpace starts quickly again on an instance with many channel conversations.
- With sign-in off, adding an agent to an account no longer needs your click when it cannot turn a stopped wake back on.
- A vault command too long to keep whole now says so and points to its run record, instead of claiming the whole command is under Technical details.
- Removing a rule, or the access it relied on, now closes its held-messages card and says how many were discarded.
- Held messages for an agent that has only stopped now wait for it; Deliver says it is not running and keeps them.
- Editing a rule so it no longer covers a conversation now closes that conversation's held-messages card and says how many were discarded.
- A vault command card now shows a long environment value or secret name whole under Technical details, and says why a near-identical rerun asks again.
- Requests you closed with Mark done or Dismiss before the decision buttons read «done» or «dismissed» again, not «outcome unknown».
- A card whose details were too large to keep now says so above its text.
- If For you cannot read its saved list at start, it sets the file aside instead of overwriting it, says where, and brings back held-messages cards.
- On a server too old to send its time, a countdown says it follows this device's clock.
- A vault command card says a secret is «tied to no host» instead of showing «?».
- Saving access that turns stopped wakes back on now says how many it turned on, instead of «nobody is woken».
- In Japanese, a request you denied now says that you denied it.
- Lark re-authorize: once you finish signing in in another browser, the dialog completes at once instead of waiting for the next read.
- «Sign in without the N extra permissions» shows only where Lark can really refuse; permissions already granted no longer count.
- Your Lark sign-in no longer expires when VibeSpace stalls on a slow disk or network drive; if a sign-in does expire, the notice says why.
- Locking the vault while Lark renews your sign-in or fetches messages no longer signs you out of Lark or makes the account wait after you unlock.
- Closing Re-authorize while it says «Preparing authorization…» no longer opens the sign-in page afterwards.
- After a re-authorize, «Sign-in expired» turns into «Signed in — verifying» in every open tab; if the new sign-in is refused too, it says why.
- The usage ledger no longer writes the same batch of events twice.
- A paired machine's usage harvest no longer waits for your approval; the hub remembers how far it got.
- Each background task that keeps being refused gets one notice in For you that says where to allow it; it closes once allowed or after a week without asks.
- A usage ledger file out of shape is said; only that machine's usage for that month waits (up to 64 MiB) until it is back in shape, and failed cleanup is said.
- Your answer to one task's or conversation's request in For you no longer lets another one's through, and a Deny stays until you allow it.
- The update removes the repeated rows from old usage ledger files once; the totals do not change.
- The memory notice names the process holding the memory, its command line, and whether it came from outside the container.
- While the usage ledger is still loading after a start, no estimate, learned rate or automatic pool switch is made from the part loaded so far.
- If the folder that keeps held usage cannot be read, one notice in For you says so; other months are still recorded, and it closes once the folder can be read.
- If one machine's held usage files cannot be read, one notice names each file its month waits on, updates as they are fixed, and closes once they can be read.
- A held usage file with a line VibeSpace never writes, or a dropped-events list the disk refuses, is set aside so its month goes on; one notice names each one.
- Held usage events are no longer dropped while their month starts being recorded again.
- Held usage events dropped past the limit are counted in a notice in For you, also after a restart, and are never shown as zero.
- In Install plugin…, Cancel and Install now match every other dialog's buttons, Install stands out, and the Git-only rows show only for a Git source.
- While you drive an agent's browser, a form you open (a vault paste, a sign-in, the Browser switcher) takes your typing and Escape, never the agent's page.
- Escape in a form you have typed into asks before it drops your words.
- A running Claude sign-in asks «Cancel the sign-in?» on Escape, and the update progress no longer closes on Escape.
- Opening a form that is already open brings it back with what you typed, instead of a blank copy.
- A form no longer stays stuck over the screen after a confirmation closes, or after the window goes from phone width back to desktop.
- A form that opens while you are typing in the chat waits behind it.
- New background job… has its Create button again, and the Agents window asks before closing over unsaved instructions.
- Rotating a webhook token twice, or making a new pairing code, shows the new one instead of the one that no longer works.
- While you drive an agent's browser, picking a suggestion or a menu item in a form keeps your typing in the form.
- The folder button in New Session opens its picker on top, even when a remote machine is slow to list its folders.
- Opening another storage or machine form no longer closes a machine's set-up while it runs.
- A published page's dialog shows its link and buttons again; if the page cannot be re-checked it says so and keeps your Unpublish.
- On a phone, a dialog's buttons stay above the on-screen keyboard.
- The vault's password dialogs and a machine's sign-in no longer block the chat.
- When a window of the same kind has unsaved changes, opening another one asks first; Discard opens the one you asked for, with its content.
- On a phone, the Design window's Comment and Artboards sheets sit right on top of the keyboard with their header in view.
- A second search, .deb file, helper request or folder to share now opens its own dialog instead of bringing back the first one.
- Asking for another app on a machine no longer closes the window of an install that is still running.
- In a Task Group's Context table, the folder picker keeps working when the group changes on another screen, and says so if its row is removed.
- A form with unsaved changes comes to the front when it has to ask first, so you can answer.
- Change build…, reopened after a download, now waits behind the window you moved to.
- In a document, Link on a second link while the first one's form is open opens that link's own form, and Apply changes the link you asked about.
- On iPhones with iOS 17 or earlier, the Design window's Comment sheet stays above the keyboard.
- In a Task Group's Context table, «+ Add a path…» is empty with its hint again after an add, and the rows show their folders as they are now.
- In a Task Group's Context table, «+ Add a path…» keeps its suggestion list open while you use it, and a path you deleted from it no longer comes back.
- A message you send while a Claude reply runs stays in the chat after the server restarts, with its label and its pictures; it used to disappear.
- When Claude runs a message it was holding as a turn of its own, the chat shows the turn running and its Stop button.
- If Claude could not read a picture you sent, the chat now shows its note beside the picture.
- After a restart, messages Claude ran together are shown once each, and its notes about pictures no longer appear as yours.
- A message waiting while a stopped Claude turn settles says so with a countdown, and a note says when it is sent.
- Pressing Stop again while a stopped turn settles no longer loses the message the first Stop kept.
- Alt+Enter in the expanded editor, or with Enter set to a new line, types a new line.
- After a restart, the status bar no longer counts the Claude CLI's own request records as new record kinds.
- Conversation links in a chat now sit on the command that read them; links no shown command made sit on that turn's VibeSpace line, never on an unrelated step.
- A folded command that updates the status and then searches the channels now shows its search part.
- With many conversation links a folded line shows only those that fit legibly plus «+N more», which lists them one per row instead of squeezing them.
- A diagram with a hostile label no longer files a security notice in For you on newer Chrome, and a notice an earlier version filed for it is closed.
- Grant to… no longer says Saved when only the reach changed — it asks whom to grant the key to first; removing a grant or editing its exceptions still saves.

### Security
- With sign-in off, an agent could widen a wake you approved by editing its rule or filter; changing what a wake reacts to now takes your click.
- With sign-in off, an agent could turn a wake back on or edit a rule that wakes it through the account; that now takes your click.
- With sign-in off, a script or an automation key could re-enable a webhook path that wakes an agent or add a caller; that now takes your click.
- With sign-in off, granting an account or adding a rule that would turn a stopped wake back on now takes your click, and your own change says which it turned on.
- A webhook pairing code not made on your page no longer completes once the path wakes an agent; make a new code on the page.
- A refusal that tells an agent a wake depends on a conversation now shows that conversation's title as one plain line.
- A refused webhook pairing no longer tells the other side the names of your agents, conversations or rules.
- An agent's list of its notifications no longer names conversations it cannot read.
- With sign-in off, an agent could turn a stopped group wake back on by adding an extra field when editing the account's access; that now takes your click.
- A webhook pairing is now refused if a wake was turned on for its path while the pairing was completing.

## 2.369.362 — 2026-10-29

### Fixed
- You can now approve a reaction an agent proposes, or its taking back of a message you sent — until now these cards refused Approve with a wrong tip to reload.

## 2.369.361 — 2026-10-29

### Fixed
- A Claude CLI update no longer quietly drops accounts from a pool: an unmeasured CLI version is explained in For you, and those accounts keep their logins.
- A pool's notice now names every member and what holds it back; it blames your spending limits only when they are what holds the others.
- Auto-resume no longer misses the second an account's usage limit resets.
- Re-check no longer probes an account with no login in its folder; a token-only account says it refreshes when a conversation uses it.
- Re-check refreshes an account with no login in its folder through your machine's own login of the same account, when there is one.
- The For-you note about an unmeasured Claude CLI stays dismissed, keeps its account count current, and survives an unreadable CLI version.
- Pool notices stay short (a few accounts of each kind and how many more) and say when a locked vault or a vendor refusal holds an account.
- Auto-resume never continues into an account its fresh check found spent, even when several conversations wait for the same reset.
- When a pool's notice has to shorten its list, For you keeps the full list: every account and what holds it back.
- Dismissing, reopening or clearing the unmeasured-CLI note in For you is kept; Re-check is yours alone (an agent's token is refused).
- When the account pool moves a conversation past a usage limit, the agent is told the limit’s “resets at …” was one account’s, not when it may continue.

## 2.369.360 — 2026-10-27

### Added
- On a phone you can reorder desktops (a long press: Move up, Move down); an open desktop list follows your other screens, and a step it can’t take says why.
- Vault → Add… → Two-step code… saves an authenticator code from its otpauth link or its seed, showing the current code to compare before you save it.
- The Website login dialog's two-step field lists the two-step codes your vault keeps.
- What a conversation asks of you — a question, an approval, a secret to paste — is also a card in that chat; answer it there or in For you.
- The chat's status bar says «waiting for you · N» and names what waits; click it to go to the newest card. Answered anywhere, a card stays as one line.
- When several things wait in one chat, only the newest card is open and the others fold to one line each; tap or click one to open it.
- The custom browser kernel can ship in its plugin's private repository: it downloads with the Plugin Git credential, which goes only to that repository.

### Fixed
- On a phone, when going back out of VibeSpace is slow, a tap on the page while you wait keeps you there instead of throwing you onto an older VibeSpace page.
- While you wait, scrolling the page or pressing a mouse's back button no longer counts as a tap.
- VibeSpace no longer reports a slow exit when only the pages you went back to were slow.
- A two-step code's row fits the Vault window: its Use for… and Delete buttons no longer run off the right edge.
- An Allow or Approve pressed right after you scrolled no longer says it "moved under the pointer"; it counts once it has been still for a moment.
- Suggestions to renew two stored keys that read the same are two items again; the second no longer replaced the first.
- After Claude Code updates itself to 2.1.312, chats no longer show a red unknown-event card for its records: VibeSpace now knows that version.

## 2.369.359 — 2026-10-26

### Fixed
- Installing a plugin from a Git repository and switching plugins on or off work again: the form went out in the wrong format and was read as empty.
- An automation key can open a conversation in a folder on a mounted drive again: since 2.369.350 every such folder read as missing.

## 2.369.358 — 2026-10-26

### Added
- A browser engine plugin can now be the agent browser: Change build… shows its Custom kernel card with the version, and says so when its kernel is missing.
- Settings → Agent browser → Default browser engine picks what new agent browsers run; a cluster can preset it, and the row says when it did.
- On the custom browser kernel every page prompt (a dialog, a file picker, a sign-in, a permission, a print) is a VibeSpace card the agent or you answer.
- On the custom browser kernel a website's passkey sign-in is answered with the passkey VibeSpace keeps for you, after your confirmation.
- On the custom browser kernel the agent signs in with the logins you keep in the vault, never seeing a password; accounts it registers are saved for you.
- Plugins can be installed from a private Git repository with a credential kept in the vault; the custom browser kernel is downloaded once and checksum-checked.
- The Custom kernel card says when this computer's Node is too old to unpack it (22.15 or later) and when the cluster names a kernel address that is not https.

### Changed
- For you counts every question waiting for you and never says “Nothing waiting on you” while one is open; a foldable’s inner screen has it on the side bar.
- A conversation in the list shows one line, “needs you · N” and its newest question; tap it to answer in the For-you window instead of in the list.
- Choices an agent writes as “A …; B …” or “yes / no” become buttons (a numbered plan stays text), and the For-you window shows the words exactly as written.
- On a touch screen For you is easier to hit: 16 px questions, Reply · Open · Mark done · Dismiss buttons with their words, a full-width detail row.
- On a phone, For you opens its first-screen page; each item folds to its question: tap it to open it in place, or tap Chat to go to its conversation.
- On a small screen every window stays reachable from the taskbar: its buttons stay readable, a scrolling «+N» list holds the rest, the wheel scrolls them.
- Many desktops on a small screen fold into one «Work 2/8» button whose list switches, adds, renames, deletes and reorders them and takes a dropped window.
- A narrow chat window keeps its status bar on one line (⋯ shows the rest), and a short one keeps more of its height for the messages.
- Mouse targets — window buttons, status chips, the ✕ of a note or a dialog — are at least 24 px, and the window buttons stand further apart.
- A new window no longer opens over the title bars of the windows already open, and Settings says at its foot that every change saves as you make it.

### Fixed
- ✓ and ✕ on a For-you item show Undo for a few seconds; tapping an item in the tray opens it in place instead of leaving the tray.
- Reloading a phone keeps the window you had open instead of jumping to For you; the For-you badge and the first row in ☰ bring the page back.
- A window dragged onto the taskbar or resized past the top is no longer lost under a bar; its taskbar button or window-list row brings such a window back.
- A window's right-click menu near the bottom of a small screen opens inside the screen, so Move and Minimize can be clicked.
- In a long chat the scrollbar no longer jumps as you scroll up: messages above the screen keep their height instead of shrinking to nothing until you reach them.
- The Open in editor and Fork buttons no longer cover the last words of a message's first line.
- A note no longer covers an open menu or the message box; the Desktop list closes when you click into a web view, and its note is a whole sentence.
- On a narrow toolbar the VibeSpace name is shown whole or not at all, never cut to «Vibe…».
- In New Session the Agent | Terminal switch and the backend buttons are at least 24 px tall with any font; with DejaVu Sans they were 22 px.
- On a phone the back button no longer reloads VibeSpace after the browser put the tab to sleep or VibeSpace was opened again in the same tab.
- If a back press ever reloads the page again, VibeSpace captures what happened for the admin by itself and tells you.
- A tab that still runs an older version after its one automatic reload now says so instead of staying silent.

## 2.369.357 — 2026-10-25

### Added
- On a phone and on a foldable's inner screen you can now switch desktops: the Desktops button on the top bar or the side bar lists them all.
- On a foldable's inner screen held sideways, the ☰ that hides the conversation list now sits at the conversation's top left; a reload keeps your choice.
- On a computer, the window list in the taskbar now also shows the windows on your other desktops; pick one to go to its desktop.

## 2.369.356 — 2026-10-25

### Fixed
- On a foldable’s inner screen you can switch desktops again: tap the conversation’s title for the switcher’s desktop tabs; ☰ hides the list in landscape too.

## 2.369.355 — 2026-10-25

### Added
- On a foldable's inner screen the conversation list stays beside the open conversation, with a side bar for its actions, Task Groups, Files and Channels.
- Half-folded like a book, the list and the conversation each take one half; like a laptop, the conversation's bar moves down to the message box.

### Changed
- Closing the window of a conversation that is still running now says it keeps running, and the window menu’s Close no longer looks like Terminate session.
- The note about a program that started listening on a port now says so in plain words and shows the icon of the button that forwards it.

### Fixed
- Pressing ✕ on the window of a browser a conversation is using now closes only that view — Chrome keeps running and no “press ✕ again” note appears.
- A browser you stop from its window stays stopped: the conversations using it are told, and the Desktop list says their next command starts it again.
- Folding or unfolding a foldable phone now switches to the phone or desktop layout cleanly: no leftover sidebar strip, no chat cut off at the left edge.
- A fold keeps what you were doing: the conversation on screen and the message you were typing stay as they were.
- On a touch screen, opening or restoring a conversation no longer pops up the keyboard; tap the message box when you want to type.
- A draft saved on another device no longer replaces what you are typing in the input box — what you send is what you typed.
- On a phone, the New Session footer shows its whole reason, such as “Choose a folder first”, and every value chip, wrapping them instead of cutting them off.
- On a phone, notes appear above the message box or under an open dialog’s title instead of covering them, and their ✕ is easier to tap.
- A message you send with line breaks keeps them in the chat.
- The model menu in a chat’s status bar now fits on the screen and scrolls, so Effort and the model lock can always be reached.
- In New Session, a machine you pick right after the dialog opens now stays picked when the list of machines finishes loading.

## 2.369.354 — 2026-10-25

### Changed
- When you close an app window that no agent is using, the note now says so and that pressing ✕ again within 5 seconds stops the app.
- In a Claude conversation, a message you send while it is working now waits in the queue above the input box, where you can edit, reorder or remove it.
- A Codex message that had just started when you pressed Stop now comes back into the input box too, and the note says so — no need to type it again.

### Fixed
- Pressing Stop in a Claude conversation now really stops it: nothing you queued runs afterwards, and what you typed comes back into the input box.
- Opening or closing a group of tool cards while the agent works no longer stops the chat from following the newest messages.
- Resuming an Antigravity conversation keeps the permission mode it ran in, such as “Never ask”, instead of falling back to the default, and a line says so.
- The permission mode chip of a long Antigravity conversation opens its list of modes again instead of an empty menu.
- An Antigravity card for a skipped tool names the tool, not “required”, and no such card appears when nothing was skipped.
- Steering or stopping an Antigravity turn no longer leaves an “Antigravity: interrupted” error behind.

## 2.369.353 — 2026-10-24

### Changed
- Pressing Stop still drops the messages queued behind the running turn, but what you typed now comes back into the input box, in every open window.
- A note says how many came back; attached images are named, not restored, and a message Stop caught before the agent received it comes back too.
- Typing when you press Stop is safe: your words stay where they are and the returned messages go in front of them.
- The one message to send again is a Codex queued message that had already started — it reads “That message is no longer queued — it already ran.”
- Archiving a conversation takes it out of its Task Groups' member lists.
- An agent in a busy Task Group is told first what is addressed to it, and hears which conversations posted what it was not shown, not only the newest lines.

### Fixed
- Adding an Activity line or a status no longer re-sends every Task Group to every tab and phone; only the change travels and only the windows it concerns redraw.
- An agent's turn no longer waits on a slow network folder in its Task Group's Context table; a folder that answers late is told on the next turn.
- When an agent's Task Group update has to be shortened, the oldest activity is left out now, never the newest.
- A message sent with “wake” to an Antigravity conversation now reaches it at once, as with Claude or Codex; while it is busy, the message runs right after.
- When a running conversation cannot be woken, the answer now says it is running and why (an older Antigravity session needs a restart), not “no live inbox”.

## 2.369.352 — 2026-10-24

### Fixed
- Files and pictures an Antigravity assistant made earlier sit where they were made in the conversation, not all piled up at the bottom when you reopen it.
- A Codex conversation with a long compressed transcript no longer vanishes from the list on a newer Node.js: its head is read as far as it goes.
- A long Antigravity conversation's history no longer stops a few hundred messages back: you can scroll up to its very first message.
- You can paste or attach a picture in an Antigravity chat and Antigravity reads it; a message that is only a picture is sent too.
- In an Antigravity chat, ⚡ on a queued message runs it next: the running turn stops (what it did stays) and your message goes first.
- Stop in an Antigravity chat now says how many of your queued messages it cleared.

## 2.369.351 — 2026-10-24

### Added
- On a phone your files are one tap away: the folder button beside ☰ in the top bar opens the file manager as a full page.
- The For you page on a phone ends with a Files card — home, the last folder you used, your folders with files and your mounts; a tap opens one.
- On a phone the file manager has finger-sized rows, a path you can tap and scroll sideways, and ‹ to go back to For you.
- “New session here” at the top of a folder on a phone starts a session in the folder you are looking at.
- A Mermaid flowchart or sequence diagram in an agent's reply now draws as a diagram, with Diagram | Source, Copy and Enlarge above it.
- The same diagrams draw in the editor's Markdown preview and in the file viewer; nothing is fetched from the internet to draw them.
- A diagram that cannot be drawn shows its source with the line that went wrong marked, never a blank.

### Changed
- New Session puts your Task Groups right under the session name, above the folder, so the folder suggestions come from the groups you pick.
- New Session has one Agent | Terminal switch at the top: Terminal opens a plain shell; running an agent in its own terminal screen is a tick in More options.
- The right side of New Session shows what the session may use and reads your Task Groups from the left; rows that said nothing are gone.
- On a phone, New Session fills the screen with the switch and Create always in reach, and what the session may use folds into one line per kind.
- VibeSpace answers its first requests sooner after a restart; nothing else changes.

### Fixed
- In New Session, the folder a Task Group fills in now follows your group choice until you type one yourself, and says which group it came from.
- The folders suggested from the session name now show under the folder field as you type the name, each marked New when it does not exist yet.
- A folder name typed in the file manager's path bar now opens that folder inside the one you are looking at.
- OpenCode and Antigravity CLI show their icons in the backend filter and everywhere backends are listed — their icon files held a comment browsers refuse.
- The Session Properties window scrolls again and keeps its margins; it had lost both when the Task Group window got its tabs in 2.369.346.
- Opening an artboard enlarged in the Design window now shows the whole board with a margin around it, like the canvas preview.
- A phone or tablet screen design no longer loses its bottom rows there; only a long page that scrolls is still shown at full width.
- A file an assistant only summarised (an Antigravity read) no longer shows an arrow that opens nothing.

## 2.369.350 — 2026-10-24

### Added
- A new setting, Settings → Session → «Never let the server wait on a storage mount», is on from the start; turn it off only if a refusal blocks you.

### Fixed
- A slow or stuck storage mount (a NAS, OneDrive, any rclone or SMB folder) can no longer freeze the whole VibeSpace server: it never waits on one.
- When a file operation does hold the server, the journal and a For you item name the operation, its path and the folder, beside the programs using that folder.
- A Task Group whose Context folders sit on a storage mount is read in the background, so a slow mount no longer stalls every prompt.
- Conversations, the WebDAV share and the file browser's copy progress on a storage mount no longer make the server wait on that mount.

## 2.369.349 — 2026-10-23

### Added
- When an assistant proposes a reply or new message in Channels, its approval card now also appears in that chat, at the step that proposed it: approve it there.
- Later that step says what became of the proposal — sent and when, rejected by you, or expired — so a chat you read afterwards still tells you.
- When an assistant needs you in its browser, the Agent browser window now lists every such request at the top, under Waiting for you, however many tasks run.
- From there you take over (its live view opens with the controls yours), mark it done, or reply in one line; handing back tells the assistant.
- For you shows the same request; the window's title and the Browser icon count what is waiting, and the live view shows what the assistant asked.

### Changed
- On a machine with a display, the live view of an assistant's browser now shows the browser's own window, its sign-in sheets and file windows included.
- When you take over, you type and click in that window itself; the assistant waits, and is told by name when such a sheet is open.
- Channels no longer shows a standing paragraph of install steps under an account: one short line says the state, ⓘ opens the details, Got it puts it away.
- A line suggesting a re-authorization now says what it adds and that the account keeps working; for Lark, the next group of permissions and how many are left.
- The steps to turn on Lark's real-time push are on its setup card in ⚙ → Integrations and in the Diagnostics report, not on the account row.
- Re-authorizing Lark now asks for every permission the app has enabled in one go: one press walks you through the consent pages Lark requires, in the same tab.
- What you grant on each page stays even if you stop midway; Channels shows which page you are on, and how many permissions are left once you stop.
- The Lark sign-in no longer offers a useless retry without extra permissions; it shows only when the app's permission list could not be read, and says why.

### Fixed
- When a page asks for an HTTP sign-in, the live view now says so under its bar.

## 2.369.348 — 2026-10-23

### Changed
- On a company deployment, the sign-in relay address lives with the other company presets: a change reaches every running VibeSpace within a minute, no restart.

### Fixed
- When a connected mail or chat account's sign-in stops working, Channels in the left bar turns red and names it, and For you shows it at the top.
- Under that account in Channels a red line says the sign-in expired, why and since when, with a Reconnect button; it stays until the account works again.
- A Lark account signed in again on another VibeSpace is now shown this way at once, instead of after many failed refreshes.
- The page you land on after signing in to Google or Lark shows your address as you typed it and speaks one language: yours.
- When that sign-in did not finish, the page says why: cancelled, replaced by a newer sign-in, too slow, or started before VibeSpace restarted.

## 2.369.347 — 2026-10-23

### Fixed
- A chat you started in this window stays at the bottom when you press the down arrow and keeps following new messages — the newest ones, not the first.
- Scrolling up at the start of a chat says “No earlier messages” once instead of trying to load history it does not have.
- When one page of a shared Agent browser profile stops answering, its other pages and conversations keep working, and that page is named as not answering.
- A VibeSpace update no longer leaves a browser nobody can reach: each conversation's next command finds its browser and its tab again.

## 2.369.346 — 2026-10-23

### Added
- Connecting Google, Lark or Slack with your own app: VibeSpace now shows which kind of app to create and the exact addresses to register, each with Copy.
- You see it in Integrations & keys and in the Connect dialog before you sign in, with the place in the vendor's console and what its error means.
- Gmail can sign in at a fixed address, so a Google "Web application" client works on the VibeSpace machine too; pick the client type on the account.
- An assistant can ask you for a password or key with a paste box in For you; what you paste goes straight into the vault, and it is told only that it is there.
- The Vault window's Add… menu has Other key or password…, for a password, an API key or any secret VibeSpace has no card for.
- Everywhere you type a folder, VibeSpace suggests the right ones: your Task Groups' folders, one for the session name you typed, and recent ones with counts.
- A few letters found anywhere in a path find the folder (like "ir q3"), and a relative path works, against your Task Group's folder first, then your home.
- The folder button next to the field opens a picker that shows your folders with the files inside them; you can make a new folder there.
- A folder that does not exist yet asks before it is made, and leaving the field keeps what you typed, or says why it is not used.
- On another machine, the suggestions are that machine's: your Task Groups' folders found there, its recent folders with counts and its drives.

### Changed
- On a company deployment, a problem report an assistant filed is now marked handled by the maintainers with the version that fixed it, and the assistant is told.
- Agent browser profiles, automation keys, Channels, machines and windows now use the same "Who can use it" picker; your existing settings carry over unchanged.
- After you pick a Task Group or All agents, an "Except" row lets you leave out some of its members; they lose access there at once.
- The New Session window has two columns — how it runs on the left, what it may use on the right — and rarely used rows fold, their values still shown.
- A session can join several Task Groups at once: pick them on the New Session window, in the order you want.
- On the New Session window you tick which of your connected accounts the session may use; only the browser profiles open to its Task Groups are listed.
- For Claude and Codex the New Session window lets you choose the tools the session may use: Claude's own tool switches, Codex's sandbox and approval.
- A Task Group's settings now open with its standing instructions — the one home of its rules, told word for word to every conversation in it.
- Its Context table lists the group's folders and files, each with a note and how much the assistant is told about it.
- The four choices: the note only, file names, file names plus key files like CLAUDE.md and README.md, or everything.
- A preview shows exactly what a new conversation of the group receives; a row too big to fit says what it was cut to.
- A path you type takes effect when you leave the box; one that doesn't exist keeps your text and says it wasn't applied.
- A group can take in the rows another group shares, read-only unless that group allows changes.
- Backlog, activity and members are now tabs of the Task Group window.

### Fixed
- An assistant's bookkeeping command can no longer hang for half an hour: it waits a bounded time, then says what it waited for.
- Logging progress answers at once even when the shared folder is slow; the folder's copy catches up by itself.
- A conversation opened into a Task Group — from New Session, an automation key or an agent — now shows in that group everywhere, with its count.
- A Task Group's folder now also counts for conversations started in that folder itself, and a folder written as "folder/**" includes its subfolders.
- When an assistant asks to use one of your browser logins, For you shows “Let this conversation use …”: one press shares it and tells the assistant.
- A one-click answer in For you now reads “Reply: …” — it only sends those words, so it never looks like it grants or does something.
- Before refreshing the usage limits of one or every account, the question now says in plain words what happens: a free check, like typing /usage.
- A Gmail draft you never sent no longer shows at the top of its thread as if it had been sent; it shows as a draft at the end, and a deleted draft is not shown.
- On a new workspace, the first chat no longer starts in VibeSpace's own install folder; it starts in the folder with your files.
- Choosing a paired machine that cannot be reached no longer stops VibeSpace; the folder field says the machine is unreachable and you can go on.

## 2.369.345 — 2026-10-23

### Added
- When the Claude sign-in card or the long-lived token dialog cannot read the sign-in screen, it shows that screen itself, with the code box below it.
- A switch on the sign-in card and the token dialog shows the sign-in screen itself at any time, and back.

### Changed
- In the tour, Advanced: sign in from a terminal now shows the card's own sign-in as its screen instead of starting a second one.
- The first Claude account you sign in to on the card becomes your default when you had none, and the card says so.

### Fixed
- The Claude sign-in card now shows the sign-in link; it could read only an older sign-in screen and waited ten minutes with nothing.
- Pressing Sign in with Claude again while it is starting no longer adds another account; the button waits instead.
- A Claude chat's "not logged in" message is the sign-in card again, and typing /login opens that card instead of "isn't available".
- A link in a sign-in terminal opens in a new tab without a warning.
- The tour's Log in to Claude Code terminal keeps answering your keys after the page was asleep or reconnected.

## 2.369.344 — 2026-10-22

### Changed
- The welcome now says in plain words what VibeSpace is for, with three things you could ask; theme and language are in Settings instead of the first screen.
- Your first chat starts in the folder that holds your files: the tour and New Session offer your folders, the one with files first, like "work (23 files)".
- New Session no longer fills in the folder of your previous session; pick a folder, the last one you used, or type one.
- For your first week, the left bar shows each icon's name under it, until you have used every one; at its narrowest, the sidebar widens to make room for them.

### Fixed
- On a cloud VibeSpace, connecting Lark or Gmail now comes back to VibeSpace by itself after you sign in, and the sign-in tab closes itself.
- The Connect form now picks your company's Lark app with its own brand (Lark or Feishu) instead of always Feishu.
- When the assistant needs your Lark or Gmail and none is connected, its chat shows a Connect button that opens the sign-in.
- The box for pasting the sign-in page's address is now a folded last resort that says when you need it and what to tell your admin.
- A Lark or Gmail app no longer lists one address per VibeSpace: one relay page finishes every sign-in.
- A company's Lark, Slack or Gmail app signs in only through the fleet's own relay page; the public relay page is offered only for an app you made yourself.
- A VibeSpace you reach over Tailscale gets its sign-ins back by itself instead of showing a code to paste.
- The second password is asked only when you first store a credential, not on your first visit or at every sign-in; Later waits three days.
- After you sign in with a password, the tour no longer says single sign-on is set up; a workspace that already has a sign-in skips that step.
- A chat's window is named after your first message instead of "Session 3".
- The sign-in terminal no longer shows up as a session you never made.
- When git has no name and email yet, your assistant's commits use the ones from your Claude sign-in.
- Signing in to Claude now happens on a card — one button opens the sign-in page and you paste the code back; no terminal, theme picker or trust prompt.
- A Claude chat’s “not logged in” message is now that sign-in card; once you’re signed in, one press re-sends the message you were waiting on.
- The welcome tour signs you in on the same card and no longer lets you skip that step in silence when nothing is connected yet.
- A link in a terminal now opens in a new tab, instead of a browser warning that the link could be dangerous.
- “Send my message again” sends only the message that was still waiting for an answer — never one already answered or an older one.
- Closing the sign-in card stops that sign-in right away.
- A sign-in that fails never shows the code you pasted.
- Trying the sign-in again after it failed adds no extra “Subscription” account.
- Your chat no longer fills with red "Unknown event" or "New fields" cards after Claude Code updates; one quiet note in the status bar opens Diagnostics.
- When the assistant waits for your OK, the line above the message box says in plain words what it wants to do, and a click shows you the request.
- A permission request says what it does in plain words, such as "install python-docx · read 3 files", with the command one click away.
- From the third request in a chat, you can let the assistant work in that folder without asking each time.
- PageUp and PageDown move the chat, also from the message box, and move a dialog's list after you click in it.
- A document the assistant is still writing says "Waiting for the file…" and opens by itself once the file is saved.
- The cost in the status bar says what it is and whether it is billed, such as "This chat ≈ $0.24 · included in your subscription".

## 2.369.343 — 2026-10-22

### Added
- For you's notices have Mark all read (Undo for 5 seconds), and a notice you read in the For you window is marked read by itself.

### Fixed
- The Outbox window scrolls: a long list stays inside the window, and the message waiting for your approval is reachable at any window height.
- In the Outbox, Awaiting now shows only what waits for you, and first; API calls that already ran or were refused are under All.
- Outbox API rows say who did what, like "Odd jobs · upload a file to a folder", repeats as one row ×3; ids, HTTP status and sizes are in Technical details.
- Voice input no longer suggests words Dropline would skip: words already in your dictionary are left out, and a skipped word is not suggested again for 30 days.
- A folder set to add words automatically now covers its subfolders and asks nothing there; words over the hourly limit are sent later by themselves.
- When Dropline skips a word, the result says why: it already writes the word right, or the dictionary refused it.
- On Chrome 156, an agent's message or a markdown file with an inline event handler no longer files a page security notice in For you: the sanitizer removed it.
- The Vault window opens with one wait instead of two and says it is reading; unlocking, setting the second password and Show all say what they wait on.
- Reporting a problem no longer freezes VibeSpace for seconds while it copies the scene, and a stalled server now says in its log what held it.
- An Antigravity "Read" card now names the file it read and its size, instead of a bare "1 line".
- An Antigravity command card now shows the command, and the file its long output was saved to is a link you can open.
- Every subagent an Antigravity chat starts in one step now gets its own card, not only the first.
- A subagent the parent stopped now shows as stopped with its last progress, instead of looking like it is still running or simply never answered.

## 2.369.342 — 2026-10-22

### Added
- VibeSpace now keeps its own Node runtime: when a Node security release is out, the next update installs the fixed version and restarts on it.
- No container rebuild or machine reinstall is needed for that; the Diagnostics report says which Node runs and whether it is below the fixed version.

### Fixed
- An Antigravity chat's status bar now shows the context used of the model's window, the cache hit rate, the token total, the model and the last turn's time.
- An Antigravity chat's Artifacts chip now lists the files the agent wrote.
- A status-bar fact that a chat's agent does not report now says "not reported" instead of showing nothing.
- The device installer now provides Node 22.23.4, the 2026-10-21 security release, and each machine's card shows which Node its agent runs and flags an older one.
- An account with only a long-lived token has its usage checked through it on a measured claude CLI; otherwise its row says why, and a failed check says why.
- With Claude Code 2.1.308, chats show no red "New fields on a known record" cards for its records: VibeSpace now knows that version.
- On Claude Code 2.1.308, a pool can use a member that has only its long-lived token, as it can on 2.1.307.
- When Claude Code updates to a version VibeSpace does not know yet, Diagnostics and Manage agents say so; Draft the record table saves it for the next release.
- A session's browser window keeps its side-by-side button when it is a tab grouped with its session or a narrow window, instead of losing it.
- In app and browser windows, letters and symbols arrive exactly as you typed them, also with Caps Lock and Shift together on a Mac and on non-US layouts.

## 2.369.341 — 2026-10-21

### Added
- The desktop stream plays the machine's sound once you press Sound; on a Mac it uses the picture's Screen & System Audio Recording permission, granted once more.
- An Antigravity conversation shows a card for each subagent it starts: its role, the task it was given, how long it ran and its answer.
- A subagent's card opens the subagent's own timeline, and the files it wrote show under Artifacts.
- The links Antigravity writes to its subagents open that subagent; a link to one it never started says so.

### Fixed
- File links an agent writes as file:// URLs, as Antigravity does, now copy and open like any path; a relative path starting with a Chinese folder name links too.
- Starting a subagent in an Antigravity conversation no longer leaves a row spinning for good.
- In Antigravity chats, a message that starts with a file path, as every message with an attachment does, is sent; only Antigravity's own commands are held back.
- Subagents an Antigravity conversation started before this update now show their cards and timelines too.
- A desktop no longer loses its windows when a phone or another tab wakes up and saves before its chats reconnect, or when a page cannot reopen a window.
- Restore a previous layout now holds: a phone or tab that slept through the restore can no longer write its older copy over it.
- With Claude Code 2.1.307, chats no longer show red "New fields on a known record" cards for the records that version added: VibeSpace now knows them.
- On Claude Code 2.1.307, a pool can use a member that has only its long-lived token, as it can on 2.1.306.
- A chat that reaches a usage limit no longer shows a red "New fields on a known record" card for the extra details of that limit.

## 2.369.340 — 2026-10-21

### Fixed
- With Claude Code 2.1.306, chats no longer show red "New fields on a known record" cards for the records that version added: VibeSpace now knows them.
- On Claude Code 2.1.306, a pool can use a member that has only its long-lived token, as it can on 2.1.296.
- Leaving the desktop alone — screen off, lock screen, window covered — no longer files an automatic freeze incident; only a freeze you could feel is captured.
- If you moved the For-you button, the Vault locked chip now sits beside it, and at start the unlock dialog, the lock strip and the ⚙ mark show again.
- Filling the second password from your browser's saved passwords no longer causes an error on the page.
- A job that a VibeSpace older than 2.369.331 starts mid-update no longer reads its settings from the command line: it does not start, and its log says why.

## 2.369.339 — 2026-10-21

### Added
- The desktop stream has a microphone: your voice reaches the machine's apps through a virtual microphone you install once, or plays on its speakers until then.

### Fixed
- A desktop stream no longer stays black after your browser let VibeSpace use the microphone, on a computer with several network adapters (Wi-Fi, VPN, Docker).
- A desktop stream that does not connect within 15 seconds now says so while it tries again, instead of only saying it is connecting until the VNC picture shows.
- A plain reply right after your own message in a chat, a voice note too, is no longer mistaken for an answer to an agent's earlier message.
- Re-pairing a machine retires its older installs for the same VibeSpace: their launch items are set aside, not deleted, and their agents are stopped.
- The "a second VibeSpace agent keeps dialing in with an old token" notice names the live install and gives the exact commands that stop the others.
- With the microphone on, the stream's strip says when the machine has no ffmpeg to play your voice, and where to put it.

## 2.369.338 — 2026-10-21

### Fixed
- A conversation's effort menu lists only the levels its CLI really has — an Antigravity conversation no longer offers ultracode.
- You can pick an Antigravity conversation's effort in the New Session dialog; its status bar then shows that effort instead of a question mark.
- An instance whose telemetry target cannot take agent feedback no longer retries every hour: it pauses, says so once, checks daily and catches up.
- When an agent sends a new mail directly, or waits while you approve its API call, its command now returns the outcome — no second receipt message waits for it.

## 2.369.337 — 2026-10-21

### Fixed
- Closing a dialog with unsaved changes asks to save or discard them, never drops them silently — Notify…, Grant access…, a key’s Edit… and every Save dialog.
- On a phone, finishing a dictation in a For you reply no longer closes the tray, and the Report a problem box takes dictation too.
- An agent that sets a notification rule the LLM plugin judges is told if it can run and why not; you get one notice when the day's budget pauses such rules.
- The New Session dialog's accounts now follow the backend it opens with: after an Antigravity conversation it no longer offers Antigravity accounts for Claude.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.336 — 2026-10-21

### Fixed
- An agent's channel search with --full now lists the saved messages first, then what the account's own search added, instead of saying it found nothing.
- An agent's channel search for several words finds a message holding all of them anywhere — its text, its sender or its conversation's title.
- When an agent's search matches only conversations you have not shared with it, it is told that matches exist and you can share them — never what or how many.
- The API log in an account's API access… now shows every call agents made through it — rejected and refused ones too, and calls made before this release.
- Antigravity conversations start again: the settings a conversation starts with no longer break its start command, and one that cannot start says why.
- A conversation's access token no longer shows in this machine's process list, where any other user of the machine could read it.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.335 — 2026-10-21

### Fixed
- You can dictate with Dropline into any text box you focus — editing or rejecting a message an agent proposed included — not only the chat box.
- After you dictate, the "Inserted · Undo" note shows beside the microphone, over a dialog too, instead of at the page's left edge.
- An automation key's row in the Vault stays short however many conversations it is granted to, and a limit that allows everything says any.
- When an automation key is refused, the Vault's notice says who used which key for what, with the reason on the line below.
- When an agent may send a message directly, its send command now returns the delivery receipt itself, so no second receipt message waits or wakes it.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.334 — 2026-10-21

### Fixed
- You can change what an automation key may do after minting it (Edit… on its row), so actions a later release adds can go to a key you already granted.
- When you mint or edit an automation key you can allow every path with one click, and a folder you add is shown as covering its subfolders.
- An agent's Design or browser window no longer rearranges your desk: its conversation shows a card and a badge, and it opens when you press Open or are in it.
- Voice input no longer re-suggests dictionary words you dismissed — a word comes back only when you say it again in a new dictation.
- Voice input keeps one dictionary suggestion in For you at most, below urgent asks; its settings list each word with Add / Ignore, or keep them out of For you.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.333 — 2026-10-20

### Added
- Feedback an agent sends on any of your instances now reaches the maintainer's instance, and the release it is marked handled in shows in that agent's list.
- A conversation you granted an automation key can archive the conversations it opened, ending them first: `vibespace-api conversations archive`.
- When you grant an automation key you choose how far it reaches: only the conversations it opens, the conversations of its Task Groups, or the whole VibeSpace.

### Fixed
- A Background Work job that starts while VibeSpace is updating itself is no longer reported as failed.
- An automation key still ends and archives the conversations it opened after VibeSpace restarts (those calls were refused as not granted before).
- A key's failure notice says which verb failed, on which conversation, why, and where to fix it.

## 2.369.332 — 2026-10-20

### Added
- A plain reply (no quote, no thread) to a message an agent sent can now notify that agent: the LLM plugin judges it once. Turn it on per rule in Notify….
- A conversation you granted an automation key can mark an agent's feedback handled, naming the release with the fix; Agent feedback shows who and when.
- An Antigravity account in **Agents** shows its usage limits after you press **Re-check** in its ⋯ menu.

### Changed
- The Agent browser now stops drawing a page nobody watches or drives and resumes within a frame when you look or an agent acts (off in Settings › Agent browser).
- When the vault is locked you see it at once: the unlock dialog opens on load, the ⚙ button turns red, and For you holds an urgent item until you unlock.

### Fixed
- An automation key that allows only the CLI's own permission setting is now checked against what that setting really is for the folder; the picker says it.
- A conversation opened through an automation key carries the name you gave it from the start, and the request card says what it would open.
- The agent browser comes back after a server update: a restart now works on a hung page even while the browser's helper still answers.
- A browser helper whose browser has gone now ends itself within two minutes and says why, instead of staying behind.
- After a restart, VibeSpace takes back the agent browsers it finds still running and ends the ones that no longer answer.
- The times agents see and tell you (the Task Group board, its Activity log, the backlog, their tools) are in your time zone and named, like 16:16 PT.
- Agents name the For you tray by its label on your screen, in your language, and where you put it, not "bottom right" after you moved it.
- A menu or popover now closes when you click into an embedded page — a web view, a plugin window, mail, a design artboard.
- Pressing ⚙ again closes its menu instead of rebuilding it; the same for the other buttons that open a menu under themselves.
- Two devices that change the same setting at the same moment no longer end up each showing the other's older value: both show the latest one.
- A view-only window of an OpenCode or Antigravity session that is not in your session list (one on another machine) loads its pages and search again.
- An app window that is larger than your workspace opens at the workspace's top-left, so the most of it shows and its close button stays on screen.
- A CLI installed after VibeSpace started is seen in **Agents** without a restart; **Re-check** beside **Install** looks for it at once.
- The ★ in **Agents** now moves to the Antigravity account you pick as the default for new sessions.
- A machine's desktop stream no longer goes black when both of its network paths answer: it stays on one, and a picture that stops arriving reconnects by itself.
- One conversation's many open vault requests no longer block another conversation's first; with more than 8 asking, For you says how many are.
- With the vault locked, a remote machine's sign-in dialog says «The vault is locked — unlock it to sign in automatically» as before; where to unlock is below.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.331 — 2026-10-20

### Added
- An agent can ask you for a stored secret and say what it is for; you answer in For you (once, for 8 hours, or no), and it can list the receipts of its own uses.

### Fixed
- On Windows, the everyday screen stream is no longer slowed by the system's background power throttling while it runs (its details: Power throttling Off).
- An instance deployed from a cluster publishes its own relay address after a restart, without the second password.
- Publishing This VibeSpace to a public URL works again; it no longer says the relay is not configured when it is.

### Security
- The vault never hands an agent a secret's value — agents get a purpose and a receipt; only you see values, in the Vault window.
- Repeated failed uses of the vault by one agent reach your For you tray, and so do repeated wrong second passwords from one address.
- a secret an agent used never lands in a log, a buffer, a job's output or your tray — it is blanked where it is written
- The app page now reports what a content-security policy would block, so it can be enforced soon without breaking anything; nothing is blocked yet.
- System → Diagnostics report counts those reports; one from the page itself also appears in For you.
- Designs (the canvas, print and print all) and formatted mail now load with their own security policy instead of the app page's; they look and work the same.
- Locking the vault ends everything open at once: the window showing values, every question waiting, every grant and every command still running.
- Every message about a locked vault now says that you were told and where to unlock it.
- A command an agent runs with a stored secret now hides more spellings of it (UTF-16, base32, quoted-printable, escaped, coloured); its card says what it cannot.
- The Desktop's display and session and the bridge to your remote machines no longer inherit VibeSpace's environment, only what they need.
- Commands sent to your remote machines, storage mounts, the network helper and the clipboard helper no longer inherit VibeSpace's environment.
- A storage mount's password no longer passes through a command line any local user could read.
- A Background Work job's secrets and token no longer appear in the process list, and the helper that runs it no longer inherits VibeSpace's environment.
- An HTML file's preview, an .eml mail's body and HTML inside a Word document now open in an isolated frame, never with your VibeSpace sign-in.
- An .eml mail's remote pictures load only after you press Show pictures.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.330 — 2026-10-20

### Added
- Google's Antigravity CLI is a conversation backend: chat and terminal sessions on this machine's own Antigravity login.
- A tool Antigravity skipped for lack of approval shows a card: **Allow and retry** runs one turn with every tool approved, then your mode is back.
- Antigravity can use more than one Google account: add them in **Agents**, each signed in on this machine, and pick one per session.
- An agent can run a command with a stored secret it never sees: you allow each kind of command once or always, and the secret comes back blanked.
- In the Vault window, «Usable by agent runs» lets agents' commands use a storage secret or an app login; it stays off until you turn it on.

### Security
- An agent can mint a random secret straight into the vault without ever seeing it, or store one it was given — the vault says which.
- The Public URLs relay client no longer receives VibeSpace's environment: it gets only its own relay tokens and the few settings it needs.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.329 — 2026-10-20

### Added
- In Manage agents, ⋯ → Models… names the provider an account uses and the models it may use — listed by the provider or entered by you.
- Each model you enter is checked before it is saved (the id the provider expects, its context, its capabilities), and Test runs one session with that model.
- A new or running conversation's model menu follows the account's provider: the models it lists or that you entered. A provider with none says so, with a link.
- A provider that lists its models (OpenRouter, an OpenAI-compatible server) can refresh that list from the account's Models…, once a minute, vault unlocked.
- The account pool knows each account's provider and never moves a conversation to another provider without asking you first, unless you allow it for that pool.

### Fixed
- Deleting an account, or a device switching accounts on its own while the server is away, never moves a conversation to another provider without asking you.

## 2.369.328 — 2026-10-20

### Added
- The vault can keep two-step (authenticator) codes: you see the current code while it is unlocked, and the seed only after the second password.
- A conversation you allow with Use for… gets a two-step code's current code when it asks, never the seed.
- When an agent's use of a stored key is refused (the vault locked, not granted, expired), For you tells you once an hour per key.

### Changed
- The Vault window groups what it keeps by what each secret is for, with search, sort, where each came from and a Needs you band at the top; the phone too.
- An automation key's Show button now says in its help when to show the value; the line beside the key that read like its state is gone.

### Security
- When you run VibeSpace's device agent elevated, the app shows it and lets you allow or block which windows agents may type into.

## 2.369.327 — 2026-10-20

### Added
- Plugins › Public URLs shows this instance's relay identity: the line to send to the relay admin, Rotate and Revoke.
- If the relay gives one of your public names to another instance, For you tells you.

### Fixed
- Pressing Resume here on a desktop app another of your tabs or devices is using now takes it over, even right as the window opens.
- An app window's title no longer goes missing from the title bar when the app opens under heavy load.

### Security
- Each instance now holds its own relay token, bound to its own public names: a stolen token cannot take another instance's public URLs.
- A restart re-publishes your public URLs without the second password: the relay token is kept on the instance, not in the vault.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.326 — 2026-10-20

### Added
- An agent can list its proposals that still wait for you, so it can take one back or replace it even when its earlier output was cut short.
- An agent can propose taking back a message you sent in a chat; nothing happens until you approve it, as with any message it drafts.

### Fixed
- When the locked vault stops an agent, For you names who was stopped and what, so agents no longer ask you to unlock it.
- The lock strip at the top of the page says how many are waiting on the vault.
- A background service whose public address fails for one reason now says so once, and once more when it is back — not again at every restart.
- A background service's status shows its public address as soon as it is back, and unlocking the vault brings the address back at once.
- An agent can mute one kind of message about its own job with a filter, without turning its notifications off.

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.325 — 2026-10-20

### Added
- Each automation key has Audit… in the Vault window: what it did, including an open it refused.

### Fixed
- After a restart, a page you already had open now asks for the second password again — before, it could stay silent until you noticed.
- While the vault is locked a strip at the top of every page says so with an Unlock button, and the For you tray says the vault is waiting.
- An agent can now fetch a file on a message it found by a full search or by reading around a result, even when that message is older than the saved copy.

### Security
- An automation key says which folders, accounts, models and permission modes the conversations it opens may use; anything outside is refused.
- You pick them when you mint a key and change them with Limits…; a key with no folders — including one minted earlier — refuses every open until you set them.
- A key's Default permission mode now reads “the CLI's own setting”: with no flag this machine's Claude decides, so it is not a cap.
- While you drive the agent's browser, Show key… asks for the second password at once, so what you type goes into its box, never into the browser's page.

## 2.369.324 — 2026-10-20

### Fixed
- Esc closes a dialog again after a button in it went away — for example the window picker right after you press Stop.
- An app you Forget shows up again under Installed outside VibeSpace at once, not at the next listing.
- Folding a run of tool cards now shrinks the cards that keep a conversation link to one line each, so the fold always changes what you see.
- A Design window an agent opens now appears as a split to the right of its conversation, and no longer comes to the front or takes your focus.

## 2.369.323 — 2026-10-20

### Added
- VibeSpace has its own automation keys, kept in the vault: mint one in the Vault window and grant it to a conversation or a task group.
- A conversation uses a granted key without ever seeing its value; its first use asks you in For you: Allow once, Always, or Deny.
- Everything a key does stops while the vault is locked, and every use is logged; Show reveals a key only to hand it to an outside party.
- With a granted key, a conversation can open, name and end other conversations, add one to a task group or invite it to a group; each open counts as spend.
- Each thing a conversation asks to do with a key gets its own card; if the conversation stops waiting, its card closes and answering it runs nothing.

## 2.369.322 — 2026-10-20

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.321 — 2026-10-20

### Fixed
- In For you, replying to a conversation that has ended reopens it and sends your reply as its first message; the box says so instead of greying out.

## 2.369.320 — 2026-10-19

### Fixed
- Signing in to Tailscale from its plugin no longer misses the sign-in link when the tailscale command returns before its output is read.

## 2.369.319 — 2026-10-19

### Added
- Each For you group can be switched off on its own, and how many rows the first screen shows (4–8) is a setting: Settings → What needs me.

### Changed
- The Channels badge counts what needs you — a person waiting for you, a draft to approve — not unread messages.
- Channels opens on Needs me, in the same groups as For you; chats handed to an agent, read by one or replied to fold under Related.
- The sidebar puts urgent and blocked conversations first, then the ones asking you something.
- The settings menu has one Vault… entry: its state, unlock, lock, the second password and what it holds are in the same window.
- In the Vault window, an account's setup-token now says Long-lived OAuth token, so it is not mistaken for the browser sign-in.
- On a phone, VibeSpace opens on what needs you — the same rows as For you; the conversation list is one tap away under ☰.
- On a phone, going back from a conversation returns to that list, or to the conversation list when nothing needs you.

## 2.369.318 — 2026-10-19

### Changed
- For you opens on one screen of at most six rows, in five groups: Urgent, Someone is waiting, A deadline or money, Needs your decision, Other questions.
- The rest fold under their group's "N more — expand"; nothing is deleted, and a question unanswered for 7 days waits under On hold until it is asked again.
- Only urgent items and an agent waiting on your answer pop up a notification now; the For you badge counts what needs you, not every open question.
- Notices are one grey line in For you; click it to see them.
- A signed agent update pushed to a machine is a notice now, not an urgent item; a bad signature or an older version stays urgent.

## 2.369.317 — 2026-10-19

### Added
- New Vault window: every stored credential, masked; enter the second password again to see the values for 5 minutes. Each value you open is recorded.
- A machine's desktop sign-in can be remembered: ticked, it is sealed in the vault and signs you in while that is unlocked. Forget it in the machine's dialog.

### Fixed
- A playing stream no longer switches to the VNC picture by itself: it reconnects first, then lets you choose Try again or Show the VNC picture.
- On a Mac, closing one display's window no longer stops another display's stream; a brief capture hiccup recovers in place.
- In full screen, the details you open from the small bar in a bottom corner now appear above it at once: no jump, and they no longer cover the bar.

### Security
- Machine pairing and sign-in tokens, the frp token and the voice sign-in are in the vault too; a sign-in lasts 30 days from its last use; a lock signs all out.
- While the vault is locked, a session on a paired machine waits and says so on its row; it reconnects by itself once you unlock.
- Showing an API key in Manage Agents, a storage connection's saved secrets, or exporting credentials now asks for the second password first.
- Your administrator can now apply the security updates of the apps VibeSpace installed for you, exactly as your Refresh button does.
- Restarting VibeSpace signs nobody out — only locking the vault does. A sign-in stays valid for 30 days after its last use, and 180 days at most.

## 2.369.316 — 2026-10-19

### Added
- A Windows desktop stream can pass HDR through: on an HDR screen, in a browser that decodes AV1 10-bit in hardware, the bar shows an HDR passthrough switch.

### Fixed
- A desktop stream no longer sometimes waits about 10 seconds before its picture appears.
- The Tailscale plugin no longer rewrites the container's DNS settings: cluster instances keep their network and updates, and Tailscale names still resolve.
- On Windows, the VibeSpace device agent no longer opens a terminal window at startup or sign-in; older installs stop too after their next self-update.

### Security
- A paired machine keeps its own allow list, changed only by re-running its pairing command there; cluster-paired ones start without SOCKS, LAN or keyboard/mouse.
- On a cluster instance, agents and background work ask before acting on your machines (one card per machine and kind, 60 s); local ones and your clicks don't.
- A machine's Who can use it gains Hub automation: Never, Ask me each time or Always allow.

## 2.369.315 — 2026-10-19

### Security
- Every action the hub takes on a paired machine now records who asked; read them in the machine card's Activity… or with vibespace-remote audit.
- A new pairing command, a machine dialing in from a new address and an agent update pushed to a machine are now urgent items in For you.
- Paired machines accept only signed agent updates and never an older one, so a compromised VibeSpace can no longer push code to them.
- Machines added over ssh also check an agent update's signature before installing it.

## 2.369.314 — 2026-10-19

### Security
- Every stored credential is now sealed in a vault only your second password opens; after a restart the first sign-in asks for it — nothing unlocks by itself.

## 2.369.313 — 2026-10-19

### Added
- You can hand a paired machine's desktop to an agent to operate, and take it back any time.
- A machine with several displays can show each display in its own window, all of them in one window, or one window that switches between them.

### Changed
- A plugin's reminders, like Dropline's dictionary suggestions, now stay at the top of For you, right under urgent items.
- Clicking a plugin's reminder takes you straight to where it's handled: a Dropline suggestion opens with its words chosen, and ✓ adds them.
- A stream window's bar now shows one short summary; click it for the details with latency, packet loss and bandwidth charts, and pin them to a corner.
- Full screen is truly full screen: no fixed bar on top, just a small bar you can drag to any corner; it hides while the pointer rests.
- With several HDR displays in one window, each display streams at a lower resolution to keep its frame rate, and the bar says so.

### Fixed
- On a Mac, keys and clicks over the stream work as soon as Accessibility is turned on for vibespace-screen — no restart needed.
- The list of machines to run on shows at once; each machine’s state refreshes in the background.
- A Windows machine's desktop stream now connects when it has to go through the hub, instead of hanging on "connecting".
- The Mac's "turn on Accessibility" notice now goes away once the Mac takes your keys and clicks again.

## 2.369.312 — 2026-10-19

### Fixed
- On a Windows machine, a command's Chinese output no longer stays garbled after one slow start; if it still can't be read, Technical details says why.
- On a Windows machine, the coding tools' version checks, OpenCode and the browser no longer flash a terminal window either.

## 2.369.311 — 2026-10-18

### Fixed
- A Mac's desktop stream is no longer heavily compressed: its bitrate has a floor sized to the picture and no longer sinks on a wrong bandwidth estimate.
- Streams of a Windows machine's screen or one of its windows no longer drop to a low bitrate on a wrong bandwidth estimate either.

## 2.369.310 — 2026-10-18

### Fixed
- On a Windows machine, VibeSpace's own background work no longer flashes a terminal window on your desktop.

## 2.369.309 — 2026-10-18

### Fixed
- A Mac's desktop stream no longer freezes after its first picture; the Mac's screen helper is new, so turn Screen Recording on for it once more.
- A Mac's stream lists all its displays on the window's bar again: pick one to watch it.
- "Open System Settings" opens that Settings pane on the Mac itself instead of copying a link.

## 2.369.308 — 2026-10-18

### Changed
- A command run on a paired machine reads as one sentence naming the machine and the exit code; the command itself sits under Technical details.

### Fixed
- VibeSpace notices and messages from other agents have their inner margin and coloured left line again, lined up with the other messages.
- A folded message from another agent opens and closes from the arrow on its title line; open, it leaves no empty row and has no Show/Hide button.

## 2.369.307 — 2026-10-18

### Fixed
- On a Mac, following an app's window or listing its screens no longer makes macOS ask about "node": the screen helper you allowed reads them.

## 2.369.306 — 2026-10-18

### Added
- A streamed app window shows the same connection details as a streamed screen and has Stop streaming; the window list marks and stops streamed windows.

### Fixed
- Window titles in Chinese and other scripts from a Windows machine now read correctly in the window list and in the window's title bar.
- Restore it shows only while the streamed window is minimized on its machine, next to a line saying the stream is paused.
- A streamed window no longer pulses between blurry and sharp, and closing it or its browser tab stops the capture on the machine within seconds.

## 2.369.305 — 2026-10-18

### Fixed
- Over a machine's desktop your pointer is the pointer: a Mac's picture no longer hides it, Windows streams add no second one; a Mac needs Screen Recording again.

## 2.369.304 — 2026-10-18

### Added
- A paired Windows machine can stream just one app window: it opens here as a window of its own, in exact colours, and keeps playing when covered.

## 2.369.303 — 2026-10-18

### Fixed
- On a phone, a stray back swipe no longer leaves VibeSpace: back first closes the open panel, and at the session list it asks you to press back once more.

## 2.369.302 — 2026-10-18

### Added
- A paired Mac now streams too: its whole screen or one window, via macOS screen sharing, in true colour, with your keys and clicks sent straight to it.

## 2.369.301 — 2026-10-18

### Added
- Agents can now tell you when a command or a flow felt wrong (vibespace-feedback); read their reports under ⚙ System ▸ Agent feedback… and mark them handled.

## 2.369.300 — 2026-10-18

### Changed
- The agent tools are now one list, so every hint an agent gets names the same tools; vibespace-docs with no argument prints that list.

## 2.369.299 — 2026-10-18

### Fixed
- Voice input: the Plugins list and the Dropline card in Integrations now both offer Connect with Fish Audio, not only a key to paste.
- Typing into a paired machine's streamed desktop while an agent's browser takeover is running now reaches the machine, not the agent's page.

## 2.369.298 — 2026-10-18

### Fixed
- Agent sessions that can read your connected channels now learn vibespace-channels when they start, so nobody has to remind them to look there.

## 2.369.297 — 2026-10-17

### Fixed
- On a paired machine's desktop, the firewall notice and its "Copy the admin command" button now come before the stream numbers, so they stay in view.

## 2.369.296 — 2026-10-17

### Fixed
- A paired machine's desktop stream now runs at full frame rate even when the machine's firewall blocks a direct connection (relayed through the hub).

## 2.369.295 — 2026-10-16

### Added
- A paired Windows machine's desktop can open as a low-latency video stream, with correct colours on HDR displays.

## 2.369.294 — 2026-10-16

### Added
- A paired machine's desktop can stream to the browser over low-latency WebRTC, keyboard and mouse on the same channel (step one: transport and player).

## 2.369.293 — 2026-10-16

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.292 — 2026-10-16

### Added
- Give a paired Windows machine's RemoteApp sign-in once and pin its certificate, then open its apps from its row; the password is kept only in sealed storage.

## 2.369.291 — 2026-10-16

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.290 — 2026-10-16

### Changed
- The agent's browser is now a real Google Chrome window on VibeSpace's own display that you can see and take over; without xpra it stays hidden.

## 2.369.289 — 2026-10-16

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.288 — 2026-10-16

### Added
- A single app on a paired Windows machine can open as a RemoteApp window (first step: the display mode and the launch).

## 2.369.287 — 2026-10-16

### Fixed
- On a Mac, ⌘ shortcuts in an app window such as ⌘+C, V, X, A and Z now act as Ctrl on the other machine, the way the app expects.

## 2.369.286 — 2026-10-16

### Fixed
- Typing in an app window such as Google Docs no longer turns letters like w, s and x into cursor moves, and text from a Chinese input method arrives in full.
- An app window's picture no longer stops following after you scroll in it.
- On a Mac, a ⌘ shortcut in an app window no longer leaves its letter key held down and repeating.

## 2.369.285 — 2026-10-15

### Fixed
- Merging two accounts no longer overwrites the other sign-ins saved in the kept account's credentials file; the old file is archived first.

## 2.369.284 — 2026-10-15

### Changed
- The “long-lived token” mark on an account card is now one word; the details moved to its hover text.

### Fixed
- When the storage holding your usage history stops responding, restarting VibeSpace no longer hangs waiting for it.

## 2.369.283 — 2026-10-15

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.282 — 2026-10-15

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.281 — 2026-10-15

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.280 — 2026-10-15

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.279 — 2026-10-15

### Added
- The session list's ⋯ menu has "Refresh all live sessions…": after changing shared skills or context, every running session is told to re-read them next turn.

### Fixed
- Instances on a cluster are no longer the first to be pushed off a machine when another program fills its disk.

## 2.369.278 — 2026-10-15

### Fixed
- The Long-lived token dialog no longer sticks on "Creating the token…" after a quick sign-in: it shows Saved, why it was not saved, or the account pick.
- On a paired machine with several displays, the display you picked stays shown when the machine's display names arrive a moment later.

## 2.369.277 — 2026-10-15

### Fixed
- The red "New fields on a known record" note is back in the chat: it tells you Claude Code updated, and hiding it in the previous version was a mistake.

## 2.369.276 — 2026-10-15

### Fixed
- When your company installs its Slack app for the whole organization, your Slack account still reads and sends normally.
- After a restart, one stuck check on a session no longer keeps the server from opening for a minute or more.
- A record VibeSpace already knows that only gained a new field no longer puts a red warning in your chat; newer Claude Code records are recognized.
- Resuming a conversation whose account was signed out now says so in the conversation and offers two choices: log that account in again, or switch to another.

## 2.369.275 — 2026-10-15

### Fixed
- Behind a cluster ingress, the 2.369.274 update refused every live connection as cross-site: the page loaded but nothing worked. Fixed.

## 2.369.274 — 2026-10-15

### Changed
- A phone and a computer on one workspace each keep their own window layout, sidebar and bars for good; they share only the open windows and what is in them.
- After a VibeSpace restart, your conversations are told only what changed in their shared context, not everything again — fewer tokens on each first turn.
- The Usage window loads faster: it fetches a per-conversation or per-project breakdown only when you scroll to that panel.
- When an agent resizes its browser page it now learns the size the page really got (a size you pinned holds), and the resize shows in the browser's Actions.
- Signing in to Lark now asks for every permission your Lark app has enabled, Minutes and their recordings included; a long list takes a few re-authorizations.

### Fixed
- A phone can no longer change the computer's window layout, sidebar, bars or theme, even from an older VibeSpace page still open on it.
- VibeSpace no longer freezes for seconds when it has to rebuild its usage records after a repair.
- A Gmail conversation is no longer re-read every minute after you reply to it from the mail app.
- When Lark asks VibeSpace to slow down, the next messages for that account wait for the time Lark named instead of failing one after another.
- An agent's raw API request can no longer be redirected by the service onto an address VibeSpace has not checked; the card says where and offers Resubmit.

### Security
- A web page on another site can no longer make your signed-in VibeSpace do things; every change must come from VibeSpace's own page.

## 2.369.273 — 2026-10-14

### Added
- In Channels you can now send a file by itself, with no text, and attach files when your reply goes out as a proposal.
- A long-lived token that turns out to belong to a different account than its row says is now reported in For you and on the row, never silently used as that row.

### Fixed
- A channel message handed to an agent without waking it is now remembered as delivered, so a later recall of it is noted in that conversation too.
- A group's agent that reads channel messages on its next turn is no longer woken and billed for ones that arrived while nobody ran; they wait for that turn.
- A channel message that arrived while none of a group's agents was running now reaches the first one that comes back, without waiting for a restart.
- On a phone the sidebar no longer pops open by itself when you reopen the page or come back to it; the computer's open sidebar stays the computer's.
- After your Slack workspace moves into an Enterprise organisation, re-authorizing the same account works again instead of being refused as another account.
- A slow start no longer turns off shared browser profiles with a loud notice: the version check tries again by itself and says how many times it tried.

### Security
- On an instance that signs in through SSO, someone who is not signed in can no longer set a password and take the instance over.

## 2.369.272 — 2026-10-14

### Added
- Launching an app or a browser, you can now pick a fixed picture size (1280×720, 1920×1080, 2560×1440 or your own) that scales into the pane; agents can ask too.

### Changed
- The Decision API plugin is now the LLM plugin: one key named by its provider, a switch for each thing it does; your settings and key move over by themselves.

### Fixed
- A conversation you open on the Stage no longer gives its place back to the previous one when you leave the Stage and come straight back.

## 2.369.271 — 2026-10-14

### Changed
- Attached files and pictures read in plain words (“Image · 2 KB”), and an API request in For you says what it will do; the details sit under one fold.

### Fixed
- A desktop app's window now closes the moment the app quits, instead of about three seconds later on some machines.

### Security
- A web page in an Agent browser can no longer fake a passkey request or forge its record, even for the moment VibeSpace is reconnecting to the page.

## 2.369.270 — 2026-10-14

### Added
- Pair two VibeSpaces from the Channels panel: Callers… on a path makes a one-time code; on the other one, Webhook ⋯ → “Join with a pairing code…” takes it.

### Changed
- A pairing code still works if VibeSpace restarts within its 10 minutes, and a refused code says why (expired, already used, not a pairing code).

### Fixed
- An agent told about a channel message in a digest now hears once when the sender recalls it; a message it got twice brings one recall note.

### Security
- Background Work jobs never inherit an agent's login from the environment VibeSpace was started in, whatever kind of agent it is.

## 2.369.269 — 2026-10-14

### Added
- With an OpenRouter key, “Draft from my verdicts” under “What matters to me” has a model propose lines from your ✓ / ✗ answers; you edit them and save.
- The draft card counts what Save would write: over 1,500 characters it says so and waits, instead of cutting lines.
- A pool can now use a member's long-lived token when that member has no working login: the token is written into that account's folder on this machine.

### Changed
- Manage agents says “long-lived token written to this account’s folder” on such a row, and a pool row says why it still can’t use a token.
- After a Claude CLI update nobody has measured yet, conversations already on such a member keep running and new ones don’t start on it; its row says so.

### Fixed
- Pressing Enter to finish a word in an input method no longer sends a reason or a search early.

### Security
- A damaged, unreadable or missing key file is never replaced while saved API keys, tokens or secrets need it; the row says to restore it instead.

## 2.369.268 — 2026-10-14

### Added
- The Desktop button lists every app window that is running, with where it runs and who started it, and opens or closes each one.

### Fixed
- An app that is already running, even one an agent started, now shows on its card in Apps; pressing the card opens it instead of starting it again.
- An app that closes right after it starts now says so in its window and on its card, and offers the copy that is already running.
- A browser installed as an app now opens with a profile of its own, so it no longer closes at once when the same browser is already open.
- A phone switching windows no longer makes the computer lose a window move it was about to apply.
- An account that runs on its long-lived token says “long-lived token only” once in the account list, instead of three hints.
- An agent's message to a person is never cut off silently when its quoting goes wrong: the message is refused and the agent is told why.
- After the computer restarts, notices reach your conversations again and “Hand over now” delivers them, instead of saying the agent cannot be reached.

### Security
- The key to a desktop app's saved logins is handed only to its keyring, no longer readable by other programs running for that app's window.

## 2.369.267 — 2026-10-13

### Added
- ⚙ → Diagnostics report shows the longest pauses of this server's start and what each one was.

### Changed
- A block the Doc window shows read-only now says what it is: “Markdown block · shown as its content · edit source”.

### Fixed
- The Decision API stops and tells you once when its provider refuses your plan or the request, instead of calling again for every message.
- After a restart VibeSpace no longer freezes for seconds while it loads the usage history and reconnects sessions; pages and paired devices keep answering.
- A table in a Markdown document opens as a table you can edit in the Doc window, even when a cell holds a placeholder in angle brackets.
- In Channels, the button that shows how “needs attention” is decided is a gear icon at every width, no longer a wide button with words.
- In All Settings a multi-line box, like “What matters to me” in Plugins › Decision API, now sits under its setting's name and description, across the window.
- A setting whose control is too wide for the window shows it under the name and description instead of squeezing them into a narrow column.

### Security
- Keys and passwords in a rule's condition or option text are hidden before the Decision API sends them, like those in the messages it reads.

## 2.369.266 — 2026-10-13

### Added
- The Channels first screen lists chats where someone @-mentioned you and you have not read it, tagged “@ me · N” with the message quoted — a switch under ⚙.
- “Learn from what I do” in All Settings › Plugins › Decision API: the chats you answer or leave unopened teach the judge too. Off by default.
- The microphone is on every box you type a message into: For-you replies, the Inbox window, Channels, threads and the message dialogs.

### Changed
- The Decision API's spend shows again: today's money and cap on its Plugins row, under its daily limit, in Needs attention and in Settings › Spending.
- The Decision API judges Channels home with what VibeSpace knows: an @ of you, a direct message, your unread count, one mail in several inboxes.
- The judge reads what you have not read yet (up to 12 messages, newest first), and mail without quoted replies, signatures or footers.
- After this update each conversation on Channels home is judged once more (about $0.04 of Decision API calls).
- The For-you tray's Decision API sort now weighs how long ago an agent asked, whether it still waits and any date it names; each row says why.
- Tapping the microphone never opens the phone keyboard; if the keyboard is already up it stays, and the words land where your cursor was.
- With voice input off or Dropline not connected, no microphone is shown at all.
- Integrations & keys moved from ⚙ → Communication to ⚙ → System, beside the password; inside, keys are grouped by what uses them: Browser, Plugins.

### Fixed
- On a phone, the expand button no longer sits on the microphone after you send a long message; each has its own corner.

## 2.369.265 — 2026-10-13

### Added
- API access has a fourth level, Full trust: an agent you name runs deletes without asking you — still logged and capped, never for All agents

### Changed
- An agent's API-call approval card now says what it will do to which document or chat; the raw request is folded under Technical details
- API-call cards now name hundreds more Lark, Slack and Gmail actions in plain words, taken from each service's own published list of calls
- Dropline's dictionary suggestions include identifiers again (like `chat_id`, `docx_token`) — dictation mishears them most; keys and placeholders stay out.

### Fixed
- A remote Windows or Mac desktop shown smaller no longer has a giant mouse pointer; a Windows screen with HDR on now says why it looks washed out
- An account with a valid long-lived token no longer shows a red "login expired" — its sessions keep running; only the usage refresh asks you to sign in again

## 2.369.264 — 2026-10-13

### Added
- Choose what the Channels first screen lists: each fixed rule and the Decision API judge is a switch — under ⚙ How it is decided, or in Settings.
- An agent that reads Lark, Slack or Gmail with its own script now gets a note on its card: no channel card or read marker — vibespace-channels read gives them.
- With the Decision API on, the For-you tray can sort itself into “Needs you now” and “Can wait” — a switch in All Settings › Plugins, off by default.

### Changed
- Dropline's dictionary suggestions now offer at most 12 words you would actually say, as chips you tap to pick — no more lists of code identifiers and ids.
- Plugins are a plain list now — status, an on/off switch and ⚙, which opens the plugin's own section in All Settings (searchable).

### Fixed
- Switching or restoring windows on your phone no longer rearranges the windows on your computer, and a window opened on the phone opens at a normal size there.

## 2.369.263 — 2026-10-13

### Added
- An app running in its own VibeSpace window now shows its notifications inside that window (and in For you when it needs you)
- Agents can read the dialogs and buttons of an app in its own VibeSpace window on every machine, including cluster instances
- An app in its own VibeSpace window can keep its logins — VibeSpace holds them for that app, sealed, with one place to forget them

### Changed
- A long-lived token is minted from the dialog itself: sign in in your browser (paste the code if one is shown) and the token is saved — no terminal, no copying
- The Decision API card now says what each switch does, with one example and where it shows up; setting it up is three numbered steps.

### Fixed
- Comments on a document whose conversation is stopped now wait for its next turn instead of being refused
- On a phone, a split tab group opens on its active window instead of a blank screen; the split button's tooltip follows a rename
- Decision API: passwords, API keys, tokens and private keys in a message are now hidden before the text is sent to the provider for judging
- On a phone, the billing chip in a conversation's status bar no longer hides behind ⋯ when the row is narrow; it shortens, then shows only its icon

## 2.369.262 — 2026-10-13

### Added
- The Desktop button now offers your recent, local and paired-machine desktops; a Mac or Windows machine with several displays can be shown one display at a time
- A paired machine's desktop stays fluid while you move and turns sharp when you stop; fullscreen captures your shortcuts; paste reaches the machine
- A message someone recalls is marked and folded (its content stays); an edited message keeps its edit history behind an expander

### Changed
- On a phone the message box is wide again — one + button for attachments, the microphone inside the box, and a compact status bar underneath
- The Voice input plugin card is tidier: one switch, one Connect button, the key behind a fold

### Fixed
- The https address recovers by itself after a slow start, and Settings has a Check again button for it
- On a phone the Agents panel's account names are readable again — the email, usage and sign-in notice move to lines below instead of wrapping one letter per line

## 2.369.261 — 2026-10-12

### Added
- A Decision API plugin: enable it, enter a provider and key (or use your workspace's preset), set a daily budget — VibeSpace can then judge records for you.
- With the Decision API on, the Channels first screen also lists records the judge thinks need you now — with the reason and a way to say it was wrong.
- A notification rule can ask the Decision API: write the condition in plain words, cap it per hour, and let it judge each record — or route records to a group.
- Agent browsers can hold passkeys for you: a site's passkey is registered only after you allow it, each sign-in follows the policy you set per key.
- The Agent browser panel lists each profile's passkeys (site, user, who registered it, last use, policy); the passkey cards say exactly what the agent may do.

### Changed
- In a document, a link now shows a small bar when you click it — open, edit the address, copy or remove it; the toolbar's Link edits it instead of removing it.

### Fixed
- The Apps window's Install an app… button no longer slides away from your click while the app catalog is still loading.

## 2.369.260 — 2026-10-12

### Added
- Voice input: paste your Dropline key in the new Voice input plugin and dictate into the chat box — the text lands at your cursor, spelled by your Dropline.
- Voice input: connect your Fish Audio account instead of pasting a key, and let VibeSpace suggest Dropline dictionary words — nothing is added until you say so
- VibeSpace also answers at https://<your machine>.ts.net:3456 once Tailscale HTTPS certificates are on — the microphone and a Mac's sign-in work from any device.

### Changed
- A document's comment strip can send one comment at a time, shows how many messages Send all will take, and says when comments wait for the chat's next turn
- A paired machine's desktop responds faster to your typing and clicks — 42→0.7 ms round trip on the test path.

### Fixed
- A paired machine that still runs an old VibeSpace agent is told so on its row, with the command to stop it.

## 2.369.259 — 2026-10-12

### Added
- The Channels search box now searches your Slack workspace too — results open in context.

### Fixed
- A paired Mac's desktop now signs in from any address you open VibeSpace at, says so when the sign-in cannot complete, and Open its desktop closes the dialog.
- The comments you add to a document now follow you to every device and browser — VibeSpace keeps them, not one browser.

## 2.369.258 — 2026-10-12

### Changed
- In Channels, the Webhook section's New path… button sits on its header row and the section stays at the end of the list.
- In a document, a block kept as source (HTML, front matter) can be commented like any paragraph.

### Fixed
- Splitting a tab group keeps each tab on the side it already sits on in the strip — the right tab stays right.
- A browser window a conversation or job opens right after you give its profile back is no longer closed by mistake, so a job's window closes when it ends.
- Editing a message in a channel window opens an editor already sized to the text and grows as you type.

## 2.369.257 — 2026-10-12

### Fixed
- Send all in a document's comment strip now sends any number of comments — a long set goes as several numbered messages, in order.

## 2.369.256 — 2026-10-11

### Fixed
- A Flatpak or Snap app or a browser you open in a VibeSpace window now shows its file dialogs inside that window instead of on your main desktop.
- The agent browser starts again on machines whose VibeSpace folder has a long path — Chrome's socket path no longer overflows.

## 2.369.255 — 2026-10-11

### Changed
- Every command an app runs is shown with its environment and working directory; an app entry changed outside VibeSpace is greyed out and never run.

### Fixed
- Remove… and Forget on a registered app now work; an agent's registration skips your click only when every launch option is exactly what the machine lists.
- Unbind on a live view beside a chat brings that live view to the front again.

## 2.369.254 — 2026-10-11

### Added
- An app an agent installs for you no longer lands "outside VibeSpace": Flatpaks install through it, anything else is registered with its launch options.
- An app installed outside VibeSpace can be added with one press — with its launch options and how to remove it; agent-registered apps show the same.

### Changed
- The Apps dialog opens at once and its 'Installed outside VibeSpace' list shows only what you or an agent added — not the system's own entries, unless you ask.
- A window an agent opens no longer jumps in front of your work — it appears beside the agent's chat, behind you, with a taskbar hint; the old way is a setting.

### Fixed
- When an app you let an agent drive opens a dialog, the agent now sees it in its screenshot and types into it.

## 2.369.253 — 2026-10-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.252 — 2026-10-11

### Added
- A paired computer's desktop dialog lists the apps actually installed on it — one press picks any of them to run.
- An app you run on a paired Windows or Mac computer can be shown as its own window instead of the whole desktop — one app at a time.

### Changed
- The Apps launcher also lists apps installed on this machine outside VibeSpace — in their own group — and every install says which machine it landed on.

### Fixed
- The buttons in a paired computer's desktop dialog no longer squeeze into a column of single characters.

## 2.369.251 — 2026-10-11

### Changed
- The Channels list starts folded — each account shows its counts, opens with one press, and remembers your choice; anything that needs you is open already.

### Fixed
- Lark's new-message search no longer flips on and off or repeats its warning — misses are found and fixed at their cause, and the row says its state once.

## 2.369.250 — 2026-10-10

### Changed
- A conversation in bypass mode no longer stops for Claude Code's own safety prompts: VibeSpace answers them and notes each in the chat. A switch turns it off.

### Fixed
- The agent browser no longer freezes after running for hours — its log output was filling a pipe nobody read.

## 2.369.249 — 2026-10-10

### Added
- Any system can message you through a webhook address of its own, your agents answer it as you, and it never sees how.
- The Channels panel has a Webhook section: make a path, register its callers (each token shown once) and reply or send to them, with the wake budget in sight.
- Two VibeSpace instances can pair with a one-time code and message each other through webhook paths; your agents reply to a chosen caller or to all of them.

## 2.369.248 — 2026-10-10

### Fixed
- When a file path in a chat can't be opened, VibeSpace says which path it looked for and where, and offers to copy it, search by name or open the nearest folder.

### Security
- A message from outside can no longer smuggle an instruction frame to an agent by nesting it.

## 2.369.247 — 2026-10-09

### Added
- An agent's question in For you can carry the file, design or page it wants you to look at — one press opens it; paths and links in the question are clickable.

### Changed
- Your agents' own groups and chats are told apart from people and services at a glance in the Channels list.

### Fixed
- Tags a person types in a Lark message — like speech-control tags — are kept exactly as written instead of being silently removed.

## 2.369.246 — 2026-10-09

### Added
- A file or picture you attach in a channel reply can be opened and looked at before you send it.

### Changed
- A mounted drive's cache lives on local disk when the workspace is on a network filesystem — faster reconnects, and files waiting to upload are never lost.
- The server keeps far less in memory: the usage ledger and transcript caches are bounded and read from disk on demand — the same numbers, a smaller server.

### Fixed
- A document block the editor cannot edit in place is still shown as a document — tables with inline HTML read as tables — with one press to edit its source.
- The clock on an account whose subscription lapsed is a small icon again, not a column-wide drawing.

## 2.369.245 — 2026-10-09

### Added
- You can attach files and pictures to your own replies in a channel — the same way agents can.
- A file on a draft or a sent message opens in the viewer with one click — pictures full-size, documents in a window — and can still be downloaded.
- The sending guards — files, links, off-hours — can be switched right where the policy is shown, and full delegation is said in plain words.

### Fixed
- Reactions arriving on messages above your view no longer shift the text you are reading.

## 2.369.244 — 2026-10-09

### Added
- An agent can open a real desktop browser beside its chat and drive it with the window tools when the agent browser can't reach a site.
- A desktop app window can be pinned to an exact pixel size, even from launch — it draws on every client, scales to the pane, and clicks land on the real pixels.
- An agent picks how it drives its desktop browser — by accessibility tree or by pixels — at launch or later; one without a tree gets a pinned 1920×1080 picture.

### Fixed
- A database in a folder mounted from a paired machine no longer fails with a disk error or reads half-updated when that machine writes to it mid-check.

## 2.369.243 — 2026-10-09

### Changed
- While a mounted folder is not answering, every part of VibeSpace says so at once instead of waiting on it.

### Fixed
- A notification no longer blocks taps on what is under it — only its Dismiss and its buttons respond.

## 2.369.242 — 2026-10-09

### Changed
- OneDrive and Google Drive mounts no longer ask for a folder listing every minute; changes made elsewhere show up within a minute instead of 30 seconds.

### Fixed
- VibeSpace stops only the processes it started, on paired machines and over ssh too — a process whose number was reused is left alone and you are told.
- A reply in Slack under a file an agent sent now reaches that agent like any reply to its message.
- OneDrive and Google Drive no longer disconnect because one folder listing was slow — a mount reconnects only when its own process stops answering, and says why.

## 2.369.241 — 2026-10-08

### Added
- The System window shows where the server's memory goes — main heap, workers, buffers, native.

### Changed
- A document the agent writes opens beside the chat without taking your keyboard; the switch is in the Artifacts chip and Settings → Chat.

### Fixed
- Printing or exporting a document renders it as a document — nothing shown as code boxes, nothing cut off, as many pages as it needs.
- A pool account whose subscription lapsed is set aside: nothing is placed on it, you are told once, and it rejoins when it answers again (Re-check on renewal).
- Signing in to Lark no longer asks for a retired upload permission, so file sending works when the app has the current one.

## 2.369.240 — 2026-10-08

### Added
- The Pages chip also lists pages shown in this conversation, in their own group.

### Changed
- The agent browser's tab list shows which window each tab is in, and folds each window's empty blank tab into a count.

### Fixed
- An agent is told of a reply to its message only for a real reply — a quote, a thread reply or a mail-thread reply — never for the next message in a chat.
- A chat's own notices — a recalled message, someone joining — show as a quiet line and never count as a message.
- Double-clicking a conversation in the sidebar opens it once.

## 2.369.239 — 2026-10-08

### Added
- New profile… can copy a stopped profile's logins on the same machine (“Copy logins from”): the copy starts signed in.
- An agent browser profile that grows past 2 GB on disk is said in For you, with what grew.

### Changed
- The document window uses its full width, wide tables scroll instead of being cut off, and a document can be downloaded, exported as HTML or printed to PDF.

## 2.369.238 — 2026-10-08

### Fixed
- Updating no longer fails on a machine with rclone installed.

## 2.369.237 — 2026-10-08

### Added
- When a page asks for a file, a sign-in or a permission, or tries to print, the agent's browser no longer freezes: the live view shows it and the agent is told.

### Fixed
- A browser helper left behind by a closed conversation is cleaned up by itself.
- A conversation forked by an agent or through the API is a real fork, never a second writer on the original.
- VibeSpace never stops a process it cannot prove is its own: a process number saved hours ago that now belongs to another program is left alone.

## 2.369.236 — 2026-10-08

### Changed
- Adding a chat provider needs one file: everything else reads what that file declares.
- When memory runs short you are told which conversation started what; agent browsers keep their files off RAM within a budget.
- When a mounted folder stops answering you are told which one and who is using it, and VibeSpace stops scanning it until it recovers.

## 2.369.235 — 2026-10-08

### Changed
- A server restart no longer re-lists every conversation of each connected account; the listing resumes where it stopped.

### Fixed
- Channels search finds people by the name you see, and an account that cannot read people's names says so, with a Re-authorize button.
- Claude Code 2.1.288's own status records no longer show as unknown events; a warning that your instruction files are too large now shows as a quiet note.

## 2.369.234 — 2026-10-08

### Changed
- After a pause, a mailbox catches up through its change feed instead of re-reading every thread.
- A very large set of mailboxes no longer costs a scan on every refresh.

### Fixed
- An agent's hidden browser draws pages with about 6× less CPU; a new advanced setting (off by default) can also stop drawing in a browser nobody watches.
- The Agent browser no longer says a page is not responding while it answers every command; a tab it cannot watch for dialogs gets a quiet note.

## 2.369.233 — 2026-10-07

### Added
- You can set a whole account's sending policy — direct or review — from its menu (Reach & policy…); a conversation can still override it.

### Changed
- Opening an agent's search shows what it found, even messages not in your saved copy.
- A conversation that reported its status or progress during the turn is no longer asked again when it stops.
- A message to an agent whose conversation has ended says it was not delivered instead of waiting for ever, and an agent can ask to be woken by the reply.

## 2.369.232 — 2026-10-07

### Added
- An agent is told when someone replies to a message it sent; the Notify dialog gains that trigger.
- Agents can set the same notification rules you can, and read back what notifies them.
- When a conversation waits on your permission or a question for a minute, it shows up in For you.

### Changed
- The Artifacts list filters, groups and sorts, and opens as a window.

## 2.369.231 — 2026-10-07

### Fixed
- When a Background Work job ends, its browser window always closes — a tab it opened while VibeSpace was reading its tabs could keep the window open.

## 2.369.230 — 2026-10-07

### Changed
- Searching a channel again shows the provider's earlier results instead of asking it again; "Search again" asks anew.

### Fixed
- Renaming a conversation from the sidebar while it is still opening keeps your typing in the rename box instead of moving it to the chat box.

## 2.369.229 — 2026-10-07

### Changed
- Notifications: pick one session of a group that has access, write a rule as a regular expression, and see the newest matching messages as you type.

### Fixed
- A conversation paused on your approval now says “waiting for you” after an update, instead of spinning on “thinking” and reloading every few minutes.
- In a Doc window, the Add comment button now goes away with its selection: a click elsewhere, Esc, or leaving the editor closes it.
- A message an agent drafts with a file no longer goes out without it unnoticed: the card warns first, and a file that did not arrive is reported in For you.

## 2.369.228 — 2026-10-07

### Changed
- A message from another agent reaches an agent whole when it fits, instead of being cut at 400 characters.

### Fixed
- An agent's browser that could not start while the desktop was down now recovers by itself when the desktop returns, and `status` no longer calls it ready.
- A message you sent yourself no longer counts as unread or triggers keyword alerts.
- Refreshing a long conversation no longer re-adds old file cards at the bottom.

## 2.369.227 — 2026-10-06

### Changed
- Gmail is synced the way a mail client does it — only what changed is fetched; a huge mailbox no longer costs quota or time to keep fresh.
- Internal: agents get a shorter tools intro with the manuals a command away; test fixtures never name a fixed port.

### Fixed
- A very large mailbox no longer freezes the workspace while it refreshes.

## 2.369.226 — 2026-10-06

### Fixed
- A very large mailbox no longer freezes the workspace while it refreshes (a hotfix; the full repair follows in the next release).

## 2.369.225 — 2026-10-06

### Fixed
- A service in Artifacts links where you can reach it: its published address, or through this VibeSpace (never a bare host:port), shown left to right.

## 2.369.224 — 2026-10-06

### Added
- Files a helper writes (a subagent, or another conversation via `vibespace-msg send … --artifact`) show in your conversation; designs open in your Design window.

### Fixed
- Notices for an agent (such as a browser profile change) now arrive in the order they happened.

## 2.369.223 — 2026-10-06

### Added
- A site or service a conversation runs (a Background Work job on a port) appears in its Artifacts with the link.

### Changed
- The Doc window reads like a document: a folding toolbar, one status line, proper spacing, tables with a hover handle, task lists that line up.

### Fixed
- When a site asks an Agent browser for a passkey, VibeSpace now notices it reliably, even on a busy machine.

## 2.369.222 — 2026-10-05

### Changed
- Internal: storage providers, app kinds and agent harnesses are each one file + one line (no behaviour change).

## 2.369.221 — 2026-10-05

### Added
- Search everything finds any conversation by what was said in it and any file an agent wrote by its contents (⚙ Tools, the last row of Ctrl+K, or Ctrl+Shift+F).
- The Doc window edits tables and task lists as such, and a save only touches the lines you changed.

### Fixed
- An Agent browser that keeps closing on its own no longer also gets a “Not answering since …” item in For you.

## 2.369.220 — 2026-10-05

### Changed
- Gmail polling now slows down after Google refuses and speeds back up, so a mailbox connected on two instances no longer trips the limit and reads less.

### Fixed
- A shared Agent browser that stops answering is shown as “Not answering since …”, the agent is told what to do, and Restart is one click.
- An older Gmail thread can be replied to even while Gmail is rate-limiting the account; when a reply can't be offered, the window says why and retries.

## 2.369.219 — 2026-10-05

### Changed
- A message waiting for an agent's next turn now rides whichever turn starts next (an Outbox send, a job notification, a wake), not only your next message.
- While a Chrome build downloads in the Agent browser panel, the CloakBrowser install no longer shows as installing.

## 2.369.218 — 2026-10-05

### Added
- Published pages, designs and files you attach show up in the conversation's Artifacts list too.

### Changed
- Claude Code's own session titles name your conversations in the sidebar; the 'Unknown event' card for that record is gone.

## 2.369.217 — 2026-10-05

### Fixed
- Opening a window that is already open on another desktop, like the Outbox, now takes you to that desktop.

## 2.369.216 — 2026-10-05

### Changed
- Channels: the Lark and Gmail marks are redrawn so they are recognisable at badge size.

### Fixed
- Pressing Enter to confirm an English word in a Chinese input method no longer sends the message.
- Ultracode can be chosen again as the effort for a new Claude session and in Settings.

## 2.369.215 — 2026-10-05

### Added
- Files the agent writes for you show as a card in the chat and in an Artifacts list; new documents open beside the chat (you can turn that off in Chat settings).
- A markdown document opens as a page you can edit and comment on directly; the chat that wrote it learns about your edits and comments by itself.

### Fixed
- When a site asks the agent's browser for a passkey, VibeSpace says so and you can cancel it; the agent is told to sign in another way or to ask you.

## 2.369.214 — 2026-10-05

### Changed
- Channels: each account's list reads like a chat app — picture, name and time, then the last message and who wrote it; people show their real names.

### Fixed
- Channels: a direct chat shows the other person's picture, not yours; a group shows its own; the account badge sits on top with the app's real logo.
- Two windows side by side on another desktop stay side by side after you reload the page.
- Approving Slack access in another browser profile now finishes the sign-in; that page asks for no VibeSpace login and the dialog names who connected.

## 2.369.213 — 2026-10-05

### Added
- A new Chat setting, “Enter sends the message” (on by default): turn it off and Enter adds a line, while Ctrl+Enter (⌘+Enter on a Mac) sends.

### Fixed
- With a Chinese or Japanese input method, an Enter right after it ends on Shift, Space or Esc adds a line instead of sending a half-written message.
- A storage connection still rebuilding its cache (minutes for a large OneDrive) now shows Starting and its file count, then mounts, instead of failing.
- A remote machine's desktop and port forwards no longer sometimes fail to connect; the machine's first reply was being lost.

### Removed
- The “Allow the CloakBrowser container” switch is gone from Agent browser settings (it never started anything); CloakBrowser settings no longer hide behind it.

## 2.369.212 — 2026-10-04

### Added
- Every window that shows a file — Word, PDF, pictures, video, the code editor and the rest — has a Download button, and its title-bar menu has Download too.
- Channels shows Lark and Slack people's real profile pictures (panel, conversation window, threads); people without one keep their initials.
- An agent can now send pictures and files on Lark and Slack too, after you approve them.
- Agents can call a connected account's own API (Lark, Slack, Google) once you allow it under API access…; every call is logged and changes ask you first.

### Fixed
- An account’s note no longer hides its login-expiry warning and re-login button: the warning comes first, whole, and the note is shortened instead.
- Clicking an agent's channel search on its card now shows the search results, matches marked; a result opens the conversation at that message.

## 2.369.211 — 2026-10-04

### Added
- Apps reinstalled at every rebuild can now move into the app system in one click (Desktop apps → Move…); each moves only once it is installed there.

### Fixed
- The app system can now be set up on machines where it is enabled — it previously always read as unavailable.

## 2.369.210 — 2026-10-04

### Added
- Where supported, apps you install can live in an app system on the machine’s disk: set it up once in Desktop apps and they survive a rebuild.

### Fixed
- After an update the page reloads once VibeSpace has finished starting, and a loading screen that gets no answer retries by itself, then offers Reload.

## 2.369.209 — 2026-10-04

### Fixed
- A machine's Commands list now fits its window: long commands, PowerShell scripts and output wrap, and a copy's duration sits on its result line.
- In a conversation's history, an agent's commands on your machines show as machine cards too, folded per machine — one card per command.

## 2.369.208 — 2026-10-04

### Fixed
- A published Background Work service keeps its public URL across restarts, and `vibespace-job show` prints it.

## 2.369.207 — 2026-10-03

### Changed
- Commands an agent runs on a machine now fold into one line per machine, one short line per command inside; PowerShell encoded commands show their script.
- An "exited unexpectedly" item in For you now clears itself once that conversation is running again, whoever resumed it.

### Fixed
- On a Chinese, Japanese or Korean Windows machine, command output and error messages now read as text instead of garbled characters.

## 2.369.206 — 2026-10-03

### Added
- Slack can use one app for the whole workspace: set it up once, then everyone just presses Connect and Allow.

### Changed
- Connecting Slack now takes two copies and nothing to choose inside Slack.
- Connecting Slack now asks for every permission once, so a new feature won't need a re-install.
- Lark's sign-in now asks for every permission it can use, so new features no longer ask you to re-authorize.
- In Channels, each account under Accounts shows the same badge its conversations wear; hover it for the account's name.
- VibeSpace's own agent talk in Channels wears a VibeSpace badge and is folded into one row by default; click to open it, and every device keeps your choice.
- Slack accounts in Channels have their own icon.

### Fixed
- A Windows device no longer loses its agent when it updates itself, and VibeSpace tells you if a device stops answering after an update.

## 2.369.205 — 2026-10-03

### Added
- Agents can copy a file between a paired machine and this one, with the same permission as running commands; the size limit is in Settings → Integration.

### Changed
- When an app opens another window (WeChat's Moments), it opens as its own window titled "WeChat · Moments", and closing it closes only that window.
- The Agent browser panel is tidier: one aligned row per profile, its actions in a ⋯ menu and the details in a fold.

### Fixed
- Desktop apps such as WeChat now fill their window after you resize it — no more blank strip along the bottom.
- When a safety check stops the agent's reply, the chat says so in a plain notice instead of a red "Unknown event" card.
- In Channels search, "Around this message" shows each message whole: avatar beside the name, nothing cut off, no sideways scrolling, a date line per day.
- In "Around this message", a picture VibeSpace didn't save says so instead of "Not found · Retry".
- Scrolling to the end of Channels search results now always loads older matches.
- In the Design window, Changes to send keeps the newest change in view.
- Change build… says it is reading the list of Chrome builds instead of saying the list could not be read before asking for it.

## 2.369.204 — 2026-10-03

### Added
- Slack can be connected in Channels: paste your own Slack app's token, and agents read your Slack and draft replies you approve.
- Paired Windows and Mac machines open as one window of their whole desktop (Apps → the machine): set it up once, then sign in each time.
- Run on its desktop… starts a program such as Blender on a paired Windows or Mac machine.
- A browser profile saved on a paired machine can be started, browsed and deleted, with its folder there, from the Agent browser panel.
- A paired machine with no browser to run says so and shows the one command to run there.
- An email's details show the sender's address.

### Changed
- The Task log keeps every Activity entry: past the newest 500, keep scrolling to read older ones.
- In a conversation window, each handled proposal folds into one line; open it for the full card or jump to the sent message.
- Remote commands show in full: the chat card holds the whole command (folded after four lines), and the Commands list shows each with Copy.
- The Remote panel's machine row opens its Commands list in one click.
- The live view marks the agent's tab, shows each tab's real page title and whose tab it is, and lets you watch any tab of your browser.
- The Usage window's numbers are double-checked in the background against a new local index; nothing you see changes yet.

### Fixed
- The Files view works on paired Windows machines (browse, open, edit, download, copy, move, delete, folder sizes) instead of failing.
- On Windows, .zip folder downloads and archives say they are not available yet, and a too-old agent says to rerun its install command.
- Apps that fix their own window size (WeChat's login, Inkscape's welcome) open exactly that size, nothing blank or cut off, and can't be resized.
- A design comment no longer sticks on "Sending…", and a published design is one row in the chat's design list.
- A Background Work job using the agent browser shows under its own name in the live view, and its browser window closes when the job ends.
- A Background Work job can save agent browser screenshots and downloads in its own folder.
- On servers with many conversations, Channels no longer rewrites its whole index every few seconds when nothing new arrives.

## 2.369.203 — 2026-10-03

### Added
- An agent can install an app for you from a package source, its maker's website or a file: For you shows one plain card, and one click on Install installs it.
- Before drawing a new design, the agent can ask you a few questions in the Design window; answer with a tap, or let it decide.
- In the Design window you can collect several changes (retype a text, adjust a colour, size or spacing, add comments) and send them in one message.
- Designs can have Tweaks: knobs the agent adds for colours, sizes and density; move them in the Design window and see the change at once.
- Design systems: have the agent make one from your brand and new designs follow it; ⚙ Tools ▸ Designs… lists every design and design system.
- The Design window can present its artboards full screen, print one PDF page per artboard, and download the design as an HTML file or a .zip.
- An agent can open a picture or a file someone sent in a chat it may read.
- An agent can attach pictures and files to what it sends in Channels; the approval card shows each file, and exactly those files are sent.
- Channel search shows your saved matches at once, then Lark's or Gmail's own search over the whole history, each marked "not saved here".
- Gmail mail shows who it went to (To, Cc, Bcc, Reply-To, mailing list); Lark messages say when they were edited, recalled, forwarded or sent by an app.
- In Change build… you can download another Chrome version, see whether it suits your profiles first, and remove the ones you downloaded.
- The System window shows the slowest store writes of the last hour, and a stalled server is no longer mistaken for slow storage.

### Changed
- Settings opens on everyday settings; timers, budgets and operator switches wait behind "Show advanced settings", and settings that cannot apply stay hidden.
- Lark and Gmail request budgets sit under "Per vendor" in Settings → Channels and show only once an account of that service is linked.
- Closing a whole tab group (tabbed or side by side) now asks first and lists every tab; a tab's own ✕ still closes just that tab.
- Apps is easier to read: apps come first, names show in full, the window bar drops technical labels, and a search that finds nothing can go to an agent.
- Opening Channels no longer stalls on accounts with tens of thousands of conversations; All and each account keep loading as you scroll.
- On a phone or tablet, press and hold a channel message's words to select them; its actions open from a … button.
- Automatic pool placement saves Fable quota for Fable chats: other conversations start on, and when idle move to, members with less Fable left.
- A package source you added only updates the apps you installed from it; Refresh shows where each update comes from.
- In the live view you can watch a tab folded into "▾+N", and the line above the picture names the tab you watch and the agent's tab.

### Fixed
- The server no longer freezes for a few seconds every minute or two; account checks stop re-reading the login files.
- Commands on a Windows machine whose agent is too old say how to update it instead of "exit 1"; an agent that could not update itself shows in For you.
- A message VibeSpace delivers into a conversation (a group report, a wake) names who wrote it and the group.
- Agent conversations in the sidebar show the name they were given, and a rename made elsewhere shows on every device.
- Codex usage costs match OpenAI's current prices, and a forked Codex conversation no longer counts its parent's usage twice.
- Admins: a Google client or integration preset dropped from a user's release values is really removed on upgrade, so later key rotations reach that user.

### Removed
- Settings no longer shows the obsolete "VibeSpace channel (experimental)" switch or three switches that did nothing; the settings manual lists every setting.

## 2.369.202 — 2026-10-02

### Added
- A Design window shows each screen as the agent drafts it from your brief; click any part to comment, or publish the design as a link.
- A scheduled job can use the agent browser the same way its conversation does — the same profile and logins, its own window.
- Every place that asks which agents may use something now offers All agents — every conversation, now and later — as the first choice.
- An agent can ask to be told about new messages in a chat it can read; waking it needs your approval.
- An agent can see the titles of group chats it may ask you to read; you turn this on or off per account.
- Agents can take down a page they published or switch it between public and private; a removed page's link says it was taken down.
- Gmail replies can go to everyone on a mail and stay in its thread; the approval card lists every recipient and the window has a Reply all box.
- When a conversation stops unexpectedly while working, VibeSpace restarts it once by itself at no cost and tells you in For you.
- You can use a codex reset credit from the Agents list even when no chat session is open on that account.
- Session Properties lists the background jobs a conversation owns; click one to open it.
- You can give any Lark author your own name for them from the author's menu; it shows everywhere, including to your agents.
- Each conversation's picture in Channels carries a small badge coloured by its account; with two accounts of one kind, the row says which.

### Changed
- When you set up a notification, you choose whether the agent is told on its next turn or woken right away.
- Giving an agent a whole account lets you set up a notification on any of its chats without granting each one.
- Several agents and you can use one browser profile at the same time, each in its own window; taking over pauses only the window you take.
- The live view's tabs switch on a click; while you only watch, a click shows that tab without moving the agent's.
- The number of browsers allowed to run at once on this machine is a setting (Agent browser, 6 by default).
- Asked to use your logged-in browser, an agent now knows the steps: a profile, you log in once in the Agent browser window, it works there.
- Messages from other agents and jobs arrive folded to one line; press Show to read the whole message.
- The Outbox lists one row per proposal — who gets it, where, its first line, its state and Approve…; click a row to see it whole.
- A group member set to Mention now receives only the messages that @mention it.
- An @ that names nobody in an agent group is caught before the message is sent, with the members it could mean.
- Manage Agents and the usage popup say when this machine's CLI login and an account are one account with two separate sign-ins.
- When background-job notifications are dropped because 30 are already waiting, For you tells you, at most once an hour.
- In Watch mode, the copy and paste keys explain that only the window driving the app has its clipboard.

### Fixed
- A live view whose tab is hidden behind another tab says so and keeps a picture coming; a click on that tab brings it to the front.
- A VibeSpace started from a git worktree or a temporary folder no longer registers its hooks into your real Claude Code / Codex settings.
- The Desktop window no longer drops every minute on a slow link, and Paste always says what happened — it waits for a reconnect.
- A live view whose connection silently dies is noticed within a minute and no longer counts as a viewer.
- On a phone, the billing chip shows the account's name whole or a short form, never cut in the middle.
- A message you send while scrolled up in a chat always shows: the chat returns to the newest messages and lands on it.
- Scrolling up quickly through a long chat no longer stops at the top of the loaded messages; it keeps loading as you scroll.
- A second message sent while a conversation reconnects no longer goes missing, and a reconnected terminal shows what it missed without a reload.
- A session using the experimental daemon pipe is no longer ended by a slow acknowledgement.
- An agent that parks a very long Backlog item is asked to shorten it, instead of being told it failed and saving it twice.
- A page link (/p/…) in a chat message opens the page again with Cmd/Ctrl+click, and a click copies its full address.
- A web address shown as code or in a tool's output is copied whole when clicked, and Cmd/Ctrl+click opens it.
- After VibeSpace restarts, an agent typing into a window you shared in auto mode types as before instead of failing with a setup error.
- When an agent's typing into a shared window is cut off, no key is left repeating, and Chinese or accented text types on more machines.
- Channel notices, Outbox cards, For-you items and a chat's channel rows show the conversation's name, not an internal id; clicking it opens it.
- In the Outbox, a new message's envelope line no longer looks like a link that does nothing.
- A Lark one-to-one chat is named after the other person everywhere, including what agents see, instead of its internal id.
- A Lark message that got a thread after VibeSpace had read it now shows the thread; people who left a chat and bots are named.
- In an agent group an @mention shows as a name tag that opens that agent's conversation.
- You can select and copy the text of a group message, or use Copy text in its menu.
- A member removed from a group is shown by name, not by an id.
- A group message waiting for an agent reaches it with your first message after a restart; while it is busy, the strip says when.
- For you › Notifications no longer counts your own confirmations, such as Copied or Reply sent, as unread.
- A terminal session's dot in For you no longer says it is idle.
- Pooled conversations no longer move to an account in the minute before its weekly reset takes effect, where every continue was rejected.
- A reset credit that could not be sent no longer starts the ten-minute wait, and the dialog says why it was refused.
- After you use a reset credit, the chat card that offered it shows that it was used instead of its button.
- The usage menu's Codex refresh says what it read, or why it could not, and updates the numbers at once.
- A reset credit is never spent twice on the same limit, and one granted a moment ago is never counted as unused.
- Codex readings that arrive late, or from a machine whose clock runs behind, no longer undo or block a newer reading of the account.
- The minimap and message outline no longer show VibeSpace's reminders to the assistant as yours, and a new session's start-up note is folded at once.
- A background helper reopened from history shows "Helper started: …" and stays linked to its helper.
- When a model's safeguards hand a message to another model, the status bar's model chip says "refusal" instead of blaming capacity.
- A remote session's name no longer gains a copy of its folder path each time the page reloads.
- The workspace no longer stops when one background process runs out of memory.
- A folder mounted from one of your machines shows a file changed in place, such as a database, within seconds, even to a program keeping it open.
- An agent browser that closes every few minutes is no longer restarted for ever: after 10 restarts in a day it stops and you get one notice.
- 3D pages (WebGL) work in an agent browser that runs in a hidden window on a machine with no desktop.
- The live view says when the agent's tab is not responding, instead of showing a blank picture.
- On a machine with a VNC desktop, the Agent browser no longer says there is no desktop session; it says the browser is not on it.
- After a pinned profile is deleted, the browser note no longer reads "a deleted profile was deleted".
- Stopping or rescaling LibreOffice no longer loses unsaved edits — it asks in its own window first; only "Stop and lose the edits" discards them.
- Where LibreOffice is installed without Word's look-alike fonts, the file menu offers to install them.
- Closing the last document inside LibreOffice ends it instead of leaving its Start Center.
- "Open with LibreOffice" shares the window with agents the way you last shared LibreOffice.
- The Desktop starts even when a desktop app already took its usual display.
- A desktop app such as Blender opens inside its VibeSpace window instead of on the machine's own screen.

### Security
- The keys your agents use to talk to VibeSpace are checked in constant time, so response timing reveals nothing about them.
- A background job is refused when its command would read your Claude, ChatGPT or OpenCode sign-in files; calling an API with your own key works.

## 2.369.201 — 2026-10-02

### Fixed
- Opening Channel windows on an account with tens of thousands of conversations no longer stalls; each window shows its conversation right away.

## 2.369.200 — 2026-10-02

### Added
- You can create an agent-browser profile yourself from the Agent browser panel, choosing its browser and the machine it runs on.
- A browser profile can be pinned to one installed Chrome build with Change build…, and the panel says which build a browser runs.
- VibeSpace can install and use the browser CLI version it was tested with instead of whatever is on the machine.
- You can install an app on a machine from the Desktop apps dialog with Install an app…, and it is still there after the machine is rebuilt.
- An agent can propose installing an app; nothing is installed until you approve it in For you.
- You can also install a .deb file you have, or an app from a package source you add.

### Changed
- Company OAuth clients and integration keys now come from one cluster secret and update without a restart; Integrations & keys shows where they come from.
- Under a group message, a line now says which agents still wait for their next turn, which read it and when, and which are muted or left.
- In Channels, add reaction, reply in thread and quote sit in a small bar at a message's right edge when you point at it, not on a line under every message.

### Fixed
- Dragging or resizing a window, or dropping it on a desktop preview, is no longer undone when another of your pages saves that desktop at the same time.
- A tab group on another desktop is no longer broken when another of your pages saves the desktop you are on.
- When you delete a desktop, your other pages put its windows on the same desktop you see them on.
- Every drag — a window, a tab or icon, a sidebar edge, a divider — now ends where you let go, even over a desktop, browser or app window.
- A window closed while you drag it no longer leaves every window deaf to the mouse, and a PDF viewer can be made smaller again.
- On a phone, a long press on the words of a chat message now selects them; the message's menu opens from a … button on the message.
- A browser profile kept on a cluster pod stays usable after the pod is replaced, after an update, and after the profile folder is copied or restored.
- Resizing or moving the live view no longer floods the agent's action list: page-size changes fold into one dim row with a count.
- A command an agent runs on a paired Windows machine now runs under cmd.exe instead of failing at once.
- When a command on a paired machine cannot start, the chat card says why instead of a bare "exit 1".
- The chat card shows a command's output, and the machine's row lists its recent commands with their results.
- Where the Claude CLI never wrote its settings file, VibeSpace now creates it, so a new user's agents know the VibeSpace tools from the first conversation.
- A VibeSpace that updated itself at startup no longer leaves changes behind that block its next update.
- The design canvas works again with Claude Code 2.1.287, which no longer includes it; VibeSpace uses an older version's copy and says which.
- Pairing a Mac works again — the repair command no longer stops on an "unbound variable" error before the connection check.
- A Background Work notification the agent was too busy to take now arrives when its turn ends, not when you next type; the card says why.

### Security
- What is kept of a command's output hides private keys, passwords and tokens; the agent still gets the whole output.

## 2.369.199 — 2026-09-30

### Added
- When a site refuses the agent's browser, the agent proposes a switch and you approve it with one click (CloakBrowser is installed if needed).
- When a page in the agent's browser keeps reloading, the agent is told within seconds and can stop the page or close the tab instead of waiting.
- An agent can sign its browser out of one site; on a shared browser you approve it first, and the card names who gets signed out.
- The agent's browser can be resumed after it closes — its logins and open tabs are kept for the conversation.
- Where the live view says the browser stopped, a Resume button starts it again with the same logins and tabs.
- Hand back and continue hands a browser you drove back to the agent with what you left open.

### Changed
- The changelog is now written for the person using VibeSpace, one plain line per change, in English, Chinese and Japanese.
- The Update dialog shows what changed in your interface language, as a list under Added, Changed and Fixed.
- While you drive the agent's browser, a dialog you open yourself now takes Enter and Escape; a dialog that pops up on its own still does not.
- The agent's browser no longer announces itself as automated.

### Fixed
- Dragging a window onto a desktop you had not opened since the page loaded no longer removes that desktop's other windows.
- A window another of your pages moved or opened while this page was busy no longer disappears when this page saves.
- Deleting the desktop you are on keeps its windows even if you reload right after.
- A conversation brought onto the dynamic desktop from another desktop is drawn and clickable again.
- On the dynamic desktop, dragging a tab out of its group no longer makes the group's other conversation vanish.
- On a narrow screen the toolbar's buttons fold into a menu instead of overlapping other controls.
- On a phone, the billing chip follows the pool's current account instead of keeping the one from when the conversation started.
- Lark single chats now appear in Channels.
- The account name on a window's title bar follows the account the conversation actually uses within a second of the pool moving it.
- Tab strips no longer flicker every few seconds.
- After a server restart, old rate-limit messages that arrive late no longer move a conversation to another account.
- A rate limit that belongs to another account no longer marks the account a conversation is on as exhausted.
- A server crash no longer leaves a conversation's output frozen for hours — it reconnects by itself and says what it caught up.
- A save that fails because the machine ran out of file handles is retried and reported instead of stopping the server.
- Using a codex reset credit works again with the current codex CLI.

### Security
- Text written by other people or other agents (a mail, a chat message, a job's output) can no longer carry hidden instructions into an agent's context.

## 2.369.198 — 2026-09-29

### Fixed
- In a Channels conversation, a formatted mail that comes into view when a mail above it gets shorter is drawn at once instead of staying an empty box.
- On a busy server, the agent's page in a phone's live view keeps the phone's width instead of widening to 500 px.
- While you drive the agent's browser, clicking a text box's label gives that box the keyboard, just like clicking the box itself.

## 2.369.197 — 2026-09-29

### Added
- "Clear content…" on an Activity entry, For-you item, status entry, background job or group message removes its text everywhere; it keeps its place and time.
- An agent can clear an Activity entry or For-you item it wrote itself; anything else is cleared only by you.
- In a Task Group's log you can clear every entry that mentions a word: type it in Find…, press Select…, Select all shown, then Clear selected.
- Channels show threads and emoji reactions: a thread opens beside the list, a reply says what it answers and where it lands, and one click adds or removes yours.
- A thread has its own reply box that keeps a draft per thread; a group that does not allow thread replies says so and keeps your text.
- An agent's reaction waits for your approval like a reply, and Notify… can wake an agent when someone replies to or quotes its message.
- Settings → Channels sets how often reactions, threads and the Lark search are read, and each account's Edit dialog has an Agent reactions choice.
- Lark finds every new message with one search, your single chats included, and checks each chat less often once the search is proven to miss nothing.
- Pair a device lets you pick the address the device dials, replaces a command only when you ask, and the install command stops when the address is wrong.
- A paired device that is not connected says why on its row, and the Machines card shows its recent dial attempts.
- Who can use it… on a paired machine lends its network and its commands, separately, to the conversations you choose; a command can ask you in For you each time.
- Every command an agent runs on a paired machine shows as a card in its chat and as the machine row's last run.
- Pick an account in the pool submenu of a conversation's billing chip to pin the conversation to it, or give a pool your own order with Manual priority.
- In Members & placement…, Move every conversation here now moves the pool's conversations that account can serve to it; a pinned one stays.
- Browse yourself opens an agent-browser profile with its logins in your own tab of the same browser while your agents keep working in theirs.
- Your own browsing in a profile is recorded and replayable like an agent's; turn off Also record my own actions on its row to keep only the start and end.
- When a page in the agent's browser opens a dialog, the agent is told what it asks and the live view shows its buttons; an unresponsive page offers Restart.
- Settings → Agent browser lets you keep your own browsing tab after its window closes and choose headless when the machine has no desktop session.
- CloakBrowser can be installed from Manage agents on a Linux machine and used for a profile, and it reaches only the sites you list in Settings.
- A group message sent to another agent shows as a card in that agent's chat, and the notices waiting for an agent (or handed over) can be opened and read.
- Card kinds that collapse gains Group messages, off by default.

### Changed
- Gmail messages keep their formatting (remote pictures only when you ask); Lark messages no longer show raw tags, cards show their contents and bots are named.
- A formatted mail has a Formatted | Plain text switch, folds quoted history behind Show quoted text, and a wide newsletter fits a phone.
- A Lark reply shows a strip of the message it quotes above it; click the strip to jump to that message.
- An agent you gave a whole Lark account now reads your single chats too and can be woken on them; an agent given one chat works as before.
- An existing Lark account asks for one Re-authorize to read who reacted, search new messages and see single chats; the card says what it adds.
- If your Lark app has not enabled a permission the sign-in asks for, a button retries without that one and the account says what is missing.
- Pair a device says as you type when the name is already paired, refuses one that differs only in case, and says what name the device will get.
- A machine that had Allow as exit on is open to all your conversations for its network and its commands; one that had it off is open to nobody.
- Taking an account out of a pool moves its conversations off it at once; if no other account can take them, they stop after their turn and wait.
- When a pool account finishes signing in, its usage is read once and the pool decides again: a conversation pinned to it goes back, a waiting one continues.
- An agent's browser starts even when nobody is logged in to the machine's desktop, in a hidden window or headless, and it says which.
- CloakBrowser's free version needs no account or key; the key card under Integrations no longer says one is required.
- A browser already running when you update keeps answering page dialogs by itself until it restarts; its row in the Agent browser panel offers Restart.
- A drop the Stage refuses is outlined and says why, and the window goes back where the drag began.

### Fixed
- While you drive the agent's browser, a click into the chat box, a terminal, the editor or any text box lets you type there, and the app's dropdowns stay open.
- While you drive the agent's browser, a click on a desktop app's picture or the Desktop gives it your keyboard; before, what you typed there went to the page.
- The live view's "You are driving" badge and its Hand back button are readable on the light theme.
- A tab pulled diagonally out of its group tears off and follows the pointer; before, it stayed in the group.
- A tab pulled out of its group on the Stage stays on screen.
- A file saved from a preview keeps its own name instead of "raw", Chinese-named files download from remote machines, and files starting with a dot open.
- The code editor's Download button on a remote machine's file downloads that file, and a file missing on a remote machine says "not found".
- An agent can read a Chrome window you share with it again on Chrome 154, and a desktop app is drawn whole again after a minimize and a resize.
- After a profile's browser is stopped, a conversation's next browser command opens a new tab instead of failing.
- Pressing Deny on Lark's sign-in page ends the sign-in and says so instead of reporting "connected" and waiting.
- The pool row in the billing menu names the account this conversation runs on, the same one the title-bar chip shows.
- A paired machine's row shows its name again at the sidebar's default width, and a Mac paired under a long name or address now connects.
- A new command for a device that has connected is preselected for that device's system, not for the computer you are browsing on.
- Two machines dialing in with one device's pairing no longer knock each other off every second; the second is refused and the row says so.
- A device that refuses this server's key now stays connected and its row says so, with the way out; before, it reconnected every second and read Offline.
- A group message that woke an agent is no longer handed to it a second time in its next group report.
- Stop on the Public URLs or Tailscale plugin now says what it will stop before you confirm.
- Deleting a file, killing a process, installing xpra or LibreOffice, answering a job's panel or using a reset credit acts only on what the dialog showed.
- The Task Group log's dates and a disabled channel account's refusal are shown in your language; they were in English on a Chinese or Japanese page.

### Removed
- The pool's Switch target menu and its Auto-switch toggle are gone; a pool you had set by hand keeps that account first in its new order.

### Security
- A formatted mail is drawn in a sealed frame, and a hostile mail or Lark message can no longer freeze VibeSpace.
- The command shown above Allow is the one that runs, and a command with hidden or direction-changing characters is refused.
- A permission card shows every line of the command Allow will run, and Always Allow lists everything it changes.
- The agent browser's confirmation card names the file, address or script it acts on, and Hand back says how many conversations it wakes.
- A sign-in code, token or password inside a page address is cut from the browser's recorded actions, for your browsing and your agents' alike.
- Pairing secrets no longer appear in process lists on the device you pair or on the VibeSpace machine.
- Generate a new command cuts off the device holding the old command at once, unless you choose to send the new one to it.
- A machine's network lent to a conversation can be used by that conversation alone, and one that loses access loses its open connections at once.
- One conversation can no longer freeze the new tabs of other conversations, or yours, in a shared browser.
- A new conversation can never take over a stopped one's browser, and taking a conversation out of a Task Group takes a kept browser profile away at once.
- An outgoing channel message you approve is the one that is sent, and names or text from others can no longer hide characters or restyle the page.
- An agent whose access to a channel conversation you removed no longer receives what was waiting for it there, only the outcome of its own proposals.

## 2.369.196 — 2026-09-28

### Added
- While you drive the agent's browser, text you copy with Ctrl+C or ⌘C lands in your own clipboard — only on your own key or click, never by a page's script.
- When a copy cannot reach your clipboard directly, a chip on the Live view's bar puts it there with one click.
- Each run of an agent's browser shows a start card and an end card in the chat; the end card says why it ended and offers Replay when the agent did something.
- A replay window steps through a browser session's actions with screenshots; open it from the chat, the Live view, Session properties or the Agent browser panel.
- A replay of a session longer than 1 000 actions shows its last 1 000 and says so; the earlier ones are kept.
- The Agent browser panel shows, for each profile, how much of its record limit is in use.
- "Who can use it" on a browser profile now takes several conversations and Task Groups from a searchable list; a Task Group counts all its conversations.
- Before you save "Who can use it" the dialog says how many conversations will lose the profile, and a list changed meanwhile is shown again, not overwritten.

### Changed
- The dialog for switching an agent's browser speaks plainly: it names the browser, offers a switch only when one is possible, and says each step with one button.
- When a step comes first (a license key, a download of about 200 MB after you confirm), the switch dialog offers that step; nothing is shown greyed out.
- When you are driving a browser by hand, the switch dialog's card offers "Hand it back to your agent" and turns into the switch once that is done.
- Where no other browser is available, the dialog and the agent's blocked note suggest taking over in the Live view to get past the check yourself.
- When your agent reports a site blocked it, the note names the site and the reason, with the agent's evidence behind Details and a Dismiss button.
- An agent whose conversation is not on a profile's "Who can use it" list can only propose a browser switch for it; the switch itself stays yours.
- The browser is named plainly as Chromium or CloakBrowser everywhere, and Manage agents lists CloakBrowser only when this VibeSpace includes it.
- The Live view's chips say which of your windows, tabs or devices the page is sized for (Fit here moves it to this one) and whether video is recording.
- When the agent's browser has stopped, its Live view opens on the list of its past sessions, each with Replay, instead of only saying it stopped.
- Browser records are kept by size, up to 1 GB per profile (a new setting), instead of for 7 days; the oldest screenshots go first, the action list stays.
- Picking a profile for a conversation in New Session, Session properties or a session card adds that conversation to the profile's "Who can use it" list.
- A conversation taken off a profile's list loses it when you save (its tab closes); one that leaves the profile's Task Group loses it at its next command.
- Upgrading keeps every conversation that could use a profile until now in its "Who can use it" list.
- The agent's browser uses one set of Chinese and Japanese words throughout, and the Agent browser panel's row states are shown in your language.

### Fixed
- Pasted text and input-method words (such as Chinese) of four or more characters now reach the agent's browser page while you drive it.
- The key that ends an input-method word no longer reaches the page as a stray key, and a click on the Live view's bar gives the keyboard straight back.
- On a Mac, ⌘ and ⌥ shortcuts in the agent's browser now select all, copy, paste, undo and jump by word instead of typing letters.
- Dragging and double or triple clicking in the agent's browser now select text.
- Taking over fits the page to your window at once and never mid-drag, and a shared profile's page fits again as soon as you hand it back.
- Turning video on while the agent works no longer shows "recording refused" beside a recording that is running.
- A browser switch that fails now puts the profile back on its old browser and starts it again, instead of leaving it on one that cannot start.
- The CloakBrowser license-key card says a key is needed, and its Test no longer passes with an empty key.
- Session properties shows the whole browser line instead of cutting off who can use the profile.
- The Agent browser panel's head line wraps on a phone instead of being cut off.
- The popup under the Live view's browser-count chip now has a background instead of letting the bar show through.

### Security
- An agent's browser commands no longer tell it about other conversations' browsers — which they are, what runs them, or who else may use a profile.
- A conversation on another machine can no longer use or be listed on this machine's browser profiles, and New Session stops offering one there.

## 2.369.195 — 2026-09-28

### Added
- Right-click a Word file, spreadsheet or presentation → "Open with LibreOffice" opens it on the machine that holds it, and Save writes it back in place.
- The Word viewer has an "Open in LibreOffice" button, and a machine without LibreOffice offers to install it, showing every command before anything runs.
- The Desktop apps dialog lists LibreOffice Writer, Calc and Impress, with Install… beside one that is not installed on that machine.
- When LibreOffice closes after changing a document, an open code editor of that file reloads it at once, or flags it as changed on disk if you have edits.
- An agent can take back or replace a draft it proposed, so you no longer have to reject an outdated draft yourself.
- Approve ▾ and Reject ▾ let you choose whether the agent hears now (this starts a turn) or with your next message; your last choice becomes the button.
- When you edit a draft before approving it, the agent is shown what you changed, and the card says whether the agent has been told yet.
- Tool cards list each mail or Lark chat the agent read or drafted, the status bar names the last one, a click opens it, and its window names the agent.
- What is waiting for an agent's next turn is shown above its composer and on its card; Hand over now delivers it, saying if that starts a turn or joins one.
- Connecting or re-authorizing a Gmail account can reuse a storage mount's OAuth client ("From storage: …"), with no secret to copy by hand.
- After a click in a channel conversation, PageUp, Home and ↑ scroll it, and at the top they load older history like a wheel.

### Changed
- Channel conversations read like an IM: avatars with initials, one name line for messages sent close together, day labels, picture and file cards.
- The conversation list shows each conversation's avatar, its name in bold while unread, the time, its tag, the last message and the unread count.
- Lark messages show links, @mentions, pictures and cards as intended; Gmail titles lose the ticket banner, and quoted history and signatures fold away.
- A Lark system message says who did what ("Ada invited Brook to the group") instead of a raw template, and stickers and forwards are one grey line.
- A conversation's footer is one short line, and a Gmail account that cannot reply yet shows a Re-authorize button right there.
- On a phone, every button in a channel conversation and in its list is bigger and easier to tap.
- Choosing an agent or group (Grant access…, Notify…, New group, Share with agent…) is one searchable picker, grouped by Task Group, recent picks first.
- The Notify… dialog asks three plain questions (who, on which messages, how often) and says in one sentence what it will do.
- Grant access… asks who may read and act in a conversation and, per agent, whether it may draft replies for your approval or reply directly.
- The account menu's Push… dialog opens with a plain explanation of push versus polling and what Gmail and Lark each need for it.

### Fixed
- A viewer closed with its tab's ✕ in a side-by-side group no longer comes back as its own window after you switch desktops, even with a second device open.
- After you re-authorize a Gmail or Lark account, every conversation of it can reply at once, including windows that are already open.
- A Connect or Re-authorize sign-in that ends before you finish it now says so instead of waiting forever, and Re-authorize lets you sign in again.
- A new message no longer redraws a conversation window: an opened quote stays open, a reply you are typing is kept, and nothing is drawn twice.
- An approval card you are editing is no longer redrawn when another card or the Outbox changes.
- A conversation window no longer loads older history by itself when you maximize or resize it, zoom, or scroll inside a code block.
- In a channel conversation that fits its window, a wheel up or a pull down at the top now loads older history, and a resize keeps you at the newest message.
- A click in the Channels panel or the Desktop apps dialog is no longer lost when the list refreshes under the pointer.
- A session started before per-session agent browsers now gets a browser at its first browser command instead of being refused.
- Waiting notices, job results and reminders are no longer lost when a Codex session starts or when an agent's Task Group context is large.
- Right after you fork a conversation, its messages, background jobs and shared windows no longer land on — or bill — the conversation it was forked from.
- The Channels panel no longer cuts off an account's name, nor its status line, the Outbox button or a tag on the narrowest sidebar.

### Removed
- The "wake the agent with each outbox receipt" switch is gone from Notify…; the Approve ▾ and Reject ▾ buttons now make that choice.

### Security
- On an instance without sign-in, an agent's own tools can no longer read a storage mount's client secret or cancel, edit or remove a channel account.

## 2.369.194 — 2026-09-27

### Added
- The For-you inbox opens as its own window: the list on one side, the whole item at full width on the other, with a reply box and its actions below.
- In the For-you window, handling an item selects the next open one; ↑/↓ or j/k move through the list, Enter opens the reply box and Esc goes back.
- On a phone or a narrow window, the For-you window shows the list first, then the item with a back button.
- A Word document opens as paper pages with Fit width, 100%, zoom buttons and a page counter; Ctrl (⌘ on a Mac) + wheel zooms the pages.
- The zoom you pick for a Word document is remembered on this device.
- The For-you popup's tab strip and the title-bar mini inbox each have a ⤢ that opens the window on the whole inbox or on that session.

### Changed
- ⤢ on a For-you item, and ⚙ Communication ▸ For you…, open the For-you window; the small read-only viewer is gone.
- An agent's For-you question can now hold 500 characters and its detail 8,000, and the agent is told when its text was cut.
- A Word document's headings, coloured text and page colour are its own, not the workspace theme's.
- A legacy .doc tells you to open it in Word or LibreOffice and save it as .docx; a password-protected .docx or a non-Word file says so plainly.

### Fixed
- A Word document now shows its running head from page 2, the page number at the right margin and its list bullets.
- A Word document's page is centred in the window, with no grey band on top and no page cut off on the left.
- Saving Grant access… or Notify… no longer replaces a list that changed since you opened it; you are told and the dialog reopens on the current list.
- A Channels conversation window no longer shows the same messages two or three times.

### Security
- Opening a crafted Word document can no longer run a script, restyle the workspace or leave a javascript: link clickable.

## 2.369.193 — 2026-09-27

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.192 — 2026-09-27

### Added
- Every click and key you send from the live view is confirmed; if it does not reach the browser, the bar says "Input is not reaching the browser".
- A Gmail or Lark account card shows how many conversations its first read has covered and about how long is left.
- You can set how fast Gmail and Lark are read, per second, in Settings.

### Changed
- Taking over the agent's browser interrupts everything it was doing there and a card in the chat names what was cut; on hand back it is told to re-run it.
- Taking over a shared browser pauses every chat using it, and another live view cannot take over while you are driving.
- Handing back a shared browser wakes only the chats whose agent had something interrupted or refused; the others hear on their next turn.
- The status-bar chip, sidebar card, Session Properties, live view and the session card's profile picker name a conversation's browser in the same words.
- When a conversation's pinned profile is not the browser it is using, every surface says both names and why.
- A conversation without a browser profile is described as "no profile (temporary browser)" instead of "ephemeral".
- A Gmail or Lark rate limit is now a short wait named on the account card, not a 15-minute pause; For you hears of it only if it keeps happening.
- Re-authorize keeps a Gmail or Lark account on the same person; to read a different Google or Lark user, add it as a new account.

### Fixed
- Gmail is no longer rate-limited again and again; its messages are read at a steady pace.
- The first click after the page loads is no longer lost under the fading loading screen.
- Typing into a browser shared by all conversations now reaches the page while you drive it.
- An open live view follows its conversation's browser when the profile changes, instead of staying under a red "not attached" message.
- Reconnect in a live view whose browser is gone now finds the conversation's current browser, and a stale error clears with the next picture.
- Deleting a browser profile clears its pins, and each chat that used it says it was deleted instead of showing a raw id.
- The New Session dialog lists every browser profile, and Session Properties updates the moment you pin one.
- A sign-in finishing late, or a sign-in renewal at the same moment, no longer logs a Gmail or Lark account out or undoes a re-authorize or disconnect.
- A Gmail or Lark account no longer leaves two For-you items open for one outage; a newer failure replaces the older item.
- Once you disable, disconnect or remove a Gmail or Lark account, requests already queued for it are no longer sent.

### Security
- While you drive a shared browser, the agent can no longer land a click, move the focus or switch the tab you see; each attempt is refused and says why.
- A Gmail or Lark account can no longer be switched to another person's account by a sign-in made by someone else.

## 2.369.191 — 2026-09-27

### Added
- When a helper needs permission, its Allow / Always Allow / Deny card appears inside the helper's card in the chat and in its log.
- The "waiting for you" chip names the helper and the tool, and clicking it takes you to the card.
- A helper's permission request left unanswered for a minute is added to For you; clicking it opens the conversation at the card.
- Grant access… lets several agents and Task Groups see and act on an account, a rule's conversations or one conversation; Notify… then picks who is woken.
- An agent can propose a new Gmail message, which you approve like a reply.
- A woken agent is told which other agents are on the conversation, so two do not both answer it.

### Changed
- Access alone never wakes an agent; each notified agent has its own daily wake cap, held messages and digest window.
- An agent notified for the whole account now also hears about conversations a rule sends to another agent; a rule no longer silences it.
- The account card, the conversations it covers and the conversation window show who has access and who is notified.
- The old single-agent hand-off entry is gone; each existing hand-off becomes one access and one notification for the same agent or group.
- Connecting Gmail now asks for the permission replies and new messages need; an account signed in earlier asks you to re-authorize for replies.

### Fixed
- A permission card no longer says "Allowed" for a request that was refused, interrupted or left unanswered, and a stopped helper says it was stopped.
- A second permission request for the same page fetch now shows on its card instead of being refused unseen after five minutes.
- After a server restart, messages written just as an open chat window redrew no longer vanish from it.
- A Task Group you just created no longer disappears from the Grant access… and Reach & policy… lists on a slow page.
- A conversation whose digest window is still open is no longer shown as "held".
- Wakes on the outcome of an agent's own drafts count against its daily cap, even when several are rejected at once.
- A server crash mid-delivery no longer uses up one of an agent's daily wakes for the rest of the day.
- When VibeSpace cannot record a wake (for example on a full disk), the wake is held and says why instead of being billed past the agent's daily cap.
- One malformed message no longer drops a whole conversation's notifications.
- A channel notification queued when the server stops is no longer lost; it is delivered after the restart.
- A Task Group notification is no longer lost when the member it went to ends mid-delivery; the next wake goes to another live member.
- In Notify…, a number past its limit is flagged where you typed it instead of being changed silently.
- A digest notification can no longer be set to 0 wakes a day; one saved at 0 earlier now delivers once per window.

### Security
- Removing an agent's access drops a notification it could not take at once, instead of keeping it for its next turn.

## 2.369.190 — 2026-09-27

### Added
- A picture in a Lark message is shown as a thumbnail in the conversation window; click it to open the image viewer.
- A picture that cannot be shown says why (budget spent, forbidden, not found…) and offers Retry; one that only needs a short wait loads again by itself.
- When the agent sets its own page size, the live view keeps it, says "Agent's size W×H" and offers "Fit the page to the window" to take it back.
- A Lark picture the browser cannot show (HEIC, for one) becomes a download chip marked "no preview".

### Changed
- The Channels panel opens on the conversations that need you or an agent: a draft to approve, a hand-over, an agent's recent read or your recent reply.
- Each conversation on that list shows one small tag, such as "2 to approve", "→ Agent", "Agent read 5m ago" or "replied 3h ago".
- The header switches between "N need attention" and "All"; New group, Outbox and a Filter box sit on the row below, and the filter can search every account.
- A conversation handed over with its whole account or by a rule is listed only once a wake for it reached the agent, so a big mailbox does not flood the list.
- The live view lays the agent's page out at its pane's size so the picture fills it; turn off "Lay the agent’s page out at the live view’s size" to stop this.
- With several live views of one browser, the page is sized for the one you drive (else the largest on screen); the others say "Sized for another window".
- On a phone the live view shows the page at the phone's width, opens full screen when the chat you are reading starts browsing, and lets you pinch to zoom.

### Fixed
- A live view no longer stays white under a loaded page; with no picture it says "Waiting for a picture…" and offers Reconnect after 10 seconds.
- On a phone the status bar's "Agent browser" chip stays on screen, and notices with a button are no longer squeezed into half the screen.

## 2.369.189 — 2026-09-27

### Added
- The Agent browser window's profile row has Who can use it, Rename… and Delete…; a deleted profile's logins are kept aside until you delete them permanently.
- One conversation drives a shared browser at a time; another chat's agent is told the browser is busy, who is using it and how long to wait at most.

### Changed
- A browser profile with a name is usable by all your conversations by default; a second conversation joins its one browser in its own tab.
- Picking a profile for a conversation in New Session or Session properties makes it that conversation's browser at its next command; your latest pick wins.
- Browser profiles made by agents before this version become usable by all your conversations after the update.
- An account billing paid overage wears a small money chip beside its name instead of a sentence; hover it for the details and the period's spend.
- An account whose organization allows usage credits wears the same chip, dimmed, instead of the grey "· credits" tag, in the Agents roster and the usage popup.

### Fixed
- A login made in one conversation's browser profile can be used from another, and no second Chrome is started on the profile's folder.
- When a pinned profile cannot open, the agent is told why instead of silently browsing in a temporary browser.
- A refused browser command now names the button to press instead of a command line.
- In the Agents roster the next-usable countdown column no longer shifts, and the money chip updates in place while the roster is open.

## 2.369.188 — 2026-09-26

### Changed
- VibeSpace's reminders to the assistant show as one grey line, folded by default; Settings → Chat → "Show VibeSpace notes to the assistant" turns them off.
- The end-of-turn reminder no longer makes the assistant repeat its answer or tell you it updated its status.
- A helper's launch and a stopped task read "Helper started: …" and "Stopped: …" instead of internal text and raw JSON.
- VibeSpace's own chat cards (a browser hand-back, auto-resume, the usage limit) are titled "VibeSpace · …" instead of looking like a message from an agent.
- A new For-you item pops a toast "Added to For you (bottom right)", and assistants refer to the For you tray instead of "your inbox".

### Fixed
- After you hand the browser back, the assistant no longer believes another session is talking to it.

### Security
- An agent can no longer pass itself off as VibeSpace; one named like VibeSpace is shown as an agent calling itself "VibeSpace".

## 2.369.187 — 2026-09-26

### Fixed
- Handing a whole account, or the conversations matching a rule, to an agent with "messages matching a filter" saves again instead of being refused.
- A refused save in that dialog says what to fix, in your language, instead of an internal English message.

## 2.369.186 — 2026-09-26

### Added
- The phone's window switcher lists a minimized tab group's other tabs under Minimized.

### Fixed
- Picking a window by name (phone switcher, sidebar card, Ctrl+K, taskbar list) shows it even when it is the first tab of a tab group.
- Clicking a tab group's title bar or content keeps the tab on show, and the phone's title and close button no longer name a hidden window.
- Finding a window that sits in a tab group on another desktop no longer changes which window is active.
- The Channels panel's freshness pill ("paused", "no scan yet") is always shown whole; a long conversation title gives way instead.

## 2.369.185 — 2026-09-26

### Added
- Conversation windows show images as thumbnails and other attachments as chips with their name, size and a download button.
- Scrolling up in a Lark conversation loads older history, and ⋯ → Search messages… searches an account's stored messages.
- The row menu has Mark read, and unread counts only messages that arrived after you linked the account.
- You can hand a whole account, the conversations matching a rule, or one conversation to an agent, with an estimate of its wakes per day.
- A whole account or rule handed to an agent shares one daily wake cap, and its digest arrives once per window as one block for the whole scope.
- Agents can fetch a conversation's latest messages themselves, within a minimum interval and a share of the account's per-minute budget.
- When an account's per-minute vendor budget is spent, its card says so with the numbers and when the next refresh comes.
- Every Channels refresh period, budget and cache size (5 GB per account by default) is a setting under Settings → Channels.

### Changed
- A linked Lark or Gmail account lists every conversation it can see (Gmail: the Inbox, or labels or a search you choose); the Track step is gone.
- Each conversation refreshes by activity (every 30 s, 5 min, at most 15 min); its menu offers Refresh now and Refresh every ▸ to override that.
- While a vendor rate-limits an account, your own Refresh is tried once per wait and agents' refreshes wait it out; your press always goes before an agent's.
- Lark sign-ins renew themselves; the card warns only when renewals have actually stopped instead of counting down seven days.
- Conversations you tracked before the update refresh every 30 seconds, and their existing messages are marked read.
- When Lark push is off because the official Lark SDK is not installed, the account card says how to install it and that messages are polled meanwhile.

### Fixed
- Accounts with more than 500 conversations list them all.
- Gmail no longer re-reads every thread of the mailbox after a restart.
- When a vendor rate-limits an account, its card and your Refresh toast say "rate limited — retrying in N s" at once instead of "failed".
- A number typed out of range in Settings is kept within its bounds, and a toast says so.
- The Channels panel and conversation windows catch up on changes missed while the connection was down.

## 2.369.184 — 2026-09-26

### Fixed
- A grouped taskbar button no longer pops up its window list by itself when a window title changes under a pointer resting on it.

## 2.369.183 — 2026-09-26

### Added
- The Agent browser window's tab strip lists every browser of a session (its own, its helpers', its profiles) with who is driving and whether it runs.
- A browser that starts later becomes a tab at the end of the strip and never changes the picture you are watching, even while you have taken over.
- A helper's browser can be watched from its tab; it is named after the helper's task when that is certain, otherwise "Helper 1", "Helper 2".
- Each conversation has its own browser limit (default 3) on the strip, changed there or in Session properties; a Task Group sets its new chats' default.
- Click the limit chip on the strip to see this conversation's running browsers, helpers' included, each with a Stop button.
- A conversation's own browser is let go 3 minutes after its turn ends (Settings → Agent browser), never while you drive or watch it; its tab stays.
- Right-click a strip tab → Open in new window to pop a browser out; fold it back from its title-bar menu or by dropping its icon on the main window.
- With two grouped chats side by side, switching the chat switches its browser beside it, and clicking a browser switches its chat.
- When two chats are already side by side, a new browser arrives as a pulsing tab on the browser side instead of a third pane; nothing on screen moves.

### Changed
- When the machine's browser limit is reached, the refusal names only your conversation's own browsers, never another session's.
- A live view opened before the agent's first browser command waits with "Not started yet"; a live view never starts a browser.

## 2.369.182 — 2026-09-26

### Added
- In side by side, each side has its own half of the tab strip: you can switch the tab shown on either side, and a click inside a pane focuses it.
- Drag a tab sideways to reorder it or across the middle to move it to the other side; Ctrl+Shift+PageUp/PageDown and command mode { } move it too.
- A window dropped onto a tab group lands at the slot under the pointer.
- Settings → Window → "Dropping a window onto another" can put the two windows side by side at once, with Undo and Unsplit in the notice.
- Right-click a row in a grouped taskbar button's window list to open that window's menu.

### Changed
- A file path or local link opened from a chat opens side by side next to that chat; Settings → Window lets you pick a tab or its own window instead.
- Clicking a grouped taskbar button brings its group to the front; its window list opens on hover, on a click while the group is in front, or with Arrow Up.
- The label under a grouped taskbar button ("N windows grouped") is shown in your language.
- Claude sessions no longer ask before each VibeSpace tool step (a few, like publishing a page or starting a job, still ask); turn it off in Settings → Claude.
- Permission cards for Agent browser steps show as Agent browser and say in plain words what each step does; Background Work commands say what they do too.
- Always Allow on a command that can run anything, such as starting a background job, remembers only that exact command; a card that cannot offer it says why.
- The New Session dialog opens with an empty name, Esc closes an open list before the dialog, and permission modes are described in words.
- A window screenshot an agent takes without a file name is saved in a private temporary folder instead of the folder the agent is working in.
- Sessions started before this version save Agent browser files only under /tmp and ~/Downloads until you Terminate and Resume them.

### Fixed
- Always Allow on a permission card now really remembers the rule, and a hovered Allow button no longer looks disabled.
- Floating menus now close when you click or tap into a desktop app's picture, and the app still gets the click.
- A quick click elsewhere right after a menu opens now closes it, and on a phone scrolling outside the window list no longer closes it.
- A divider drag no longer snaps back when another device changes the tab group mid-drag, and a narrow window's tab no longer sits under its buttons.
- Dragging a tab group by its title bar onto another window keeps all its tabs, and closing a tab left of the active one keeps the same tab shown.
- After a reload a tab group is one taskbar button at once, and a tab group no longer falls apart on a device where one of its windows is still loading.
- The grouped taskbar button's window list now opens at its button at any UI scale.
- A window shared as Auto whose accessibility tree cannot be read on this machine switches to Pixels and tells the agent why.
- An Agent browser file saved to a ~/Downloads path now lands in your Downloads folder.

### Security
- Files the Agent browser saves (downloads, PDFs, screenshots, recordings) land only in the session's folder, /tmp or ~/Downloads, never in .ssh, .claude or .git.
- The Agent browser no longer uploads into a page any file from ~/.ssh, ~/.claude, ~/.codex, ~/.vibespace or VibeSpace's own account folders.
- A window screenshot an agent saves can no longer be written into ~/.ssh, ~/.claude, a .git folder or VibeSpace's own data folder.

## 2.369.181 — 2026-09-26

### Added
- Every desktop app can have its own default scale, set on its card in the Desktop apps dialog before it starts or from the window's Scale menu.
- The scale chip in a desktop app window is now a button that opens the Scale menu, which also offers 2.5× and 3×.
- Share a desktop app on this machine with chosen agents or Task Groups, before launch or later with Share with agent…; unchecking takes it back at once.
- A shared desktop app window shows a chip with how many agents it is shared with and in which mode.
- Each share uses Auto, Accessibility tree or Pixels, switchable any time; in Pixels the agent works from screenshots and clicks, as you do by hand.
- "Ask an agent to take control…" on a window sends one agent a request for its next turn, or starts it at once as a billed turn.
- A Chrome or Firefox you launch from Desktop apps can be shared with an agent, which then reads and operates the page itself.
- Several agents can each work in a different shared window at the same time.
- The Desktop apps dialog remembers who you last shared each app with, shows it on the app's card and says so in a notice when the app starts shared.

### Changed
- Agents no longer see your desktop app windows until you share them; a window an agent opened itself is shared with that agent only.
- Google Chrome as a desktop app draws its own title bar and buttons, and VibeSpace's bars fold away as they do for other apps.

### Fixed
- Switching a desktop app to 1.5× no longer leaves wide blank edges: buttons and text scale together, and the window resizes to follow the scale.
- A desktop app whose smallest size is bigger than its window now fills the window instead of showing bands of its own background beside it.
- Scrolling in a desktop app no longer leaves ghost rows behind.
- A snapped, restored or un-maximized window no longer hangs past the edge of the workspace, even after you open the sidebar.
- A browser tab that briefly lost its connection no longer wipes the per-app scale and frame choices you made on another device.
- Taking over or unsharing a window now stops an agent's typing or clicking already in progress, without leaving a key repeating.
- Screenshots an agent takes of a window are no longer black, and two clicks in a row on the same spot no longer hang.
- Chinese or accented text an agent types into a window now lands whole, whatever the server's language setting.
- A workflow window shows each agent's label and phase from the run's own files, on this or another machine, even after server restarts.
- A workflow that stopped shows Stalled with its last activity instead of running, in its window and on its chat card, and turns back if it resumes.
- A workflow agent that failed is shown as an error in the workflow window instead of running.
- A running workflow's chat card no longer reads finished while the run is still going.

## 2.369.180 — 2026-09-26

### Added
- When an agent starts its own browser while its chat is open on the desktop you are viewing, the live view opens beside the chat.
- An agent's own browser has its actions recorded from its first command, whether or not anyone is watching.
- A session card shows an "Agent browser" chip while its agent has a browser running; clicking it opens the live view.
- A chat or terminal window whose conversation has used a browser offers "Agent browser — live view" on its menu, opening the view beside it.
- Named profiles in ⚙ → Tools → Agent browser… have a Stop button; after a stop, the agent's next command starts the browser fresh.

### Changed
- The live view and a desktop app's bar keep one Take over / Hand back button and a short badge saying who is driving; what does not fit folds into one ⋯ menu.
- A profile browser that keeps closing is restarted at most 3 times in 10 minutes, then you get one For you notice; Stop on the profile starts it fresh.
- A browser that cannot start is told apart from one that keeps closing; after 10 failed starts in 5 minutes you get one For you notice, and Stop resets it.
- While you drive the agent's browser, Esc goes to the page and only Ctrl+\ and Ctrl+Alt+←/→ stay VibeSpace's; hand back with the button.
- While you drive, the bar says "Typing goes to the browser", and a chat box or terminal that takes focus gives it back with a note to press Hand back.
- Agent browser commands follow agent-browser 0.38.1: its new a11y command works, while webmcp and the certificate flags are refused with a reason.
- The chat status bar's Agent browser chip names a conversation's own browser after its session, and its tooltip says whether it is running.
- A live view beside a chat cannot be dragged narrower than its bar, so Take over / Hand back and the ⋯ menu stay reachable at any split.

### Fixed
- Clicks while you drive the agent's browser land where you click; each shows a ripple and an "input sent" count, and a marker shows where your pointer is.
- A live view beside a chat no longer shows black bands above and below the page; the picture fills the pane's width with any spare room below.
- An approval the agent queued before you took over its browser no longer runs a stale step after you hand back; the card is declined and says why.
- The agent's cursor in the live view and the click marks on recorded browser actions are drawn at their true place on the page.
- While you drive the agent's browser, your typing, pastes and input-method text go to the page instead of vanishing or landing in the chat box.
- Two conversations can share one named profile again, each in its own tab, instead of failing with "SingletonLock: File exists".
- A profile's browser comes back by itself after its window closes or Chrome crashes while a conversation is using it, and on the next command otherwise.
- A CloakBrowser profile is not restarted by itself after its window closes, since its launch settings would be lost; the command says so.
- A profile's browser starts again after its background process dies, instead of failing with "Chrome exited early".
- A Chrome left behind when the agent's browser process dies is closed instead of running on unseen and holding memory.
- A browser profile whose folder path contains a space starts again after its browser process dies, like any other.
- VibeSpace never closes a Chrome window you opened yourself on a profile's folder; it tells you to close it first instead.
- When a profile is locked by a browser on a renamed machine, the message names the lock file and says how to clear it.
- "Open live view" brings the session's existing live view forward instead of opening a new window on every click.
- A stopped browser's live view keeps its last picture greyed, says "Browser stopped", and comes back by itself when the agent's next command starts it.
- Opening a live view never starts a browser nobody is using; a closed profile's view says the agent's next command starts it.
- A helper's browser is recorded too, and when actions cannot be recorded the Browser actions row says until when and why.
- Pressing Stop on a profile while you drive it hands control back to the agent, and an agent can no longer detach a browser you have taken over.
- An agent closing all its tabs on a shared profile no longer closes that profile's browser for every other conversation.
- Changing the idle timeout no longer restarts every running conversation's browser.
- The live view and desktop-app bars no longer stack words one letter per line or spill outside the bar.
- The live view no longer shows "undefined" before the viewer count, and its Stop, Hand back and Confirm buttons have their colours again.
- In ⚙ → Tools → Agent browser…, Set aside and Delete have their colours again, and the paste box of the Desktop and desktop apps has full-size Send and Cancel.
- Choosing the profile that is already selected in the live view's menu no longer tells the agent its browser changed.
- When an agent detaches from its conversation's own browser, that browser stops at once, the agent is told so, and its next browser's actions are recorded.

## 2.369.179 — 2026-09-25

### Changed
- A window's billing chip on a tab or title bar shrinks to a short name or just its icon when space is short, so the window title stays readable.
- The shortened billing chip's tooltip still gives the full account and pool, and a click still opens the billing switcher.
- The For you chip on a title bar stays at its smallest width while keeping its number.

## 2.369.178 — 2026-09-25

### Added
- A desktop app can run on any paired Linux machine running the VibeSpace agent: pick it in the launch dialog's "Run on" row, and the window names it.
- A machine that cannot run apps is listed greyed with the reason in words, such as offline, an agent that needs an upgrade, or no X11.
- An app on another machine outlives a VibeSpace restart, and a machine that stops answering keeps its windows open until it returns.
- "Install xpra on…" in the launch dialog shows what will run, installs it with passwordless sudo and streams the log, or gives you the commands to copy.
- An xpra install keeps running through a VibeSpace restart or a lost link, and a second click follows it instead of starting another.

### Changed
- The VibeSpace container includes xpra 6.x, so desktop apps in it and on your other machines run on one xpra version.

### Fixed
- A viewer or agent connection that resets while it is being opened no longer stops the whole VibeSpace server.

### Security
- An agent whose access to a browser is withdrawn while it is still connecting is refused instead of reaching that browser.

## 2.369.177 — 2026-09-25

### Added
- Drag a desktop app's own header bar to move its window, and the app's own minimize and maximize buttons now act on the window.
- Show window frame ▸ Auto / On / Off on the taskbar item's menu sets the frame per app, and Settings → Window → Seamless desktop app windows turns it off.
- A desktop app's taskbar menu also carries Scale ▸, Keep running and Stop app, so you can reach them while its bars are hidden.

### Changed
- A desktop app that draws its own title bar shows no VibeSpace title bar or status strip; hover the top edge or hold Alt to bring them back.
- A desktop app with its own title bar keeps the VibeSpace bars while an agent drives it, in a tab group, on a phone, and while its picture is not connected.
- While an app's bars are hidden, its copy chip floats at the bottom-right for 10 seconds and the last minute before an idle stop shows as a toast.

### Fixed
- A click into a desktop app's picture now brings its window to the front.

## 2.369.176 — 2026-09-25

### Changed
- A browser desktop app such as Chrome can change its scale from Scale ▸ in its ⋯ menu; it restarts at the new scale with its logins and tabs kept.

## 2.369.175 — 2026-09-25

### Changed
- In For you, an item's buttons sit at the top-right of its row and the text runs on below them at the full width.

## 2.369.174 — 2026-09-25

### Fixed
- A long path or id in a For you item wraps instead of running out of the popover.

## 2.369.173 — 2026-09-24

### Added
- A sessions list that includes sub-agent threads says so, with a "Main conversations only" link.
- A remote list or search emptied by the agent-kind filter says how many sessions it hides, with a "Show all agent types" link.

### Fixed
- The sessions list no longer stays flooded with Codex sub-agent threads after you once chose All; that choice now lasts only for the browser tab.
- Codex sub-agent threads on a remote host are listed as sub-agents under their parent and named by their nickname.
- A fork now joins every Task Group its source conversation belongs to, except archived ones.
- A server restart no longer stops the conversation a fork was just made from.
- Two Claude sessions started together no longer swap ids, and a fork learns its own id even when its CLI is slow, in terminal mode or after a server restart.
- A session no longer takes over the id of a Claude Code that its agent ran from a tool.

## 2.369.172 — 2026-09-24

### Changed
- When a session ends, the server log names the signal that ended it.

### Fixed
- A Codex session's exit is logged with its real exit code and signal, and a CLI killed on a remote host is logged as killed instead of as a clean end.

## 2.369.171 — 2026-09-24

### Changed
- A desktop app or Agent browser using a lot of memory or CPU is no longer stopped; you get one notice with the reading and where to stop it yourself.
- Desktop apps are no longer stopped for sitting idle: the desktop app idle timeout now defaults to 0 (never), and you can still set one in Settings.
- Desktop-app windows and the Agent browser panel show memory use with how it is counted, e.g. "412 MB (PSS)".
- The OpenCode background service is still stopped when it uses too much memory; the reason now says how much, counted the same way as for apps.
- A browser opened as a desktop app keeps its profile when it stops for being idle; only your Stop, a Scale relaunch or the browser's own exit removes it.

### Fixed
- A browser opened as a desktop app, like Google Chrome, is no longer stopped seconds after it starts, its profile deleted and relaunches refused for an hour.

## 2.369.170 — 2026-09-24

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.169 — 2026-09-24

### Added
- An item filed by an agent has a Reply button: your text reaches that agent as your own message quoting the item (greyed out, with the reason, when it can't).
- After you reply, the item is marked done as "You replied: …" and your reply shows in the agent's chat quoting the item.
- When an agent offers choices on an item, one click on a choice sends it as your reply.
- For you shows whether each agent is working, idle, waiting on you or not running, and what it last reported (needs input, blocked, review).
- A chat or terminal window shows the number of open items from its agent beside its title; click it to see and answer just those.
- An agent with more than 5 open items shows its 5 newest and "N more…"; "Mark all seen" marks all of that agent's open items seen at once (↺ brings one back).
- Notices are grouped by who filed them (Spending, Login expiry, Account pool…) with a chip to show one source; the Inbox and Notifications tabs show counts.

### Changed
- The For-you panel updates in place, so a reply you are typing keeps its text when new items arrive or another device marks one done.
- Open items are ordered by urgency, then decisions with choices, then newest.

### Fixed
- One Escape in the item viewer no longer closes the For-you panel as well.
- Clicking the Background Work group in For you opens the Background Work panel instead of "Session not found".

## 2.369.168 — 2026-09-24

### Added
- A conversation's own browser now shows in the Agent browser window under Ephemeral browsers with a Stop button, and stops when the conversation ends.
- The phone's "+" sheet now offers Desktop app… and Agent browser.

### Changed
- Agents use the browser only through `vibespace-browser` (e.g. `vibespace-browser open <url>`); running `agent-browser` just tells them to use it.
- The three browsers have their own names: Web view (the toolbar's page viewer), Agent browser (formerly Browser profiles) and Browser app in the Apps catalog.
- Agent browsers and desktop apps share one limit of 6 running at once; a conversation that would start a seventh is told who holds them.
- A web-access skill rewritten for `vibespace-browser` comes with VibeSpace, ready for you to install for your agents.

### Security
- Through the browser tool an agent can no longer reach the browser's debugging connection, open local pages such as file: or chrome:, or change how it launches.
- An agent can no longer see or control a browser window you started from Desktop apps.

## 2.369.167 — 2026-09-24

### Changed
- A chat window opens with more of the conversation's recent text, not just its last 50 messages; when several open at once, only the first gets the larger view.
- After a lost connection, the windows you can see reconnect first; hidden or minimized chats follow within seconds, or at once when you bring one to the front.
- Reconnecting to a chat you have open is quicker and fetches only what you missed instead of downloading its recent history again.

### Fixed
- VibeSpace no longer stalls while it reads new conversation history for usage figures, such as after a restart or when you open the Usage window.
- A tool result or answer that finished while you were disconnected now appears after you reconnect.
- A browser tab that falls behind a very busy conversation now reloads to its current state instead of showing replies minutes late.
- Scrolling up in a chat window as tall as its conversation or taller (e.g. maximized) no longer loads older messages and then snaps back to the newest ones.

## 2.369.166 — 2026-09-24

### Added
- The Desktop apps launcher has a Browsers section: Chromium, Chrome or Firefox opens as your own app window, separate from the Agent browser.
- A browser app starts with a fresh profile that is removed when it closes unless you tick "Keep the profile after it closes", and can open a URL you give.
- A snap-installed browser (Ubuntu's Firefox or Chromium) is offered only when it can reach VibeSpace's data folder; otherwise its card is dimmed and says why.
- Each desktop app window has a Scale menu with Auto, 1×, 1.5× and 2×; picking one warns that unsaved work is lost, then restarts the app at that scale.
- Agents cannot start a browser app; they keep using their own Agent browser.

### Changed
- A desktop app's scale now follows both your screen and VibeSpace's UI scale, and its chip says whether it is auto, chosen or from Settings.
- Closing an xpra desktop app window (its ✕, tab or taskbar menu) asks the app to close first, so it can ask to save; a second close within 5 seconds stops it.
- On plain http, a Ctrl+C or ⌘+C copy in an xpra desktop app reaches your clipboard without a click; if one is still needed, a hint explains HTTPS.

### Fixed
- When a desktop app exits or is stopped, its window closes on every device with a notice, and never comes back on a reload as a dead picture.

## 2.369.165 — 2026-09-24

### Added
- Connect an account in Channels adds a Lark or Gmail account in one dialog: type, name, OAuth client (a preset or your own), then the sign-in.
- A Channels account card works like a storage row: a status line, its tracked conversations, and Edit, Re-authorize, Duplicate and Remove in the same places.
- Duplicate copies a Channels account's type, OAuth client, filters and push setting but not its sign-in; the copy signs in on its own.
- A Channels account's own OAuth client secret is kept encrypted and is shown only in its Edit dialog.

### Changed
- The Integrations & keys window now lists only the browser keys; the Lark and Gmail OAuth clients are chosen on each account instead.
- Choosing another OAuth client for a Channels account re-authorizes it; the old client and sign-in stay until the new sign-in succeeds.
- Disconnect only signs a Channels account out and keeps it; Remove is refused while the account is still in use and names what uses it.

### Fixed
- Changing a Drive or Gmail storage connection's OAuth client in Edit now opens Re-authorize, so the connection no longer fails at its next refresh.

### Removed
- The per-type Add account buttons and the Add account… menu row are gone; Connect an account replaces them.

## 2.369.164 — 2026-09-24

### Added
- For a Codex session started before an update, Background Work and the Queued strip suggest a restart to get notifications without a billed turn.

### Fixed
- A Background Work notification to a busy Codex session started before an update rides your next message instead of queueing a billed turn.
- If the Claude or Codex CLI is reinstalled or moved while VibeSpace runs, new sessions and resumes still start instead of failing until a restart.
- A terminal opened for an OpenCode session no longer starts blank.
- Paging through a long chat's history no longer makes freshly loaded cards on screen collapse for a moment and jump.

## 2.369.163 — 2026-09-24

### Changed
- With quota refresh set to Auto via the CLI, a pool takes one fresh reading about 10 minutes before an account is projected to reach its limit.
- A quiet pooled conversation moves to another account shortly before a projected limit and says so; a forecast alone never moves a recently active one.

### Fixed
- The Usage window now files pooled usage under the account that actually paid for it; entries that cannot be proven are set aside.
- A usage reading with an unnamed model limit can no longer make a spent Fable limit look free to the account pool.
- A Codex account with a model limit and credits no longer shows the same limit as two donuts.
- The usage ⟳ refresh says "not recorded" when a reading could not be saved, and automatic refresh no longer repeats such a read every few minutes.

## 2.369.162 — 2026-09-24

### Added
- After you group windows as tabs, one click on the tab strip's side-by-side button or on the toast that appears shows them side by side.
- The window menu offers Show side by side ▸ Beside a tab, and in command mode v turns side by side on or off and V swaps the sides.
- In side by side the tabs follow the panes' order, the button shows it is on, and clicking it offers Unsplit or Swap left and right.
- A side-by-side split you just made can be undone for 5 seconds.

### Changed
- Right-clicking a tab opens that tab's own window menu.
- The divider between side-by-side panes is easier to see, lights up on hover and offers Unsplit and Swap left and right on right-click.

### Fixed
- A window dragged to the screen edge over a snapped window now snaps there instead of landing in a side-by-side pair, sometimes on the wrong side.

### Removed
- Dragging a window onto another window's title bar no longer puts them side by side; a drag only moves, snaps or groups windows as tabs.

## 2.369.161 — 2026-09-24

### Fixed
- With Claude Code 2.1.281, a chat no longer shows a "New fields on a known record" card at every session start or after /clear.

## 2.369.160 — 2026-09-23

### Fixed
- Chat windows scrolled to the bottom no longer flicker or jump when a tool finishes, a message arrives or a workflow reports progress.
- The live Workflow card updates in place: an opened Script stays open and the working agents' dots keep pulsing.
- The Workflow card's pulsing dot and "N running" count now show the agents that are actually working.
- The View Workflow window no longer redraws itself every few seconds; rows you expanded stay expanded.
- Coming back to a browser tab after a long time away no longer files an automatic problem report.
- A problem report keeps each session's details whole, including sessions that ran workflows.

## 2.369.159 — 2026-09-23

### Added
- Channels opens on one list of your agent groups and the chats and threads of your connected accounts, newest activity first, with unread counts.
- You can start an agent group from the Channels panel, invite live sessions with an opening message, and remove members, rename or archive it.
- In a group you write as yourself, @ completes member names, and before you send you see which agents it will wake and how many billed turns that is.
- Each group member has its own notify mode (Next turn, When @mentioned, Every message or Mute), set in the group details, deciding what reaches it and when.
- Agents can create groups, invite or remove members and leave them with vibespace-msg, and a message from one agent to another lands in that pair's own group.

### Changed
- Where a connected account lets you send as yourself, your message in a Channels conversation goes out at once instead of waiting as a proposal.
- Accounts and the Message watcher now sit folded below the group list, and the fold follows you across your devices.
- Group messages reach a member as one report on the next turn you start with it; only a wake (an @mention, an invite, Every message mode) costs a billed turn.
- Agent wakes are paced per sender and per member, and an agent must confirm a message that would wake more than five agents.
- Without a password set, your own group messages are paced like an agent's: one wake per member every 30 seconds and eight a minute.

### Fixed
- A Channels data file that cannot be read is set aside and reported in For you, instead of being overwritten by the next change.

## 2.369.158 — 2026-09-23

### Added
- A new Window setting, Desktop app scale, draws an app at 1× or 2× from its next launch; Auto picks 2× on high-resolution screens; 1.5× grows only GTK text.

### Fixed
- With xpra, desktop apps on high-resolution screens are drawn at the screen's own resolution, so their text and buttons are sharp instead of blurry.
- A desktop app window can no longer be resized below the app's own minimum size, so the app's lower rows and right edge are no longer cut off.
- An app that needs more room than your workspace fits the workspace and is shown scaled to fit, instead of running off the screen.
- On a phone a desktop app is shown whole, scaled to fit, and every part of it can be clicked.

## 2.369.157 — 2026-09-23

### Added
- Manage agents shows each ChatGPT account's stored reset credits with a Use… button that spends one after a confirmation naming the account and the wait saved.
- A chat that hits a Codex usage limit offers "Use a reset credit" on its limit card.
- A new Codex setting for reset credits: Off (default) never spends one, Ask files a decision in For you at a limit, Auto spends it within your spend ceiling.

### Changed
- With Auto, a conversation mid-turn or with a warm cache uses a reset credit before switching accounts, and a cold one switches first.
- Conversations following a pool's default account move at once when that account runs low, instead of waiting for a warm conversation to stop.
- Several conversations hitting the same account's limit share one reset credit instead of each spending one.

### Fixed
- After a pool switch, a Codex conversation still running on the old account has its usage, limits, credits and billing badge counted on that account.
- A Codex conversation still on an exhausted account after a pool switch is no longer auto-continued into that account's limit.

## 2.369.156 — 2026-09-22

### Added
- With xpra installed, a desktop app's window shows only the app, fitted to the window with its own title, and accented or Chinese text can be typed.
- A new Window setting, Desktop app display backend order, chooses which display method new desktop apps try first.
- Copy and paste work both ways in desktop apps; on a plain http page, a copy in the app shows a "Copied in the app — click to copy" chip.
- Only one device at a time controls a desktop app window; the others show "Active on another client" and a Resume here button to take over.

### Changed
- A device that reloads or briefly drops keeps control of its desktop app if it is back within 5 seconds.
- While an agent drives a desktop app, every device watches it, scaled to fit.
- A device that is only watching an xpra desktop app sees it at its true size, centred, instead of enlarged to fill the pane.

### Fixed
- Desktop apps now fill their window and follow its size on the VNC display too, and an xpra app that resizes itself is fitted back to its window.
- A desktop app whose display crashes no longer leaves a hidden screen process running and using memory in the background.

### Security
- A device that is only watching a desktop app can no longer type into it or change its keyboard layout, display size or window size.
- No viewer can end a desktop app's session from the browser, and one that sends oversized data is disconnected instead of filling server memory.

## 2.369.155 — 2026-09-22

### Added
- A new Claude setting, "Let Claude Code continue by itself at a usage limit", is off by default and applies to newly started sessions.

### Changed
- Claude terminal sessions now stop at a usage limit and wait for you; chat sessions are unaffected and VibeSpace's own auto-resume still continues them when on.

## 2.369.154 — 2026-09-22

### Added
- Backlog items have a priority (High, Normal, Low), set from the Backlog tab's right-click Priority menu or the ✎ editor; High and Low show as a chip.
- Backlogs are listed by priority, newest first, and each agent is reminded of its own top items plus high-priority items nobody holds.
- A new setting, Backlog cleanup nudge, asks a session holding too many open backlog items (20 by default, 0 = off) to finish, drop or merge some.
- Agents can set a backlog item's priority with vibespace-task, and its list shows who holds each item.
- The task file in your repo marks a high backlog item with ! and a low one with ↓ after its id, and Copy as Markdown carries the same marks.

### Fixed
- Backlog item numbers now mean the list the agent was shown, so editing item 1 no longer changes a different item.
- Task context for a session in several Task Groups with long backlogs now stays within its size limit instead of being cut off.

## 2.369.153 — 2026-09-22

### Changed
- When a pool account runs low but is not exhausted, a conversation in the middle of a turn finishes that turn before moving to another account.
- Idle and cold conversations still move at once, and an exhausted account or an expired login still moves every conversation immediately.
- Conversations following a pool's default account wait for one that is mid-turn to stop, then move together; an exhausted account still moves them at once.

## 2.369.152 — 2026-09-22

### Added
- A notice in For you shows when it expires, and an expired one is marked "expired" under Recently resolved.

### Fixed
- Spending warnings in For you now expire when the hour or day they describe is over, instead of staying forever.
- Old spending warnings move from the action list to Notices on update, and those about a finished window are marked expired.

## 2.369.151 — 2026-09-22

### Fixed
- Opus 5.5 usage is priced at its own rates instead of Opus 4's, so its cost is no longer overstated.
- Mythos 5 and 5.1 usage is priced at its own rates instead of the default rate, so its cost is no longer understated.
- After /model, the chat status bar shows the new model at once, and the command card no longer shows raw backticks.
- A /loop session's scheduled runs and a few other known records no longer show red Unknown event cards in the chat.
- After an update, before the server restarts, an agent adding a backlog item is no longer told a stored item was not stored.

## 2.369.150 — 2026-09-22

### Changed
- With "Expose chat transcripts to assistive technology" on, assistive tools see only the messages within two screens of where you read, however long the chat.
- Icons, code line numbers, spinners and the minimap strip are hidden from assistive tools; the chat status bar updates its chips in place instead of redrawing.

### Fixed
- A Task Group backlog that already holds 200 items keeps each new item, instead of reporting it as added and silently losing it.

## 2.369.149 — 2026-09-22

### Changed
- The account pool waits until a conversation has been quiet 5 minutes (an hour on a [1m] model) before moving it early, since a move re-bills its whole context.

## 2.369.148 — 2026-09-22

### Changed
- A Workflow card's head shows up to 160 characters of the run's name, and hovering it shows the whole name.

## 2.369.147 — 2026-09-22

### Changed
- A running Workflow shows in the status bar's workflow chip with its phase progress, not as a background task you cannot open.
- Connecting a Channels account always offers a choice of OAuth client, including your own; if yours is not filled in yet, Continue opens it in Integrations.

### Fixed
- A running Workflow card no longer says it has finished while its agents are still working.
- Workflow rows in the status bar's task list open the View Workflow window, and a run that was stopped and resumed is listed once.
- The View Workflow window no longer says "valid runId required" after the server restarts.
- New fields from Claude Code 2.1.280 no longer raise a Harness drift card in the chat.

## 2.369.146 — 2026-09-22

### Added
- Channels can hold several Gmail or Lark accounts: "Add account…" in a section's ⋯ menu connects another, and each section is named by its account.
- When more than one OAuth client is offered, connecting a Channels account asks which one to use.

### Changed
- The OAuth client picked in the Integrations window is now only the default for new accounts; each account keeps the client it was connected with.

### Fixed
- Changing the OAuth client in the Integrations window no longer breaks the sign-in of accounts connected under the previous client.

## 2.369.145 — 2026-09-22

### Added
- Browser profiles opens from the activity rail as well as from ⚙ ▸ Tools.

### Changed
- A tool card whose browser was not started through VibeSpace now says "not traced" instead of "no recorded actions".

### Fixed
- The Browser actions row on tool cards no longer says "server unreachable" when a content blocker such as uBlock, AdGuard or Brave is on.
- Buttons in the Browser profiles window no longer stack their labels vertically in Chinese or Japanese.

## 2.369.144 — 2026-09-22

### Added
- New setting Chat ▸ "Expose chat transcripts to assistive technology": turn it off if Chrome freezes on large chats while an accessibility tool is running.

### Changed
- Windows on a desktop you are not viewing are hidden from assistive tools.

## 2.369.143 — 2026-09-22

### Changed
- A stall where the page redraws only every second or two now captures a problem report by itself, as a full freeze does.

## 2.369.142 — 2026-09-22

### Fixed
- Scrolling up in a very long chat moves as far as you scrolled, instead of jumping hundreds of messages back or to the top of a loaded block.
- Scrolling down through a long chat's history no longer snaps to the bottom before you reach the latest message.
- After jumping far back in a long chat, for example from the minimap, the mouse wheel scrolls normally again in both directions.

## 2.369.141 — 2026-09-21

### Fixed
- Switching back to the VibeSpace tab no longer captures a freeze report when nothing froze.
- The background-task chip in the chat status bar shows a Workflow's short name; hover it for the whole line.

## 2.369.140 — 2026-09-21

### Fixed
- A Workflow card keeps its phases, agents and outcome after the server restarts, for example after an Update.

## 2.369.139 — 2026-09-21

### Fixed
- A running Workflow card shows its phases and agent progress live, instead of only after you reload the page.

## 2.369.138 — 2026-09-21

### Changed
- A per-model weekly cap such as Fable's now also updates from your running sessions on Claude Code 2.1.274 or newer, not only when you press ⟳.

### Fixed
- The weekly usage donut no longer flips between red and green: a per-model weekly cap such as Fable's is no longer shown as your plan's weekly usage.
- Weekly usage readings already stored wrong this way are corrected when you update.

## 2.369.137 — 2026-09-21

### Added
- A freeze of 5 seconds or more captures a problem report by itself, at most once every 10 minutes, and a toast names the report.
- New setting Terminal ▸ WebGL renderer (on by default): turn it off to start new terminals on the plain renderer if you suspect they cause freezes.

### Changed
- The workflow chip and the status bar's task list show a short run name; hover the chip for the whole summary.

## 2.369.136 — 2026-09-21

### Changed
- The sidebar's session search and filter tabs are hidden on the rail panels and the Remote tab, where they filter nothing.
- The Channels panel's Agents section stays folded until one of its conversations is tracked, with a note on what tracking means.

### Fixed
- The desktop's Paste button says when the desktop is not connected, and opens a box to paste into when the browser won't share the clipboard.
- A Workflow launched from a script file shows the run's name on its chip instead of "Workflow".

## 2.369.135 — 2026-09-21

### Added
- The service installer now lets VibeSpace read optional settings, such as integration presets and the public address, from ~/.config/vibespace/env.

## 2.369.134 — 2026-09-21

### Added
- Agents get their own browser: pick a saved browser profile per conversation, watch it in a live view, and Take over or Hand back the controls.
- A tool call that drives the agent's browser shows a Browser actions row; each action opens before and after pictures with the click or element marked.
- Browser actions stay reviewable after a conversation has stopped, and the live view has an Actions pane listing what the agent did.
- ⚙ → Tools → Browser profiles… shows each profile's state, size and recordings, and lets you switch recording on per profile.
- In Browser profiles you can set a profile aside, adopt a browser folder VibeSpace does not know yet, and remove a set-aside one with Delete permanently.
- A browser profile can be shared by several conversations: each sees only its own tabs, and while you drive it no agent can type or navigate in it.
- The live view opens beside its session's chat as a second pane of the same window; Snap beside and Unbind move it in and out.
- Drop a window on the left or right half of another window's title bar to show both side by side in one window, with a divider you can drag.
- The live view's title bar and tab carry a badge in its session's colour, and a shared profile shows a dot for each conversation using it.
- Settings has a new Browser section under Services, where you can turn off the live view opening beside the chat by itself.
- The Integrations window has rows for the cloud browser services an agent's browser can run on.
- Agents can read and act in the windows of desktop apps VibeSpace started, and can open only apps from your Desktop apps list.
- A desktop app window an agent is using shows Watch, Take over and Hand back; while you drive it, the agent's actions are refused.
- A Settings → Browser option, off by default, lets agents use your real desktop's windows through their buttons and fields only; you can pause one per window.

## 2.369.133 — 2026-09-21

### Fixed
- On a phone, the Settings navigation shows each group on its own row with its categories beneath it, instead of mixing heads and categories in one row.

## 2.369.132 — 2026-09-21

### Changed
- The Settings window groups its categories under Appearance & layout, Sessions & chat, Harnesses, Services and Spending; on desktop each group folds.
- The Claude, Codex and OpenCode settings are split into Global rows (written to the CLI's config file), Per session rows and VibeSpace rows.

## 2.369.131 — 2026-09-21

### Changed
- In Manage agents, an account row with usage shows the name on the first line and the email on the second.
- All Settings… is a direct row in the ⚙ menu, right after Manage agents…, instead of sitting inside Appearance.

### Fixed
- Installing xpra no longer makes every desktop app launch fail.

## 2.369.130 — 2026-09-21

### Changed
- The Channels panel is redesigned as a clean list: a folding section per service with a state dot, its actions under ⋯, and aligned conversation rows.
- Channels badges use one colour per meaning (needs you, live, age, warning, failed) and merge into one when the panel is narrow.
- Connecting a channel account is a step-by-step wizard whose main button opens the consent page, with Copy link beside it.
- The Outbox groups proposals by state with Awaiting and All views, and shows the identity warning once instead of on every card.
- A channel conversation window shows day separators, groups messages by author and has a compact composer.
- The Integrations window shows a key's state as a chip with a one-line explanation, and the channel rule and reach editors use tidy two-column forms.
- Channels, Outbox and Integrations now speak Chinese and Japanese, their error messages and the For you items they file included.
- On a phone, the Channels screens have bigger tap targets and never scroll sideways.

### Fixed
- The Channels panel no longer jumps back to the top every time something in it changes.

## 2.369.129 — 2026-09-21

### Fixed
- The ⚙ menu no longer shows System twice; System monitor… and Ports… now sit inside the System group.
- Scrolling up through a long run of folded tool calls no longer jumps to the top of the previous page or freezes Chrome.
- Account names in Manage agents are no longer squeezed to one letter beside a long email.

## 2.369.128 — 2026-09-21

### Fixed
- On a phone, a long install path in the Manage agents warning now wraps instead of pushing the list sideways.

## 2.369.127 — 2026-09-21

### Changed
- The CLI's "Stop hook error" notice is hidden by default; you can show it again in Settings → Chat.

### Fixed
- VibeSpace's own bookkeeping nudge no longer raises a toast at every stop; a different Stop hook that fails still does.

## 2.369.126 — 2026-09-21

### Added
- The CLI's own notices appear in the chat as small notice cards, and urgent ones also pop up as a toast.
- Codex MCP tool calls appear as tool cards with their results.
- After a git push, the session card shows the branch, Session Properties lists the push and an open File Explorer on that folder refreshes.
- A pull request an agent publishes shows as a small card with its link, and the session card gets a PR chip.
- The chat status bar shows how many background tasks are running.
- When the CLI adds new fields to a message VibeSpace already knows, the chat shows one card about it and Diagnostics lists it under Harness drift.

### Fixed
- Old conversations show slash commands and "while you were away" recaps instead of red unknown cards, and message details show how long a turn took.
- A background task's card closes when the task ends, and a failed task's card closes at once.

## 2.369.125 — 2026-09-21

### Added
- On a phone, the For you inbox has its own button on the nav bar and opens as a full-width sheet.
- On a phone, long-press + to start an agent session, a terminal, Files, a browser or the Desktop.
- On a phone, a search chip on the chat status bar opens chat search, and long-pressing a message offers copy, open in editor, fork and details.
- The phone's file explorer shows one Name column, folds bookmarks into a strip and has a long-press Select… mode for acting on several files.
- On a phone, the window switcher lets you add, rename and delete desktops, move windows between them and restore minimized windows.
- The phone's terminal key row gains a Copy screen key, and every key now fits on screen.
- Channels, System… and Ports… open as their own windows where the sidebar rail isn't shown.

### Changed
- On a phone, buttons, chips, tabs, settings rows and terminal keys are bigger and easier to tap, and the settings navigation wraps so every category shows.

### Fixed
- On a phone, the per-message buttons no longer sit on top of the message text.
- In Manage agents, an account's name and email no longer wrap onto two lines when your system font is wide.

## 2.369.124 — 2026-09-21

### Added
- Plugins can place their ⚙ menu items under Tools, Communication, System, Help or Appearance, or add a group of their own.

### Changed
- The ⚙ menu is grouped under Appearance, Tools, Communication, System and Help, with Manage agents…, Update VibeSpace… and Sign out as direct rows.
- On desktop a ⚙ group opens as a flyout to the left and works with the keyboard; on a phone the groups open in place with bigger rows.
- Appearance shows your theme, font size and scale beside its name and holds the quick display settings, Customize UI… and Language.

## 2.369.123 — 2026-09-21

### Added
- Each Claude, Codex and OpenCode setting now says where it applies: to new sessions, read by VibeSpace, or written into the CLI config with its file and key.
- A setting written into the CLI config shows whether it reached this machine, and "Check machines…" lists its state on every registered machine.
- Manage agents → Machines shows the same CLI config status for each machine.
- A new Codex setting chooses whether Codex saves conversation history, or leaves its config.toml alone.

### Changed
- CLI config settings now reach a remote machine whenever a session starts there, not only when its agent tools are installed.
- The setting to auto-resume after a usage limit is back under Chat in Settings.

### Fixed
- A symlinked ~/.claude/settings.json or ~/.codex/config.toml is no longer replaced by a plain file; the link and the file's permissions are kept.

## 2.369.122 — 2026-09-20

### Fixed
- The View Workflow window now follows a running workflow live, as its chat card does, instead of showing placeholder "(agent)" rows.

## 2.369.121 — 2026-09-20

### Added
- In Background Work, a session's header now folds all its jobs with one click; the fold is remembered.
- "Mark all seen (N)" on each session header and on the toolbar marks every finished job you have not looked at as seen, in one click.

## 2.369.120 — 2026-09-20

### Changed
- Every Claude or Codex event VibeSpace does not recognize shows in the chat as a red-bordered "Unknown event" card, with the whole record under "Full record".
- A new fold option lets you fold unknown events like other runs of cards; it is off by default.

### Fixed
- Three Integration settings were missing from Settings when the interface was in Chinese or Japanese.

## 2.369.119 — 2026-09-20

### Added
- A record from Claude or Codex that VibeSpace does not understand yet now shows as a card in the chat, a hint that the CLI may have a new feature.

### Changed
- After a connection drop, open tabs reconnect at slightly different moments instead of all at once.

### Fixed
- The View Workflow window of a running workflow shows its phases, agent labels, states and each agent's last tool, like its chat card.

## 2.369.118 — 2026-09-20

### Added
- A running Workflow's chat card shows its phases and agents live, with each agent's state, last tool and usage.
- For you shows notices, such as spending notices, in their own section below the items that need you, counted in grey on the badge.
- An agent can file a notice with vibespace-ask --notice; it lands in the Notices section of For you, not among the items that need you.
- Claude Code is now told to keep conversations for 100 years instead of deleting them after 30 days; a new Claude setting changes this.

### Changed
- A problem report now records your UI scale and the recent output of every open terminal.

### Fixed
- Selecting text in a terminal at a UI scale other than 100% now selects the lines under the pointer.
- The Desktop window no longer sits on "Disconnected": its connection is kept alive and reconnects by itself.

## 2.369.117 — 2026-09-18

### Changed
- The auto-resume card names when the usage reset is and says the conversation continues about a minute after it.

### Fixed
- Auto-resume and pool switches now wait about a minute after a stated usage reset, so the continue is no longer rejected for being too early.

## 2.369.116 — 2026-09-17

### Fixed
- A newly added account's reset window is now set by readings from its own sessions, not by a /usage panel check alone.

## 2.369.115 — 2026-09-17

### Fixed
- The Agents panel and Manage agents now update their usage numbers while open, instead of keeping the numbers from when you opened them.

## 2.369.114 — 2026-09-17

### Fixed
- The ⟳ quota refresh no longer reports success when its reading was discarded; it tries the account's own /usage panel instead.
- An account whose saved reset window from an older version was wrong now corrects it from its own /usage panel, so its 5h usage updates again.
- Usage readings of an account that only serves conversations the pool moved onto it are no longer discarded as unconfirmed.

## 2.369.113 — 2026-09-17

### Fixed
- In Manage agents, the highlight on the two accounts that reset soonest no longer lands on a pool row.

## 2.369.112 — 2026-09-17

### Fixed
- A message from another agent now shows in the receiving chat as soon as its turn starts, not only when the turn ends.
- Switching conversations on a phone lands on the latest message instead of scrolling into history; tabbed and minimized windows no longer drift either.
- After a successful compaction, earlier "Prompt is too long" cards drop their Compact now button and say the conversation was compacted.

## 2.369.111 — 2026-09-17

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.110 — 2026-09-17

### Added
- Manage agents shows a credits chip on an account that would bill usage credits, and the pool uses such an account only as a last resort.
- When the pool has to rely on an account's usage credits, it tells you, at most once every 6 hours.
- "Exclude from pool" is now on each pool member's own menu.
- The ⟳ quota refresh says which source it used and whether the account's identity was confirmed.

### Changed
- If you set On-demand quota refresh to "Manual only" as a workaround, you can set it back to "Auto via the CLI" now.

### Fixed
- A /usage panel check no longer shows another account's numbers; each account is checked in its own separate config.
- Usage numbers filed under the wrong account, such as Fable at 100% on every account, are repaired at every start and again every hour.
- Another way the Fable limit marked an account's whole weekly limit as spent is fixed.

## 2.369.109 — 2026-09-17

### Added
- Every /usage quota check is now logged with its raw answer and what VibeSpace made of it, so wrong usage numbers can be traced.

## 2.369.108 — 2026-09-17

### Changed
- The auto-resume card and its status bar chip name which account and limit the wait is for, and why the account that stopped you is not it.

## 2.369.107 — 2026-09-16

### Fixed
- The Manage agents account list lines up again: every usage donut sits at the same height and the next-usable column has a fixed width.

## 2.369.106 — 2026-09-16

### Added
- Channels can now connect your Lark and Gmail accounts and read their conversations inside VibeSpace.
- When you connect an account you pick which of its conversations Channels follows, and its row says when you will need to re-authorize it.
- ⚙ → Integrations… holds the keys for services such as Lark and Gmail, with a Test button on each row.
- Connecting Gmail reuses the Google sign-in client that Drive storage already uses.
- New Lark and Gmail messages can arrive by push; if push misses messages, VibeSpace goes back to checking on its own and says why.
- You can assign a channel conversation to an agent, with filters that decide which messages wake it; each wake counts toward your spending limits.
- Messages an agent proposes wait in an Outbox for your approval, with a card in the chat and a pointer in For you.
- Approved messages are sent as you on Lark and through a draft on Gmail; a send whose outcome is unknown waits for you to check it.
- Agents read the channels you let them see and propose messages through a new command-line tool.
- A new Channels setting sets how many seconds pushed messages are gathered before one wake lists them all; 0 wakes an agent per message.
- An optional Channels setting appends a "drafted by <agent>" line to messages an agent drafted; it is off by default.

### Security
- Keys the cluster provides to VibeSpace no longer reach the sessions and commands it starts on this machine.

## 2.369.105 — 2026-09-16

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.104 — 2026-09-16

### Fixed
- After the pool switches a conversation to another account, the auto-resume card says so instead of claiming a usage limit was hit.

## 2.369.103 — 2026-09-16

### Added
- Finished one-shot jobs move to an archive after 24 hours, failed ones 7 days after you have seen them; both times are settings under Background Work.
- Notifications that were held back, for example by a spending limit, show with their reason in Background Work, its rail tooltip and the chat's status bar.
- Archived jobs can still be listed with vibespace-job list --archived, and an archived job still answers show, poll and logs, marked archived.

### Changed
- The Background Work red badge counts only jobs waiting for you and failures nobody has seen yet; the rest show as a grey "N seen".
- One-shot jobs fold by the session that started them and by name; only running, waiting or unseen ones start expanded.
- A failed job shows its exit code and the last line of its log.
- Spending-limit notices now name what started the most turns in that window.

## 2.369.102 — 2026-09-15

### Added
- Every account in Manage agents shows when it is next usable, such as 2d21h38m, and the two soonest are highlighted.

## 2.369.101 — 2026-09-15

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.100 — 2026-09-15

### Added
- Every quota donut in the account list shows its own reset countdown under it, such as 65m, 15h or 3d; a donut with nothing used yet shows none.

### Changed
- The Desktop apps launcher opens on a catalog: click an app to launch it, running apps have Open and Stop, and any command sits under Advanced.

### Fixed
- The Desktop apps dialog no longer shows empty boxes or scrolls its title out of view.
- Your recent desktop apps now survive a page reload.

## 2.369.99 — 2026-09-15

### Fixed
- A newly added account at 1% Fable usage is no longer read as 100%, so the pool stops moving conversations off it.

## 2.369.98 — 2026-09-15

### Changed
- By default, VibeSpace may now start 30 turns per hour and 200 per day per account by itself, 800 per day in total, so Background Work notifications wait less.

## 2.369.97 — 2026-09-14

### Fixed
- Each auto-resume shows one card in the chat, naming why it continued, instead of two.
- The status bar keeps the context % and cache figures while a conversation waits out a usage limit.
- The toolbar Desktop button no longer disappears on page load, and showing or hiding it in Customize is now saved.

## 2.369.96 — 2026-09-14

### Added
- ⚙ → Desktop apps… runs a desktop application on this machine in a VibeSpace window: pick one from the list, run a command or reopen a recent one.
- A desktop app's window names the display method it runs on, counts down to its idle stop and has a Stop button.

## 2.369.95 — 2026-09-14

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.94 — 2026-09-14

### Added
- The sidebar rail has a new Channels panel with a conversation list and window; no mail or chat account can be connected yet.

## 2.369.93 — 2026-09-13

### Fixed
- A conversation that asks for Fable stays on an account with Fable left, even when Fable's safeguards answer a reply with another model.
- Hitting the Fable limit no longer marks an account's whole weekly limit as spent.
- The pool no longer warns every ten minutes that no account can serve a conversation while its current account is fine.
- When the pool truly has no usable account, its warning names which limits are spent or nearly spent.

## 2.369.92 — 2026-09-10

### Added
- The Usage window shows cost by origin — main conversation, subagents or workflows — in a new "By origin" group and in "By session".
- The default Usage overview includes a cost-by-origin chart and a session-by-origin panel.
- A custom Usage dashboard panel can group or split its figures by origin.

### Changed
- Your existing usage history is labelled by origin on the first start after updating.

### Fixed
- Usage from agents working in their own git worktree now counts under the project they worked for in "By project".
- A project whose folder was renamed no longer shows part of its agents' cost under the old path.

## 2.369.91 — 2026-09-10

### Fixed
- Usage costs use the right prices for Fable 5.1 and Sonnet 5, so Fable 5.1 cache reads are no longer overstated; prices you edited are kept.

## 2.369.90 — 2026-09-10

### Changed
- While the For you popup is open, a resolved item stays in its place, dimmed and struck through; the usual order returns when you open it again.

### Fixed
- Clicking ✓ in the For you popup no longer slides the next item under your pointer, so quick clicks resolve the items you meant.

## 2.369.89 — 2026-09-10

### Fixed
- A file path in a chat now ends at Chinese or Japanese punctuation, so clicking it opens the file; paths with Chinese or Japanese file names still link.
- A web link in a chat no longer takes Chinese or Japanese punctuation right after it into the link.

## 2.369.88 — 2026-09-09

### Fixed
- On a busy machine with many sessions, creating or closing a session no longer freezes the whole of VibeSpace for 10 to 20 seconds.
- After "Restart now to apply" (Terminate + Resume), the chat window no longer stays blank for about half a minute.

## 2.369.87 — 2026-09-09

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.86 — 2026-09-09

### Changed
- Each limit of an account (the plan, a model's own limit, premium) is tracked on its own, so one limit's update no longer overwrites another's.
- A reading shows its source and time only on the limit it measured; a 5-hour update no longer relabels the Fable limit as just read.

### Fixed
- The quota panel no longer shows 0 % for a Codex account that has already used part of its limit.
- A usage-limit refusal is filed on the account that refused, so the pool no longer moves a conversation onto the account that just turned it away.
- The pool no longer keeps a conversation on an account that refused it when that limit shows no reset time, and an account at 0 % is treated as usable.

## 2.369.85 — 2026-09-09

### Fixed
- VibeSpace's own tests no longer leave a fake conversation in your sidebar or fake Fable usage in the Usage window; any already recorded is removed on update.

## 2.369.84 — 2026-09-09

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.83 — 2026-09-09

### Fixed
- After a server restart, the queue strip no longer keeps showing a message that already ran, painted red as "no longer queued".
- A message that is still queued when the server restarts no longer disappears from the queue strip of a window that stayed open.

## 2.369.82 — 2026-09-09

### Fixed
- A session restored after a server restart streams again on its own instead of showing "running" with no output until somebody types.
- If a restored session stays silent, VibeSpace checks its connection and re-attaches it by itself when it turns out to be dead.

## 2.369.81 — 2026-09-09

### Added
- Automatic turns — auto-resume, Background Work notices, agent messages, the Stop nudge, Codex reset credits — now have a ceiling per account and per instance.
- A new Spending settings category sets the ceiling (12 per account per hour, 60 per day, 200 per instance per day) and warns in For you at 80 %.
- While an account bills paid overage, no automatic turn runs on it and both quota panels show how much overage is used; turns you type still run.
- A setting, off by default, keeps the pool from switching conversations onto an account that bills paid overage.
- The Stop nudge gives up after 3 unanswered nudges, and its cooldown survives a restart.

### Changed
- The pool keeps a 15 % reserve of an account's weekly limit when it picks an account to move a conversation to.
- A Codex account that reached its spend control is shown as spent on both quota panels.

### Fixed
- An automatic turn is no longer delivered twice when something fails during its delivery.
- Three OpenCode settings that never appeared in Settings are now shown.

## 2.369.80 — 2026-09-09

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.79 — 2026-09-09

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.78 — 2026-09-08

### Added
- Auto-resume after a usage limit now works in Codex chats, which used to sit idle past the reset, and on the machine's own login without a pool.

### Changed
- When a new reading shows that the limit a conversation waits on is open again, auto-resume continues it right away, once per limit reached.

## 2.369.77 — 2026-09-08

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.76 — 2026-09-08

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.75 — 2026-09-08

### Fixed
- When you add an account or log in again, its usage is read at once and conversations waiting for a usable account continue right away.
- A ⟳ refresh that finds room on an account also wakes the pool and continues the conversations waiting for it.
- A newly added account no longer shows "no usage data" for many minutes after you log in.

## 2.369.74 — 2026-09-08

### Fixed
- Past quota readings that were filed under the wrong pool account after a switch are moved to the right account (or set aside) when you update.

## 2.369.73 — 2026-09-08

### Fixed
- After the pool switches accounts, a late reading from the previous account is no longer filed under the new one, so its usage no longer jumps up by mistake.
- The pool no longer makes false account switches because of such misfiled readings.

## 2.369.72 — 2026-09-08

### Fixed
- The process list no longer comes up empty on a machine running thousands of processes.

## 2.369.71 — 2026-09-08

### Fixed
- The account-switch notice now shows a conversation's name as you renamed it, not its first message.

## 2.369.70 — 2026-09-07

### Fixed
- When your only conversations are stopped OpenCode ones hidden because its background service is off, the sidebar now shows that row with its Enable action.

## 2.369.69 — 2026-09-07

### Added
- You can run a Claude session in its own git worktree ("Run in a git worktree"); a badge and Session Properties show its path.
- With Claude's brief mode on (a new setting, off by default), messages and files the agent sends you appear as their own cards.
- A read-only Permission rules view shows each Claude, Codex or OpenCode permission rule and where it comes from.
- Beside Permission rules, local checks (Claude's login status and agents, Codex's doctor) run only when you click and make no network request.
- The start card of a Claude chat shows MCP server health, plugin errors, skills and the output style.
- New Claude settings for the prompt cache (System prompt snapshot, per-machine prompt sections, Auto-compact window size) are off by default.

### Changed
- A Claude chat shows a "waiting for you" chip when the turn is paused on you, and compaction, automatic ones included, shows its real stage and outcome.
- A Codex turn you roll back is shown as rolled back in the chat, live and after a reload.
- Slash commands that only work in a terminal no longer appear in the chat's command picker, and status-bar menus stay on screen on a phone.

### Fixed
- A chat whose session ended no longer keeps showing a working chip, a compaction stage or in-progress dots.
- A plain folder inside a checkout on a remote host is no longer shown as an isolated git worktree.
- Turning the OpenCode background service off stops it fully, and a stuck service is stopped before a new one starts instead of being left running.

## 2.369.68 — 2026-09-07

### Changed
- Resuming, forking or restarting a conversation keeps its own model and effort; the instance default applies only to new sessions.
- Session Properties says whether the model and effort shown were your choice, the conversation's own, the instance default or the agent's default.
- Each account's quota panel names where its latest reading came from; a signed-out account's panel says since when it is stale.

### Fixed
- Usage readings are filed under the account a session actually uses after a pool switch, so a signed-out account no longer receives others' numbers.
- Readings filed under the wrong account in the past are moved to the right one or set aside when you update.
- Logging in again clears that account's login warnings in For you at once.

## 2.369.67 — 2026-09-07

### Added
- Manage Agents shows when an account's login expires or has signed out, next to its login button.
- For you warns 24 hours and 1 hour before an account's login expires, and again when it has expired; logging in again silences it.

### Changed
- The pool no longer moves conversations onto an account whose login has expired, signed out or is about to expire.

### Fixed
- An expired or signed-out login is named as such in notices, with a pointer to re-login in Manage Agents, instead of being reported as out of quota.

## 2.369.66 — 2026-09-07

### Changed
- Auto-resume writes fewer cards into the chat: retries and waits are not announced, and a switch card appears once per account it switches to.

### Fixed
- Auto-resume no longer fires again and again into a usage limit, adding a switch card each time; if you turned it off for that, you can turn it back on.
- A usage-limit refusal now marks the account that actually refused, so the pool no longer switches straight back to it.
- After a refused try, auto-resume waits longer each time and stops after three quick tries an hour, even across a restart.

## 2.369.65 — 2026-09-07

### Changed
- Your own message shows its text above a pasted image, live and after a reload.

### Fixed
- In a Codex chat, Steer all now shows a bubble for every message it sends into the turn, not just one.
- Reloading a Codex chat no longer deletes messages you sent more than once with the same text.
- A Codex message with an image no longer shows up twice after a reload.

## 2.369.64 — 2026-09-07

### Added
- In a Codex chat you can drag a queued message to reorder it, edit it in place, run one item now or run the whole queue.

### Changed
- A VibeSpace notice that arrives while Codex is working goes into the running turn instead of waiting in the queue; messages from other agents still queue.
- In OpenCode and other ACP agents, a VibeSpace notice that arrives mid-turn is queued and says it could not be steered in.

## 2.369.63 — 2026-09-07

### Fixed
- After Stop on an OpenCode or other ACP agent, the notice no longer asks you to re-send messages you never sent.
- Resuming a conversation no longer stops unrelated programs that only read its transcript, such as a tail -f of it.
- A remote conversation's cached history is no longer damaged by two updates at once, and a damaged copy is detected and repaired.

## 2.369.62 — 2026-09-07

### Changed
- Codex's ultra effort is shown as "ultra (multi-agent · reasoning xhigh)" when the model names its reasoning level.

### Fixed
- A Codex message's details now show the effort the turn really ran at, for example ultra, instead of the instance default.
- Changing effort in a Codex chat updates the status bar at once, and an effort you set with /effort survives the next resume.

## 2.369.61 — 2026-09-07

### Added
- While a Codex turn runs, Alt+Enter sends your message into the turn as a steer; Enter still queues it.
- A hint under the message box says what Enter and Alt+Enter do, shown only for agents that support them.
- On a phone, a bolt button beside Send steers your message while a turn runs.

### Fixed
- A message that could not be steered into a running Codex turn is now reported even if you answered a permission or reconnected during that turn.
- Session Properties no longer shows two "Config overrides" headers.

## 2.369.60 — 2026-09-07

### Changed
- With more than 8 queued messages the queue strip starts collapsed to one line with Steer all and a chevron to expand; your choice is remembered.

### Fixed
- A long message queue no longer covers the chat: it scrolls in its own box, so the messages and the message box stay on screen.

## 2.369.59 — 2026-09-06

### Changed
- The OpenCode background service is now a plugin under ⚙ → Plugins, off by default; Disable stops it and nothing starts it again.
- The first time you create, fork or open an OpenCode conversation, one dialog offers to enable the service; your answer is remembered on every device.
- While the service is off, the sidebar says stopped OpenCode conversations are hidden and offers Enable.

### Removed
- The setting that started the OpenCode background service automatically is gone; the plugin's switch replaces it.

## 2.369.58 — 2026-09-06

### Added
- A question from a Codex MCP server shows as a question card you can answer.
- Images that Codex generates show in the chat, and a Codex sleep shows a live countdown.
- Session Properties shows the response style in effect and whether it was your choice or a default.

### Changed
- A response style you pick in a Codex chat applies to the running conversation.

### Fixed
- Codex no longer silently replaces the personality set in your own Codex config with "pragmatic".
- A Codex turn no longer hangs on a request VibeSpace could not answer; an unsupported request is named in the chat.
- A session's response style survives a server restart.

## 2.369.57 — 2026-09-06

### Added
- When Codex sub-agents talk to each other, the chat shows a live count of messages and agents and how long ago the last one was.

### Changed
- The lock on an encrypted sub-agent message now explains that OpenAI encrypts it and that it cannot be read on this machine.

## 2.369.56 — 2026-09-06

### Fixed
- Update VibeSpace no longer fails at the install step when a stray link sits inside node_modules.

## 2.369.55 — 2026-09-06

### Changed
- Stop in a Codex chat now also drops every queued message, each marked "Removed (stopped)"; a queued agent or job message is delivered next turn.
- A queued message that was already running when you pressed Stop is marked as already run instead of removed.
- After you press Stop the button reads "Stopping…" until the turn ends, and a second Stop, from you or another device, simply waits for the first.

## 2.369.54 — 2026-09-06

### Fixed
- Scrolling up in a chat right after you switch back to its desktop no longer snaps back to the latest message.

## 2.369.53 — 2026-09-06

### Fixed
- Opening a Codex sub-agent's conversation no longer offers "Resume this session"; a note explains that it is read-only.

## 2.369.52 — 2026-09-06

### Added
- In a Codex chat, a message sent while a turn runs is queued and listed above the message box with Steer now, Remove and Steer all.
- When a queued message cannot be steered, VibeSpace says why and what happens to it next.
- In OpenCode and other ACP agents you can remove a queued message, and Stop marks dropped queued messages "Removed".

## 2.369.51 — 2026-09-06

### Fixed
- Switching desktops no longer makes a chat window that showed the latest messages jump into older history.
- The reason the OpenCode background service was stopped is shown once when you open VibeSpace, not on every check.
- When the OpenCode background service is unavailable, VibeSpace says plainly why.

## 2.369.50 — 2026-09-06

### Added
- A setting lets you turn off starting the OpenCode background service automatically.

### Changed
- An OpenCode background service that runs away is stopped, and you are shown why.
- The Codex sub-agent wait row now says what it is waiting for.

### Fixed
- The OpenCode background service no longer uses lots of CPU, memory and disk by indexing a whole folder such as /tmp.

## 2.369.49 — 2026-09-06

### Added
- Click a Codex sub-agent's name to open its conversation read-only; fold headers list the sub-agents involved and their message count.

### Changed
- Messages between Codex sub-agents show as compact one-line rows.

### Fixed
- Codex sub-agent reports show as their own sub-agent report cards instead of ordinary assistant messages, and no longer appear twice.
- A Codex sub-agent's error shows on its own row and no longer fails the main task.

## 2.369.48 — 2026-09-06

### Added
- Every image a tool looked at (Claude Read, Codex view_image and others) shows as a thumbnail you can expand and click to zoom.

### Changed
- Image cards stay visible when the tool cards around them fold, and a missing image says it is not available on this machine.

### Fixed
- Image thumbnails in Claude's Read cards now appear; they never showed before.

## 2.369.47 — 2026-09-06

### Fixed
- Some compressed Codex conversations no longer vanish from the sidebar, and one started in the same second as another is no longer missing.
- A Codex conversation keeps its name and folder when both a compressed and a plain copy of it exist.
- A remote Codex conversation's history is no longer damaged when its file on the host is compressed; damaged copies are repaired.
- Stop on an OpenCode or other ACP agent no longer sends a prompt it was still preparing, and Stop always clears the queued prompts.
- An ACP agent that exits before it starts is reported instead of leaving a blank window.

### Security
- Denying a permission request from an OpenCode or other ACP agent no longer lets the tool run.
- Text inside a plugin can no longer inject code into the tools VibeSpace gives agents, and a plugin's agent tools now need your consent.
- A plugin's file-access paths can no longer get around the protected folders, and reinstalling a different plugin under a trusted name asks again.

## 2.369.46 — 2026-09-06

### Fixed
- After you change a model's price or an account discount, usage costs and estimates for past periods use the new prices.
- A chat window whose folded messages do not fill the screen loads earlier history by itself instead of stopping short.

## 2.369.45 — 2026-09-06

### Added
- An expanded run of cards keeps a bar at the top of the chat while you scroll through it, with jump-to-start and Collapse.
- An expanded run is marked by a line down its side and ends with a Collapse line, so you can close it from the bottom.

### Fixed
- A folded run no longer counts a tool lookup as an MCP call; it says "tool lookups" instead.

## 2.369.44 — 2026-09-06

### Added
- Every web search and page fetch card shows its query in the card header, with the full text on hover.

### Changed
- Codex search and fetch cards are titled "Web search" and "Fetch page".

### Fixed
- Codex web search cards show the query and its results instead of an empty card.
- Web searches in conversations from the newest Codex versions appear in the chat instead of being missing.
- Finished Codex sub-agent activity shows as a Sub-agent card.

## 2.369.43 — 2026-09-06

### Added
- The message info popup in a Codex conversation shows the model, effort, token usage including reasoning tokens, and the billing account.

### Fixed
- The message info popup names the billing account (pool member, ChatGPT login, subscription or API key) when a message has no record of its own.
- A Codex sub-agent's messages and usage are listed under the sub-agent, with its parent named correctly, instead of under the parent.

## 2.369.42 — 2026-09-05

### Added
- Stopped OpenCode conversations on this machine appear in the sidebar and open with their history.
- You can fork an OpenCode conversation.

### Fixed
- A conversation whose history cannot be read shows an error with Retry instead of loading forever.
- Resuming an OpenCode conversation that is already running no longer starts a second copy of it.

## 2.369.41 — 2026-09-05

### Added
- Codex's "ultra" effort appears in the effort pickers when the model supports it, labelled as delegating to sub-agents at extra usage.
- A stopped Codex conversation whose history file is missing still opens read-only.
- Report a problem now also captures the history of Codex conversations.

### Fixed
- A forked Codex conversation shows the part of its parent's history it was forked from.
- Codex agent messages and sub-agent activity show as cards that fold with their neighbours instead of splitting folded runs.
- A Codex record VibeSpace does not recognise no longer breaks a folded run or drops the turn it belongs to.
- Web searches, shell commands and generated images in older Codex conversations now appear in the chat.
- A resumed Codex conversation keeps its reasoning effort instead of switching to another one.

## 2.369.40 — 2026-09-05

### Fixed
- When a pooled session hits a usage limit, the pool moves it to a usable account and auto-resume continues it at once, not minutes later.
- The pool judges a session by the account it is actually running on, not only the one it was last switched to.

## 2.369.39 — 2026-09-05

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.38 — 2026-09-05

### Added
- Plugins can add commands, menu items and keyboard shortcuts.

## 2.369.37 — 2026-09-05

### Fixed
- Updating or reinstalling a plugin starts its new version right away instead of after a delay.

## 2.369.36 — 2026-09-05

### Fixed
- VibeSpace no longer stalls for up to a minute while it computes usage estimates, which left windows stuck opening or loading.
- A chat window following the latest messages no longer jumps up into older history after a reconnect.

## 2.369.35 — 2026-09-05

### Changed
- A tool card for an image the agent read shows the image itself, or its size when there is no file to show.

### Fixed
- Conversations in which the agent reads many images no longer freeze the page or leave other windows stuck opening.

## 2.369.34 — 2026-09-05

### Added
- Images the agent looks at fold into runs like file reads, and the run summary counts them as image reads.

### Fixed
- A folded run's summary counts web searches instead of leaving them out.

## 2.369.33 — 2026-09-05

### Added
- Web searches and page fetches fold into runs; if you customised the card kinds that collapse, tick the new kind once.
- When a usage reading has no weekly reset time, the last known one is carried forward and marked ≈.

### Fixed
- Grep, Glob and LS cards fold with file reads instead of breaking the run around them.

## 2.369.32 — 2026-09-05

### Changed
- The sidebar hides sub-agent threads by default; showing all of them is a choice it remembers.
- Auto-resume's continue message appears as a labelled VibeSpace card instead of as your own message.

### Fixed
- A resumed Codex conversation keeps the model it last ran on, and a model you picked is no longer switched back.
- The Codex ⟳ button refreshes the Codex quota instead of Claude's.
- An account that has just reset shows its reset time as "not started" instead of "?".

## 2.369.31 — 2026-09-05

### Added
- Codex conversations stored compressed by newer Codex versions appear in the sidebar, open, and count in usage.
- Codex conversations on remote machines show their names and whether they are running, and Resume won't start a second copy of a running one.

### Fixed
- Having many Codex conversations no longer slows VibeSpace down every few seconds.

## 2.369.30 — 2026-09-05

### Added
- Install plugin… installs a plugin from a folder, a git URL, a .vsp file or a GitHub release.
- A plugin's ⋯ menu offers Show capabilities…, Update and Uninstall; a removed or replaced plugin goes to a trash folder instead of being deleted.
- Plugins can add their own settings and themes, and a trusted plugin can extend the interface directly.
- Tools that plugins give your agents also work on ssh hosts and paired devices.

### Security
- Turning on a plugin that asks for access first lists what it can reach in plain words, and asks again when that list changes.
- A plugin's server part can reach only the files it declared and start other programs only if it declared that; its network use is listed, not blocked.

## 2.369.29 — 2026-09-05

### Added
- OpenCode is a new agent you can start from New Session when it is installed here, with its build and plan modes and its own models.
- Settings has an OpenCode section for its default model, permission mode and extra arguments.
- Permission cards show the choices an agent offers, in its own order.

## 2.369.28 — 2026-09-05

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.27 — 2026-09-05

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.26 — 2026-09-05

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.25 — 2026-09-05

### Added
- The Plugins panel lists your plugins with their state and any errors, and lets you enable, disable, rescan and open their windows.

## 2.369.24 — 2026-09-05

### Added
- VibeSpace can load plugins: a plugin can add windows to the ⚙ menu, run its own server part and give your agents new tools.
- Plugin windows run sealed off from VibeSpace, and plugin tools never see your agents' credentials.

## 2.369.23 — 2026-09-05

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.22 — 2026-09-05

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.369.21 — 2026-09-05

### Added
- You can fork a Codex conversation.
- The billing switcher shows the quota of each Codex account.

### Fixed
- First-run setup counts your named and pooled Codex accounts, and offers Accounts & pool… for Codex too.
- The permission mode menu of a new Codex chat no longer offers Claude's modes.

## 2.369.20 — 2026-09-05

### Added
- Codex chats offer /compact, /review, /model and /effort, and show when the context is being compacted.

### Fixed
- A message you send to a busy Codex chat is queued to run after the current turn instead of being lost or mixed into it.
- Codex MCP tool calls, web searches and image views show while the turn runs instead of only after you reopen the chat.

## 2.369.19 — 2026-09-05

### Fixed
- Refreshing a Codex account's quota asks a running Codex session instead of running Claude's usage check.

## 2.369.18 — 2026-09-05

### Changed
- gpt-6-astra is first in the Codex model lists.

### Fixed
- Pasting images or large text into a Codex chat works, and what you type is no longer applied twice.
- Background Work notifications, agent messages and auto-resume notices show as cards in Codex chats.
- Codex account pools show their current account and members in Manage agents, and switch accounts automatically.
- Resuming a Codex conversation that is already running no longer opens a second copy of it.
- A Codex conversation is no longer named after the plugin suggestions Codex adds to the first message.

## 2.369.17 — 2026-09-05

### Changed
- Sandboxed Codex sessions now have network access, which the VibeSpace tools need; the file sandbox is unchanged.

### Fixed
- Codex sessions in default, safe or read-only mode can now use the VibeSpace tools for status, tasks, questions, jobs and messages.

### Security
- Codex terminal sessions in default mode run sandboxed instead of silently getting full access.

## 2.369.16 — 2026-09-04

### Fixed
- After an update or restart, reopening many chat windows no longer freezes VibeSpace for minutes; windows open one after another.
- A short server stall no longer disconnects your browser and leaves windows blank.
- Terminate always takes effect, even if the connection drops right after you press it.
- A session that ends while its window is opening says so instead of looking live.
- Notifications and messages that arrive while a window loads its history appear at the end, not in the middle of it.

## 2.369.15 — 2026-09-03

### Fixed
- A storage that had files written into its folder while disconnected reconnects; the files are moved to a ".stranded" folder and you are told where.
- Files, the editor and uploads refuse to write into the folder of a disconnected storage instead of writing onto the bare disk.
- A Task Group's context file is written once its storage is connected again instead of into the empty folder.

## 2.369.14 — 2026-09-03

### Fixed
- /design works again with Claude Code 2.1.257 and newer.

## 2.369.13 — 2026-09-03

### Fixed
- On a phone, the Task Groups tab shows small icons instead of one giant icon per screen.

## 2.369.12 — 2026-09-03

### Changed
- A Mac mounts a shared folder without macFUSE, falling back to macFUSE and then WebDAV.
- The rclone VibeSpace installed on a paired Mac is updated to 1.69; an rclone you installed yourself is left alone.

### Fixed
- When sharing a folder to a Mac fails, you see the real reason instead of only "daemon exited with error code 1".
- A mount point typed as ~/folder or with a trailing slash now works.

## 2.369.11 — 2026-09-01

### Added
- Published pages open without a connection, showing the last copy you loaded, with a brief "offline ready" badge.
- Published pages can store large data such as map tiles on your device.

## 2.369.10 — 2026-08-30

### Fixed
- On a phone, the desktop switcher shows each desktop's windows and counts right after a reload, including desktops you have not opened yet.

## 2.369.9 — 2026-08-30

### Fixed
- On a phone, switching desktops returns a chat window to its latest messages instead of an old position.

## 2.369.8 — 2026-08-30

### Added
- After you pick a style for the next resume, the style menu offers Restart now to apply it.
- Right-clicking a window's title offers Restart, Terminate, Resume, Locate in sidebar and Session properties.
- The sidebar card menu has Restart for live sessions, and Locate in sidebar opens, scrolls to and highlights the session.

## 2.369.7 — 2026-08-29

### Added
- Published pages can use your location (the browser still asks) and keep their own saved data across reloads.

## 2.369.6 — 2026-08-28

### Fixed
- When a session hits a limit, the account's usage is checked once more, so an outdated reading no longer makes it wait days for a reset.

## 2.369.5 — 2026-08-28

### Fixed
- In the Desktop window the pointer lands where you click at any UI scale, and the picture is sharper.

## 2.369.4 — 2026-08-28

### Fixed
- Sessions that hit a usage limit are again switched to a usable account and continued automatically, as they were before 2.369.0.

## 2.369.3 — 2026-08-28

### Fixed
- Switching desktops with many chat windows open no longer stutters while the windows are redrawn.

## 2.369.2 — 2026-08-28

### Fixed
- The page no longer freezes for seconds when it reconnects to the server with many chat windows open.

## 2.369.1 — 2026-08-28

### Fixed
- Selecting text in a dialog and letting go of the mouse outside it no longer closes the dialog and loses what you typed.
- Switching desktops with several chat windows open no longer freezes the page for a long time.

## 2.369.0 — 2026-08-27

### Changed
- Auto-resume waits until the account can really be used again; when the reset time is unknown, it checks usage instead of guessing.
- Just before continuing, auto-resume checks again and holds off if the account is still at its limit.
- A turn that finishes normally cancels a pending auto-resume.

## 2.368.34 — 2026-08-27

### Changed
- The auto-resume notice in the chat appears after 90 seconds, so a limit that clears itself right away is not announced.

### Fixed
- A session that hits a usage limit after a pool switch is waited on and continued again instead of being left stopped.
- Auto-resume uses the exact reset time from the limit message instead of guessing five hours ahead.

## 2.368.33 — 2026-08-27

### Fixed
- A session the pool already moved to a working account no longer announces a scheduled auto-resume.
- A pending auto-resume is cancelled as soon as the session produces output again, so no stray continue message is sent.

## 2.368.32 — 2026-08-27

### Fixed
- Auto-resume waits until all of an account's exhausted limits have reset, instead of continuing at the first reset and hitting the limit again.
- A limit message in the chat now schedules an auto-resume too.

## 2.368.31 — 2026-08-26

### Fixed
- Background tasks that finished while the agent was busy no longer show as running forever.
- A task result delivered while the agent was busy shows as a notification card, not as your own message full of markup.
- A Workflow resumed from an earlier run no longer leaves the original card running.
- The status bar's task list no longer drops most tasks while one is live.

## 2.368.30 — 2026-08-26

### Added
- Agent and Workflow cards show whether they are running or failed, and show the summary when they finish.
- Several running Workflows share one status bar chip with a row per run that opens its live view.

### Fixed
- Background agents, Workflows and background commands are still tracked after a restart or resume.
- Tasks from an earlier run of the agent no longer show as running forever.

## 2.368.29 — 2026-08-26

### Fixed
- Scrolling up in a conversation with many folded runs no longer shows a blank screen and jumps far back.

## 2.368.28 — 2026-08-26

### Fixed
- A pooled session waiting at a limit continues as soon as the pool moves it to a usable account.
- Auto-resume also counts the resets of the other accounts in a session's pool, not only the current one.
- Right before a scheduled auto-resume, the pool moves the session to whichever account is usable at that moment.

## 2.368.27 — 2026-08-26

### Fixed
- Auto-resume still waits for a nearer known reset when a limit message names one days away.
- When a reset is too far away to wait for, the chat says the session will not be continued automatically.

## 2.368.26 — 2026-08-25

### Added
- Messages from other agents reach Codex sessions right away: an idle one replies, a busy one reads them after its current turn.

### Fixed
- Codex usage limits are tracked again, so Codex pools switch away from exhausted accounts and reset credits update.

## 2.368.25 — 2026-08-25

### Added
- The usage popup shows each Codex account's reset credits, with ⟳ to re-read them from a running Codex session.

## 2.368.24 — 2026-08-24

### Changed
- The auto-resume chip now appears in Codex chats.

## 2.368.23 — 2026-08-24

### Fixed
- Codex fold summaries now name the files a patch touches in live sessions too, not only in history.
- Codex sub-agent cards no longer break folding when you have saved fold choices; Sub-agent orchestration is added to your saved choices by itself.
- Codex plugin and browser tool calls are shown as cards and fold as external tools instead of breaking a run of folded cards.

## 2.368.22 — 2026-08-24

### Fixed
- Codex fold summaries now list the files each patch writes, every file of a multi-file patch included.

## 2.368.21 — 2026-08-24

### Added
- A new Codex setting lets a session that hits its ChatGPT limit spend a stored reset credit before switching accounts or waiting; it is off by default.
- A successful reset continues the session on the same account; with no credit to use, the account switch or auto-continue wait follows as before.

## 2.368.20 — 2026-08-24

### Added
- In Manage Agents, the ChatGPT section has "+ Add pooled account…" to group several Codex logins into one account.
- When a Codex session on a pooled account hits a usage limit, it restarts on another member; if none can serve it, auto-continue waits for the reset.
- Codex usage readings now update live for the pool member in use.

## 2.368.19 — 2026-08-24

### Changed
- Card folding now works by kind for every backend: Codex command runs and patch writes fold like Claude's, under one set of checkboxes.
- A new Sub-agent orchestration kind, on by default, folds Codex agent cards and Claude's Agent and Task cards; a saved fold selection needs it ticked once.
- Codex command cards are shown like Bash cards, and a Codex session never lists Claude models when the model list cannot be loaded.

## 2.368.18 — 2026-08-24

### Added
- The usage popup shows the same estimated-now overlay for Codex accounts as for Claude accounts.

### Fixed
- Codex weekly usage is no longer shown as the 5-hour window, and a Codex limit that was hit now shows as used up.
- A Codex account's quota stays visible while the account is idle instead of disappearing after about two weeks.
- Usage from the Codex CLI login is no longer counted into your Claude login's cost.
- The cache-efficiency bar no longer shows a cache-write segment on views that hold only Codex usage.

## 2.368.17 — 2026-08-24

### Changed
- The output style and auto-continue settings now live in the Claude category of Settings.

### Fixed
- The Default output style dropdown no longer shows blank options.

## 2.368.16 — 2026-08-24

### Fixed
- Codex messages from sub-agent turns no longer break into garbled fragments; each message is shown whole.
- A Codex session's account row says ChatGPT login and no longer shows the Claude login's quota chips.

## 2.368.15 — 2026-08-24

### Added
- A Codex session announces each sub-agent it starts with a line naming the agent.

### Fixed
- Background tasks that finished no longer show as running forever; cards already stuck heal when the chat is reopened.
- Codex tool cards no longer stay stuck on pending; their output is shown.
- The context percentage of a Codex session started here is shown live instead of an unknown window size.

## 2.368.14 — 2026-08-24

### Fixed
- Spend on an account you use is no longer booked to a deleted account's leftover data, so it counts toward that account's quota estimate.

## 2.368.13 — 2026-08-24

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.368.12 — 2026-08-24

### Fixed
- Quota readings from a session just moved to another pool account are credited to the account actually billed, so an account's weekly usage no longer jumps.
- Limit banners and used-up marks from such a session also go to the account actually billed.

## 2.368.11 — 2026-08-24

### Fixed
- The Update dialog now runs the newest update script, so an install made before the history rewrite updates again instead of stopping.

## 2.368.10 — 2026-08-24

### Changed
- A fresh install downloads about 8 MB instead of 56 MB, because two large rclone files were removed from the repository's history.
- The update script recovers from this history rewrite by itself; if you update by hand, run git fetch origin && git reset --hard origin/master once.

## 2.368.9 — 2026-08-24

### Changed
- VibeSpace installs rclone at start-up when a storage mount needs it and none is on your PATH; your own rclone is never replaced.

## 2.368.8 — 2026-08-24

### Fixed
- Files in a OneDrive mount open again instead of failing with an IO error; existing installs update their rclone copy at start-up.
- A storage mount whose listings work but whose downloads are refused now says so and tells you to reconnect, instead of looking healthy.

## 2.368.7 — 2026-08-24

### Fixed
- Unmounting or re-authorizing a storage mount now really stops its old mount process, so a re-authorized mount no longer keeps failing reads.

## 2.368.6 — 2026-08-24

### Fixed
- A Drive, OneDrive or Dropbox mount whose sign-in has expired now shows a message and a Re-authorize button instead of looking healthy while files fail.

## 2.368.5 — 2026-08-22

### Changed
- The auto-continue chip clearly shows when it is on, with the accent color and an "auto" label, and has its own clock icon instead of an hourglass.

## 2.368.4 — 2026-08-22

### Fixed
- A resumed chat window's status bar now shows the output style and auto-continue state the session is really running.

## 2.368.3 — 2026-08-22

### Fixed
- The output style chip no longer shows your pick as pending for a session that is already running it.

## 2.368.2 — 2026-08-22

### Changed
- The pending output style chip uses an icon instead of an emoji, and auto-continue notices in the chat are plain text.

## 2.368.1 — 2026-08-22

### Added
- A picked output style that is not running yet shows as pending on its chip, with a tooltip naming the saved style and the running one.

### Fixed
- The output style you pick for a session now survives a resume, and a session's auto-continue set to off stays off.
- The chip names the style a session really started with, including one that came from your default.

## 2.368.0 — 2026-08-22

### Added
- Pick a chat session's output style (Concise, Explanatory, Learning or Proactive) from a chip in the status bar; it takes effect on the next resume.
- A new setting picks the output style for new sessions.
- Auto-continue: a chat session stopped by a usage limit can continue by itself when the limit resets; it is off by default, with a toggle in the status bar.
- Auto-continue tries switching pool accounts first, keeps waiting through a server restart and says in the chat when it is armed and when it fires.
- Auto-continue stands down when the session recovers first (a pool switch, a fresh reading or your own prompt) and never fires while the session is working.

## 2.367.3 — 2026-08-21

### Fixed
- When your VibeSpace is mapped to a public address, every link the UI gives you uses that address and follows at once when you map or unmap it.
- The design popover, the Publish page… dialog, published-page links in chat and the Ports panel service paths all hand out the mapped address.
- The device-pairing install command now uses the relay or public address, which the other machine can reach.

## 2.367.2 — 2026-08-21

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.367.1 — 2026-08-21

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.367.0 — 2026-08-21

### Added
- The Ports panel has a This VibeSpace row that publishes your whole VibeSpace at a public address through the relay, and unmaps it with one click.
- While mapped, share links, reverse mounts and remote agent installs use that address; unmapping returns to your setting, which is never overwritten.
- The row shows which address is in effect, and a mapping you asked for is restored when the server restarts.
- Publishing your VibeSpace at a public address is refused while sign-in is turned off, and the refusal says how to fix it.

## 2.366.1 — 2026-08-21

### Fixed
- Published design pages open over a plain http address such as a LAN name or IP, instead of hanging on "Loading artboard…".
- Share links given by an agent now work at whatever address you use to open VibeSpace, instead of naming this machine's hostname.
- The design chip's list of published pages is no longer empty.

## 2.366.0 — 2026-08-21

### Added
- A design chip in the chat status bar asks the agent to build a design canvas from your brief and publish it to your own VibeSpace instead of claude.ai.
- The design chip lists the session's published pages with Open, Copy link and Public or Private; a canvas there can be viewed and exported as PNG or PDF.
- Agents can publish an HTML page to your VibeSpace with the new vibespace-page tool, on remote hosts too; publishing the same file again keeps its link.
- The design popover has a public-link switch for the page the agent will publish, and offers Retry when the design kit is not ready yet.

## 2.365.0 — 2026-08-21

### Added
- When a conversation grows too long for the model, the chat shows a card explaining it with a Compact now button.

### Changed
- While a compaction runs, every device shows that it takes 1–2 minutes, and Stop asks you to confirm before canceling it.

## 2.364.1 — 2026-08-21

### Fixed
- Pasting a large image (over 1 MB) into a chat works again in every session instead of being refused with a request to terminate and resume.
- A refused paste now gives its real reason, such as the size or that the session is still starting.

## 2.364.0 — 2026-08-21

### Added
- Right-click an HTML file and choose Publish page… to host it on your VibeSpace at a stable link; it is private unless you make it public.
- Publishing the same file again keeps its link, and the same dialog republishes, unpublishes, copies the link or opens the page.
- A published page runs sealed off from VibeSpace, so it cannot reach your login or your workspace.

### Fixed
- A "Background Work" sender name in a message card now opens the Background Work panel instead of doing nothing.

## 2.363.2 — 2026-08-20

### Fixed
- Buttons and forms on pages opened through the web view's Proxy mode work again instead of hanging.

## 2.363.1 — 2026-08-20

### Changed
- A Background Work reminder no longer copies its text into your For you inbox unless the agent adds --notify-user; by default it wakes the owning agent.

### Fixed
- A message the server refuses to send, such as a paste that is too large, shows as a notice in the chat instead of turning the window into a Resume bar.

## 2.363.0 — 2026-08-20

### Fixed
- A Background Work reminder or an agent message now shows its card in the receiving chat as soon as it is delivered, naming the sender.
- A message held until an agent's next turn now shows its card when the agent receives it, instead of reaching the agent unseen.
- Message cards name the sender after a reload and no longer show the reply hint or boilerplate notes.

## 2.362.2 — 2026-08-20

### Fixed
- A message from another session now shows in the receiving chat while it is open, at the end of that turn, not only after a reload.

## 2.362.1 — 2026-08-20

### Changed
- In the Chinese interface, a session name quoted in a message card uses corner brackets instead of wide curly quotes.

## 2.362.0 — 2026-08-20

### Added
- Agents can message each other with vibespace-msg: list the sessions they can reach and send text into another session's conversation, on any machine.
- Agents in the same Task Group reach each other; in a Task Group's details you choose whether other groups can see or message it.
- A message for an agent that cannot be reached right now is kept and handed over at its next turn; a message to an idle agent starts a billed turn.
- In a message card the sender's name opens that session and right-click offers Open, Properties and Copy; a sender that is gone shows a notice.

## 2.361.6 — 2026-08-20

### Fixed
- A message card from another session names the sender instead of showing a socket path, and has its border again.

## 2.361.5 — 2026-08-20

### Added
- Each Background Work job has a Delivery log under Auto-notify showing where each notification went and whether it arrived.

### Fixed
- A Background Work reminder an agent scheduled for itself now wakes that agent's conversation, not only your inbox.

## 2.361.4 — 2026-08-20

### Changed
- A scheduled Background Work job that only prints a message now notifies on every run, so a simple reminder is no longer silent.

## 2.361.3 — 2026-08-20

### Changed
- Background Work jobs can be scheduled a relative time ahead, such as +2m, and a new job states when it will first run.

## 2.361.2 — 2026-08-19

### Fixed
- An account that hit its monthly spend limit shows its weekly usage as used up until the stated reset, so the pool no longer keeps picking it.

## 2.361.1 — 2026-08-19

### Fixed
- Image pastes into a chat session started before the last update are no longer lost; a very large one asks you to terminate and resume first.

## 2.361.0 — 2026-08-19

### Added
- A new setting, on by default, lets local Claude sessions report which account billed each request; turn it off to credit usage the old way.

### Changed
- Usage is now credited to the account each request was really billed to, so it stays right after a pool switch.

## 2.360.1 — 2026-08-19

### Fixed
- Setting the stop nudge to every stop (0 and 0) in Manage Agents' Agent instructions no longer turns back into 10 and 30 when you save.

## 2.360.0 — 2026-08-19

### Added
- A stopped session's right-click menu has Rescue transcript…, which repairs a conversation broken by an oversized message and keeps a backup.

### Fixed
- Pasting several large images into a chat no longer breaks the session and blanks its history.
- An oversized message is refused with a visible error instead of being written into the conversation.

## 2.359.1 — 2026-08-19

### Fixed
- The Ctrl+G external editor works again instead of freezing.

## 2.359.0 — 2026-08-18

### Added
- A path mount can be made public with the lock on its address row; you confirm the full URL first, and public mounts show an amber "public" chip.

## 2.358.0 — 2026-08-18

### Added
- When you publish a service through the relay you can choose a fixed subdomain; leaving it blank keeps the previous one, and it survives restarts.
- A "/" button on each Active forwards row serves an app that accepts a URL prefix under your VibeSpace address, behind your login, remote machines included.

## 2.357.0 — 2026-08-18

### Changed
- Background Work lives in the sidebar panel: job cards open in place with details, runs, the log and a form to answer a question, without opening a window.
- Background Work questions and notices in For you are grouped under the agent session that owns the job.

## 2.356.0 — 2026-08-18

### Added
- The process list has a PID column and a pause button for auto-refresh, so a row you are reading stays still.

### Changed
- The history charts sit above the process list, and the memory chart scales to your usage instead of the machine's total.

## 2.355.1 — 2026-08-18

### Fixed
- The process list no longer shows the ps command that refreshes it at the top of the CPU sort at 200%.

## 2.355.0 — 2026-08-18

### Fixed
- After a restart, resuming all stopped sessions includes the ones on your other desktops, not only the current one.
- Changing a pooled account's target now moves its running sessions too, not only new ones.

## 2.354.0 — 2026-08-18

### Added
- The System panel's process list is a full process manager: live CPU % per process, sorting by CPU, memory, PID, name or tree, and a filter.
- Expanding a process shows its command line and details with Terminate, Force kill, Pause, Resume and Copy; the result says if it is still running.
- The process manager works for paired machines and ssh hosts too; where CPU % can only be an average, the panel says so.

## 2.353.0 — 2026-08-18

### Changed
- Port scans label a port whose process belongs to another user, such as user:root, when the process itself cannot be read.

### Fixed
- Port scan results stay in the Ports panel when a notice arrives, and a new-port notice adds its ports to the list.
- A port that disappears and comes back no longer shows the new-port notice again and again.

## 2.352.0 — 2026-08-18

### Added
- Port scans name ports published by Docker containers.
- Active forwards rows show the tag of the Background Work service that created them.

## 2.351.2 — 2026-08-18

### Fixed
- A message from another session that arrives while the agent is busy now shows as a message card when you reopen the chat.

## 2.351.1 — 2026-08-17

### Fixed
- A Background Work job card shows the public link of a port you published from the Ports panel.

## 2.351.0 — 2026-08-17

### Added
- Agents can read the full manual of every VibeSpace agent tool with vibespace-docs.

## 2.350.0 — 2026-08-17

### Added
- Agents can read the full Background Work manual on demand, always matching your running version.

### Changed
- In For you, Background Work items have their own section after the session groups.
- A message card from another session has its own color bar, distinct from the agent's and notices.

### Fixed
- Answering a Background Work question clears its For you item, and removing a job clears all of its items.
- Stopping a Background Work job just as it starts no longer leaves it running.
- A scanned port that already has a forward shows a forwarded or published chip.

## 2.349.0 — 2026-08-17

### Added
- A scanned port that already has an active forward shows a forwarded or published chip with its public link, instead of another forward arrow.

### Fixed
- A message from another session or a Background Work reminder now shows in the chat as a card, instead of the agent starting a turn from nothing.

## 2.348.1 — 2026-08-17

### Fixed
- A For you item from a Background Work job shows the job's name, and clicking it opens that job's panel directly.

## 2.348.0 — 2026-08-17

### Changed
- A Background Work job that announces often now takes one line in an agent's updates, so finished and failed jobs are not crowded out.

## 2.347.0 — 2026-08-17

### Added
- Agents can subscribe to a Background Work job with a filter, so only matching notifications reach them.
- Agents can see a job's full setup and list the jobs they own or subscribe to.

## 2.346.0 — 2026-08-17

### Added
- A scheduled Background Work job can be set to notify on its successful runs too; by default a successful scheduled run stays silent.
- A job can announce that it found something worth telling, such as a news monitor spotting news, and the message reaches its conversation and subscribers.

### Changed
- When a conversation missed many job notifications, the shortened summary it receives now points to a file holding the full history.

## 2.345.0 — 2026-08-17

### Added
- Any conversation that can see a Background Work job can subscribe to its notifications, which covers every run of a scheduled job.

### Fixed
- The brief given to a job when it was created now appears in its completion and failure messages instead of being dropped.

## 2.344.2 — 2026-08-17

### Added
- An agent can switch a job's automatic notifications on, off or back to the default without recreating the job.

## 2.344.1 — 2026-08-17

### Fixed
- Local chat sessions started before 2.344.0 now receive Background Work notifications instead of losing them in a dialog nobody sees.
- A one-time job whose time was missed no longer repeats its missed-time message forever; it stops and can be started again.
- A failure reported right after a completion is no longer dropped; it reaches the conversation at its next turn.
- A job's detail no longer says "nothing sent yet" after a notification was delivered through the VibeSpace channel.
- Sessions on remote machines no longer start with the job notification settings meant for local sessions only.
- A second server started against the same data no longer overwrites your jobs when it shuts down.

### Security
- The sockets that carry notifications into sessions are now private to your user, and stale ones are removed at startup.

## 2.344.0 — 2026-08-17

### Added
- Background Work jobs now message the conversation that created them when they finish, fail, are parked, miss their time, ask you something or get your answer.
- An idle agent starts a new turn for such a message, billed like a prompt you typed; routine successful scheduled runs stay silent.
- Notifications are on by default; turn them off in Settings → Integration, per Task Group in the Task Group window, or per job.
- If the conversation is closed, its notifications wait and are handed to the agent when you resume it.
- Session Properties has a Background Work section showing whether notifications are on and why, and each job shows its last notification result.
- An experimental setting, VibeSpace channel (off by default), delivers job notifications to new local Claude sessions as channel events.

## 2.343.4 — 2026-08-17

### Fixed
- An agent polling an old run id of a scheduled job whose runs were merged now gets the merged record's id instead of "not found".

## 2.343.3 — 2026-08-17

### Changed
- Successful scheduled runs are now silent, for you and for the agents in the job's Task Group; only failures and runs waiting for you are reported.

### Fixed
- A scheduled job no longer adds a new card for every run; it keeps one card with a count of its runs.
- Existing piles of per-run cards are merged into one at startup, keeping the newest.

## 2.343.2 — 2026-08-17

### Fixed
- The reason a session ended is shown again, and model lock, stop-on-fallback and quota refresh from a live session work again.
- The model list refreshes again when an API key is set, and usage of workflow runs is counted again.
- SSH machines now move themselves to a WebSocket link when a public URL is set, which before this version never happened.
- Problem reports include your window layouts and their history again.
- A machine's exit-node toggle shows its real state, and a second click no longer sends the opposite value.
- Background Work items in For you open the Background Work window instead of a "session not found" message.

## 2.343.1 — 2026-08-17

### Fixed
- Plugin status updates and publishing a port no longer fail with an internal error.

## 2.343.0 — 2026-08-17

### Added
- The Ports panel recognizes a port opened by a registered Background Work service, names it, and skips the new-port message.
- A service started with --publish gets a port forward and, when frp is set up, a public URL on its job card; both go away when it stops.

### Fixed
- Publishing a port to a public URL works again instead of failing with "public URLs are not available on this instance".

## 2.342.2 — 2026-08-17

### Fixed
- Agents in a Task Group are now told about Background Work, so they can create jobs too.

## 2.342.1 — 2026-08-17

### Added
- Background Work has its own item in the activity rail, with a badge counting failed, waiting and running jobs.
- You can create a job yourself with + New in the Background Work window.

### Changed
- The Background Work window is redesigned, with cards colored by state, counts per section, a summary line and a clearer detail view.

### Fixed
- A resumed session now finds its Background Work jobs in its starting context, and each message carries only new job updates.

## 2.342.0 — 2026-08-17

### Added
- Background Work: agents can run long tasks, keep services up and schedule jobs that outlive the conversation, on this machine for now.
- Kept-up services come back after a server restart, restart after a crash and are parked after repeated crashes.
- Scheduled jobs run at an interval, on a cron schedule or at a set time; a missed run is reported, never silently skipped.
- A job can ask you something in a small form window and read your answers.
- Each job has view and control access by session, Task Group or everyone, and you can lock a job so agents cannot change its access.
- The Background Work window (⚙ → Background Work) lists jobs with run history, their brief, access controls and log tails with secrets hidden.
- The window also lists, read-only, any systemd or crontab entries an agent set up by hand.
- Jobs run without your login credentials, and commands aimed at AI vendor endpoints or credential files are refused.

## 2.341.1 — 2026-08-17

### Fixed
- Mounts, terminals and checks on paired devices, and installing the device agent over SSH, work again instead of failing with "Cannot find module".

## 2.341.0 — 2026-08-16

### Added
- The code editor has a reload button and watches the file: an unedited file reloads itself, an edited one shows "File changed on disk".
- Reloading an edited file always asks before discarding your changes; a file on an SSH machine is checked when you return to its tab.
- Viewer windows for images, video, PDFs, spreadsheets and documents have a floating reload button that shows the file's current contents.

## 2.340.3 — 2026-08-16

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.340.2 — 2026-08-15

### Fixed
- Quota readings from Claude's own rate-limit messages are captured again, so pool switching and quota estimates use them.

## 2.340.1 — 2026-08-15

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.340.0 — 2026-08-15

### Fixed
- Estimated quota use between readings is more accurate during bursts of heavy use, where it read too low.
- Model-specific weekly caps such as Fable are now updated from Claude's own rate-limit messages.
- Usage made with the machine's own Claude login now counts toward the estimate for the subscription it belongs to.

## 2.339.4 — 2026-08-15

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.339.3 — 2026-08-15

### Fixed
- Moving or overlapping windows no longer redraws every large chat underneath them, easing the page freezes seen on Windows.
- Problem reports now include the version of the page that sent them.

## 2.339.2 — 2026-08-15

### Fixed
- A chat no longer shows "thinking" forever after a server restart when its turn had already ended.
- Some sessions now keep their goal, to-do list, running agents and output across server restarts instead of losing them each time.

## 2.339.1 — 2026-08-15

### Fixed
- Moving or resizing the browser window no longer freezes the page or pages a chat through its history.

## 2.339.0 — 2026-08-15

### Changed
- The For you badge shows separate counts for urgent, high and other items, each in its own color.

## 2.338.0 — 2026-08-15

### Fixed
- Typing past three lines in the chat box no longer freezes the page or pages the chat back through its history.
- A long chat no longer freezes for seconds when new messages arrive or stream in.
- Very long code output is drawn up to 3000 lines, with a note for the rest, instead of building it all at once.
- After a server update, chat windows reload one after another instead of all at once.
- With many terminals open, only 12 use graphics acceleration, so opening more no longer stalls the page or slows older terminals.

## 2.337.3 — 2026-08-15

### Changed
- The usage popup's note about the machine's Claude login no longer tells you to run /login; it explains the quota is merged and nothing is needed.

## 2.337.2 — 2026-08-13

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.337.1 — 2026-08-13

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.337.0 — 2026-08-13

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.336.1 — 2026-08-13

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.336.0 — 2026-08-13

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.335.1 — 2026-08-13

### Fixed
- The server starts again after updating; the previous version crashed at startup.
- When a pool member fails to sign in, every conversation on it moves away promptly instead of waiting a minute each.
- When a pool's default account moves, every session using the default restarts on the new one, not only the one that hit the problem.
- A pool member marked as failing to sign in is cleared only by a real re-login.
- Removing the last chosen member of a pool no longer opens the pool to all your logged-in accounts.
- A tool's output that mentions an authentication error no longer takes an account out of the pool.

## 2.335.0 — 2026-08-13

### Changed
- A pool now moves off a member that is banned, out of credit or whose login expired, even with automatic switching off, and tells you.

### Fixed
- Deleting an account now removes it from its pools at once and moves the sessions billing to it onto another member.
- Resuming a conversation whose account was deleted uses the machine's own login with a notice instead of failing.

## 2.334.1 — 2026-08-13

### Fixed
- Recent and History no longer stay broken when the machine picked there was removed; they switch back to Local and tell you.

## 2.334.0 — 2026-08-13

### Changed
- With quota refresh set to Auto via the CLI, idle accounts are also refreshed after 30 to 60 minutes, and unread accounts get a first reading.
- An account whose quota refresh keeps failing is retried less and less often.

## 2.333.0 — 2026-08-13

### Changed
- If you re-login an account as a different login, the login moves to the account it belongs to or to a new entry, and the old account keeps its history.

### Fixed
- Manage Agents shows the hook status again instead of saying it cannot read it.

## 2.332.0 — 2026-08-13

### Added
- An account's ⋯ menu has "Re-login on this machine…" (or "Log in on this machine…" when signed out), keeping its place in pools.
- The login reports success only once the sign-in has finished, and shows the error if it fails.

## 2.331.0 — 2026-08-13

### Fixed
- After a restart, the offer to resume interrupted sessions covers every desktop, and each session returns to its own desktop.

## 2.330.2 — 2026-08-13

### Fixed
- A pool whose chosen member is logged out now starts sessions on another logged-in member instead of failing every resume.
- When every member of a pool is logged out, the error says so and points you to Manage Agents.

## 2.330.1 — 2026-08-13

### Fixed
- The app starts again instead of staying on a blank loading screen; the previous fix was incomplete.

## 2.330.0 — 2026-08-13

### Fixed
- The app no longer stops on a blank loading screen, a problem since 2.327.0; the fix is completed in 2.330.1.
- The device daemon no longer retries its self-upgrade every few seconds forever, which could use a lot of memory.

## 2.329.0 — 2026-08-12

### Added
- A new quota refresh mode, Auto via the CLI, keeps quotas current by running Claude's own /usage in the background; the default stays manual.
- It refreshes within minutes during heavy use, less often when use is slow, and never touches idle accounts.

## 2.328.1 — 2026-08-12

### Changed
- The usage popup's notice that the machine's Claude login expired now says this is normal with pooled accounts and warns against /logout.

## 2.328.0 — 2026-08-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.327.0 — 2026-08-11

### Changed
- The quota ⟳ refresh can now use Claude's own /usage panel, so accounts without a live session refresh too, model caps like Fable included.

### Fixed
- A chat following the latest messages no longer pages up into history on its own.
- A chat you are reading back through no longer jumps toward the latest messages without you scrolling.

## 2.326.0 — 2026-08-11

### Fixed
- Building a fresh install no longer fails the first time.

## 2.325.0 — 2026-08-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.324.0 — 2026-08-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.323.0 — 2026-08-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.322.0 — 2026-08-11

### Fixed
- A chat that shows the agent replying but receives nothing for two minutes now reconnects and catches up, instead of waiting until you type.

## 2.321.0 — 2026-08-11

### Added
- When the browser suspended the page, VibeSpace notices on wake, catches up and tells you how long the page was suspended.

## 2.320.0 — 2026-08-11

### Fixed
- After a server restart, remote machine lists show their last known sessions at once instead of staying empty for up to a minute.

## 2.319.0 — 2026-08-11

### Added
- Claude terminal sessions on remote machines now report their quota readings, like local ones.
- An optional setting, Local session discovery via device daemon (off by default), keeps a slow home folder from stalling the server.

## 2.318.0 — 2026-08-11

### Added
- An optional setting, Local sessions via device daemon (off by default), runs new local chat sessions under the device daemon instead of dtach.

## 2.317.0 — 2026-08-11

### Changed
- Sessions run by the device daemon keep updating their model, usage and to-do list when the link to the session drops for a moment.

## 2.316.0 — 2026-08-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.315.0 — 2026-08-11

### Added
- Conversations in one pool can now bill different members, each placed on an account with quota for the model it runs.
- When one model's cap is spent, only the conversations running that model move; the others in the pool stay put.
- Usage is attributed per conversation, and the billing badge shows the account this conversation actually uses.

## 2.314.0 — 2026-08-11

### Fixed
- The System panel shows a containerized remote machine's own memory limit instead of its host's, and a Mac's memory in use like this machine's.

## 2.313.0 — 2026-08-11

### Fixed
- A pool with no usable member now always tells you, whichever way it got stuck, and tells you again an hour later if it still is.
- The notice names what is spent and what is still available, such as one model's weekly cap against the 5-hour and 7-day quota.

## 2.312.0 — 2026-08-11

### Fixed
- A pool whose current account is out of quota now switches to a member that still has quota instead of staying on the spent one.
- A pool with no usable member now tells you, naming the best remaining member, instead of staying silent until you hit a limit.
- The System panel no longer shows memory stuck at 100%; it shows memory in use, with the total and the cache listed underneath.
- Memory history recorded before this version keeps its old, inflated values; only new readings use the corrected measure.

## 2.311.0 — 2026-08-11

### Changed
- Once its agent answers, an SSH machine moves itself to a WebSocket link when a public URL is set; this is on by default in Settings → Integration.
- A failed move is reported and leaves the machine on SSH, and each machine can opt out.

## 2.310.0 — 2026-08-11

### Changed
- Remote session lists update themselves when they change, and an unreachable machine shows an error while keeping its last known list.

## 2.309.0 — 2026-08-11

### Fixed
- Terminating a session on a remote machine now updates its Recent list at once instead of showing it as live until you refresh.

## 2.308.0 — 2026-08-11

### Fixed
- Paging through chat history with touch, the scrollbar or the keyboard no longer bounces back toward the latest messages.

## 2.307.0 — 2026-08-11

### Fixed
- Scrolling up through chat history no longer jumps back toward the latest messages after a page loads.
- A limit hit by a session outside a pool no longer moves the pool off its account.

## 2.306.0 — 2026-08-11

### Fixed
- Scrolling up through a chat's history no longer yanks the view back to the latest messages about once a second.

## 2.305.0 — 2026-08-11

### Fixed
- A pool now sees when an account's Opus or other model's weekly cap is spent and switches away from it.
- With several pools, a limit hit in one pool no longer switches another pool's account.
- A pool set to manual is no longer switched automatically, and deleting a pool stops its automatic switching.
- Some requests from remote machines are no longer counted twice in live usage.

## 2.304.0 — 2026-08-11

### Fixed
- Two sessions started at the same moment can no longer share their saved session data.

## 2.303.0 — 2026-08-11

### Fixed
- Sessions restarted together, such as after a pool account switch, no longer take on another session's name, folder, account or conversation.

## 2.302.0 — 2026-08-11

### Fixed
- Sessions created at the same moment, as multi-agent tools do, no longer overwrite each other's name, conversation or billing account.

## 2.301.0 — 2026-08-10

### Fixed
- Paging up in a busy chat window no longer bounces back to the newest messages every second.
- Loading older messages while scrolled to the very top of a chat keeps the message you were reading in place.

## 2.300.0 — 2026-08-10

### Fixed
- A usage limit hit while the VibeSpace server is down or restarting no longer leaves pooled sessions stuck on the spent account; the pool still switches.

## 2.299.0 — 2026-08-10

### Changed
- Usage on a remote machine, including sessions started outside VibeSpace and workflow runs, now reaches the Usage window and the pool within seconds.

## 2.298.0 — 2026-08-10

### Changed
- A quota refresh for an account logged in on another machine now runs on that machine, so its login token is never used from the server.

### Security
- A credential sent to a paired device is private to your user from the moment it is written, with no moment when others on that machine could read it.

## 2.297.0 — 2026-08-10

### Changed
- When a machine that was using an account goes offline, the pool treats that account as more used and switches away sooner rather than too late.
- Resuming a conversation finds the machine it belongs to even when its history was never opened from this server before.

### Fixed
- Usage an account spends on another machine now counts toward that account's usage estimate.
- A remote session using that machine's own login no longer raises this machine's login estimate for a while and then drops back.

## 2.296.0 — 2026-08-10

### Added
- ⚙ → Restore a previous layout… puts your windows back on the desktops they were on before something moved them; the restore itself can be undone.
- A Report a problem capture now records which windows were moved between desktops and which desktop each window was on.

## 2.295.0 — 2026-08-10

### Fixed
- Switching a pool's account no longer piles every restarted session onto the desktop you are looking at; each window returns to its own desktop.

## 2.294.0 — 2026-08-10

### Changed
- The billing row in a remote reply's message details now names the account it was billed to as well as the machine.

### Fixed
- Per-account cost now includes what ran under that account on other machines instead of leaving it out.
- Message details no longer say remote usage is collected every 15 minutes; it now arrives within about a minute.

## 2.293.0 — 2026-08-10

### Changed
- Scrolling far back in a very large remote conversation now fetches only what you see, and searching all of it fetches only the matches.

## 2.292.0 — 2026-08-10

### Changed
- Opening, paging and searching a remote session's history now runs on the machine that holds it, sending only what is shown instead of the whole file.
- Remote machines now work out their own session lists; a machine that cannot be reached shows a warning instead of failing silently.

## 2.291.0 — 2026-08-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.290.0 — 2026-08-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.289.0 — 2026-08-10

### Changed
- Chat sessions now update their quota readings from the CLI's own replies instead of only showing the last known value.
- When a chat session hits a usage limit, the pool now marks that limit as spent and reacts at once.

### Fixed
- A limit hit by a remote session under that machine's own login is now recorded for that login instead of this machine's.

## 2.288.0 — 2026-08-10

### Fixed
- Sessions on a busy paired machine with a slow disk no longer stall each time its session list is refreshed.

## 2.287.0 — 2026-08-10

### Changed
- Usage on a remote machine, including Codex turns and terminals started outside VibeSpace, reaches the Usage window and message details within a minute.
- A paired machine's session list now refreshes when something changes there.

### Fixed
- Codex usage on remote machines is now recorded in the usage history instead of vanishing.

## 2.286.1 — 2026-08-10

### Fixed
- Clicking the minimap in a tool-heavy chat now lands on the message you clicked instead of about 20 messages earlier.
- Jumping to a search result in such a chat lands on the right message too.

## 2.286.0 — 2026-08-10

### Fixed
- Usage from a paired machine is no longer lost when the connection drops while it is being collected.

## 2.285.0 — 2026-08-10

### Fixed
- The message details of a past tool call now show when it actually ran instead of when the chat was reloaded.

## 2.284.4 — 2026-08-10

### Fixed
- Forking a conversation that is still running, here or on a remote machine, no longer stops the original session mid-turn.

## 2.284.3 — 2026-08-10

### Changed
- Usage from remote sessions reaches the Usage window and message details about a minute after each turn instead of up to 15 minutes later.

## 2.284.2 — 2026-08-10

### Added
- When the API is failing and the CLI retries, the chat spinner says so with the attempt and error, such as API retrying (3/10, HTTP 500).

### Fixed
- Resuming a conversation on this machine now first stops any other process still writing it, so two sessions cannot write one conversation.

## 2.284.1 — 2026-08-10

### Changed
- The model menu's built-in entries no longer show a context size that may be wrong; the status bar shows the real one.

### Fixed
- Message details now name the billing account for every reply, including replies shown live and remote ones, not only replies loaded from history.

## 2.284.0 — 2026-08-10

### Changed
- The account switcher now says clearly whether an account uses its own login held on a machine or is that machine's own login.
- UI scale now ranges from 60% to 200% and UI font size from 75% to 175%.

### Fixed
- Message details now name a remote reply's machine login, or the session's account when nothing better is known, instead of a stuck or missing billing row.
- The model menu now always lists Fable 5, Opus 5, Sonnet 5 and Haiku 4.5, not only models that once ran in a local terminal.
- In Customize mode the workspace dims visibly on dark themes, and the taskbar's pill stays visible with the taskbar docked at the top.
- Right-clicking an extra toolbar row now opens its bar menu instead of the browser's own menu.
- Items in the bottom extra row no longer resize with the taskbar and match the same items in the top row.

## 2.283.0 — 2026-08-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.282.0 — 2026-08-10

### Fixed
- A hung disk path on a paired machine no longer freezes that machine's sessions; the stuck operation fails after a few seconds instead.

## 2.281.0 — 2026-08-10

### Changed
- Manage agents now reads a paired machine's agent CLIs and logins the same way as this machine's, so the two can no longer be reported differently.

## 2.280.0 — 2026-08-10

### Fixed
- A tool call that arrives both live and from saved history now shows as one card instead of two.

## 2.279.2 — 2026-08-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.279.1 — 2026-08-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.279.0 — 2026-08-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.278.0 — 2026-08-10

### Fixed
- A session gets the same name on every machine, and one whose first message was cut off is no longer left without a name.
- A paired machine no longer shows a running session that is not there when an old process id was reused by another program.

## 2.277.0 — 2026-08-10

### Added
- A context file too large to sync now shows a notice naming the file and the machine it will not reach.

### Fixed
- Context folder files up to 16 MB (1,000 files) now reach paired devices, which silently stopped at 2 MB or 400 files before.

## 2.276.1 — 2026-08-10

### Fixed
- The refresh button in the usage popup now spins only its icon instead of the whole button.

## 2.276.0 — 2026-08-10

### Added
- When resuming a conversation stops another process that was still writing it, a message now tells you how many it stopped.

## 2.275.0 — 2026-08-10

### Fixed
- Typing a backend name such as codex in the session filter now matches remote sessions too, not only local ones.
- File Properties shows the size of a folder on a remote machine again.
- Opening a relative file path from a conversation on a remote machine now says it cannot be looked up there instead of file not found.

## 2.274.0 — 2026-08-10

### Fixed
- On remote machines with a dash shell, VibeSpace's agent tools no longer fail to start because Node was not found.

## 2.273.0 — 2026-08-10

### Changed
- Sessions of an unreachable machine are labelled last known with their age instead of looking like a fresh scan.
- Opening a session, picking an account or browsing files on a slow machine now shows it is loading, or that the machine could not be reached.
- When a session on a slow machine takes too long to open, the message says it may still be loading instead of telling you to reload the page.
- The interface is now fully translated into Chinese and Japanese.

### Fixed
- A machine picker that failed to load when the page opened now retries instead of staying empty until you reload.
- Actions that fail on the network now show an error instead of silently looking as if they worked.
- The session list no longer empties when one refresh fails; after repeated failures it says it may be out of date and since when.
- Terminating several sessions at once now also stops marked remote sessions and says how many it skipped, instead of claiming all stopped.
- A remote machine that cannot be scanned keeps its cached sessions instead of showing Scanning sessions over ssh… forever.
- In the file explorer, a slow remote listing no longer replaces the folder you moved on to, and drag-copying files shows progress.
- Scrolling far back, the minimap and full search in a large remote conversation now read that conversation instead of coming back empty.
- A failed remote View Log now says why, and a failed Task Group load is reported instead of leaving the board empty.

## 2.272.0 — 2026-08-10

### Added
- If VibeSpace cannot check that no other process is writing a conversation before resuming it, you now get a warning.

### Fixed
- Resuming a conversation on a slow remote machine no longer kills the conversation still running there; you get an error you can retry instead.
- Terminating a session on another machine now tells you when the stop could not be confirmed, instead of implying it stopped.
- A brief connection drop to a paired device no longer stops usage collection from all machines until a restart.
- A chat or terminal on a paired device no longer stays blank forever when the connection drops while it opens.
- The quota refresh now says a machine is unreachable instead of claiming it has no login token.

## 2.271.0 — 2026-08-10

### Fixed
- Starting or stopping a session on a slow remote machine no longer freezes the whole VibeSpace server for up to 20 seconds.
- Usage from workflow agents on remote machines is now counted in the usage history and estimates.

## 2.270.0 — 2026-08-10

### Fixed
- The usage estimate now rises within seconds while a workflow runs instead of lagging minutes behind the real usage.

## 2.269.0 — 2026-08-10

### Changed
- A macOS subscription kept in the Keychain is marked this machine only: it is never exported or sent to another machine, and says why.

### Fixed
- Adding a named Claude subscription on macOS now completes its login instead of staying not logged in forever.

## 2.268.9 — 2026-08-10

### Added
- In Manage agents → Machines, a folded machine shows its connection (paired devices) and its login's tightest quota at a glance.

### Fixed
- The theme editor no longer copies your unsaved edits into another base theme's defaults when you switch base theme and save.

## 2.268.8 — 2026-08-10

### Fixed
- Adding a new OneDrive mount now works instead of failing with a confusing rclone error.
- Re-authorizing a OneDrive or other non-Google mount now names the right provider and actually saves the new sign-in.

## 2.268.7 — 2026-08-09

### Added
- Rows in the Agents roster show when their tightest quota resets, and each usage donut's tooltip shows its own reset time.

## 2.268.6 — 2026-08-09

### Added
- Reset times in the quota popup now carry a live countdown, such as Tomorrow 3:00 · in 1d10h50m.

## 2.268.5 — 2026-08-09

### Changed
- Account lists show pools first, then subscriptions, then API keys, by name, in Manage agents, the billing switcher and New Session.

## 2.268.4 — 2026-08-09

### Changed
- With named or pooled accounts in use, the machine-wide Log in button moves into the Add account menu so it no longer looks like the main action.

## 2.268.3 — 2026-08-09

### Removed
- The Set up both… entry is gone from the Anthropic Add account menu.

## 2.268.2 — 2026-08-09

### Changed
- The pool now switches away from a weekly limit only when 5% is left (3% at the latest), keeping 10% for the 5-hour limit, so weekly quota is used more fully.

## 2.268.1 — 2026-08-09

### Changed
- The 5-hour usage estimate now treats cache reads as nearly free, which brings it much closer to the real reading.

## 2.268.0 — 2026-08-09

### Changed
- The 5-hour usage estimate is more accurate: it now learns that cache writes use up the limit more slowly than other usage.

## 2.267.4 — 2026-08-09

### Changed
- The first-run setup's Claude card has an Accounts & pool… button, and named or pooled accounts count as ready without the machine-wide login.

### Fixed
- Manage agents says a machine login has expired or was never set up, instead of always blaming idleness.

## 2.267.3 — 2026-08-09

### Fixed
- The live usage estimate no longer counts an active conversation's requests twice, which could show about double the real usage and mislead the pool.

## 2.267.2 — 2026-08-09

### Fixed
- New sessions get VibeSpace's agent tools, status line and hooks again after a recent update moved them to the wrong place.

## 2.267.1 — 2026-08-09

### Changed
- Manage agents no longer says Claude Code is not logged in while named or pooled accounts carry your sessions; it says how many are in use.

### Fixed
- The billing switcher and New Session show a pool with its current account instead of API or API key undefined, and disable it for remote machines.
- On a phone, the quota chip includes model weekly limits, and the window switcher names the pool and its current account.

## 2.267.0 — 2026-08-09

### Fixed
- Quota estimates no longer run high after a limit message; they are recomputed from every earlier reading.
- The quota preview beside each account in the Switch billing menu shows the current estimate instead of an old reading that disagreed with other displays.
- A chat on a paired device no longer freezes for good after the device's connection drops; it recovers once the device dials back in.
- A tab keeps receiving settings changed in other tabs after you change a setting in it, instead of ignoring them until you reload.
- A stale tab no longer undoes stars, renames or session settings made in your other tabs; it can only overwrite what it changed itself.
- Resuming with an account you picked bills that account, instead of reattaching a remote session still billed to its old account.
- With a pool as your default account, a new session on a remote machine uses that machine's own login.
- A chat that reconnects after a long retry shows the live conversation again instead of a stale view.
- A session in a remote folder now shows under the same Task Group on the task board as everywhere else.
- Excel, CSV and Word files and archives now open on remote machines too.
- Agents on a paired device now get the context folder synced there, instead of being pointed to files that do not exist on it.
- A login token set in a remote machine's shell profile no longer silently bills your remote sessions to that login.
- Terminate now stops an ssh session that was reattached to a claude still running on its machine.
- A terminal session on an unreachable ssh machine no longer retries the connection every second forever.
- Running `code file.txt` in a local terminal opens VS Code again instead of hanging.

## 2.266.2 — 2026-08-09

### Fixed
- The signed-out warning for the machine's own CLI login now says it expired from disuse and that named accounts keep working.

## 2.266.1 — 2026-08-09

### Added
- The Message metadata popup (right-click a message's left strip) names the account that billed the message and the pool it went through.

### Fixed
- ⟳ quota refresh works for an account linked to the machine login, and says "No valid token" only when the account truly has none.
- The account pool no longer flips between two accounts on every check, losing both prompt caches; after a switch it stays three minutes unless it runs out.

## 2.266.0 — 2026-08-09

### Changed
- The account pool now sees usage within seconds as sessions, subagents and workflow agents spend it, so a fast burn no longer outruns it.

### Fixed
- The pool reads the freshest quota of an account linked to the machine login, instead of a reading frozen hours earlier.
- A limit message that names a model, such as Fable, now marks that model's weekly quota as spent, not the 5-hour one.

## 2.265.0 — 2026-08-09

### Fixed
- The Usage window now counts what workflow and subagent runs spend, including runs from before this update.
- Quota estimates no longer run several times too high.

## 2.264.0 — 2026-08-09

### Changed
- Report a problem now includes each open chat window's recent scroll movements (never message content), so a jumping view can be diagnosed.

## 2.263.0 — 2026-08-09

### Added
- Quota displays show an estimate of current use between readings: a hatched span in the usage popup, a light arc on the taskbar pies and Agents donuts.

### Changed
- The account pool now switches on estimated use, and a pool with Hot switch on leaves an account below 10% left so a long workflow is not cut off.
- A pool with Auto-switch on re-checks every 60 seconds, not only when a turn ends.

### Fixed
- The account pool now switches on a limit message worded "You've hit your…" or raised by a workflow agent, instead of missing both.
- A pooled account shows in Agents with its own icon and its current account's usage, instead of looking like an API key.
- Two nearly empty accounts no longer make the pool switch back and forth on every check.

## 2.262.0 — 2026-08-09

### Changed
- Manage agents has three tabs, Accounts, Machines and Instructions; each machine is a collapsed card that is only checked when you open it.

## 2.261.0 — 2026-08-09

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.260.0 — 2026-08-09

### Added
- In chat sessions, Claude's limit message now marks that quota as spent, so a pool with Auto-switch on moves off that account at once.

### Changed
- ⟳ quota refresh asks a running chat session billed to that account for its usage when there is one, instead of calling the usage service directly.

## 2.259.0 — 2026-08-08

### Changed
- The account pool first uses the account whose weekly quota resets soonest; with Hot switch on it moves to a sooner reset ahead of time.

## 2.258.0 — 2026-08-08

### Changed
- The Switch billing menu keeps a steady width, with each account's usage lined up in one right-hand column.

## 2.257.1 — 2026-08-08

### Fixed
- Adding a subscription opens its login terminal again instead of doing nothing.

## 2.257.0 — 2026-08-08

### Added
- A pooled account's ⋯ menu has Members… to choose its subscriptions; All subscriptions also includes ones you add later.
- The ⚙ quick settings gain UI scale and UI font size, each set separately on every device.

### Changed
- Locking a conversation's model no longer turns fallback off; after a fallback turn, your next message tries the locked model again.
- The locked-model badge shows its lock as an icon in the badge's own colors.

### Fixed
- Unlocking a conversation's model in one tab now shows in your other tabs too.

## 2.256.0 — 2026-08-08

### Added
- The model badge's menu can lock a Claude conversation to its model, refusing a silent fallback to another model; the lock survives resume and restarts.
- The Usage window shows how much went through each pooled account (By pool), while the spend stays on the real account.

## 2.255.0 — 2026-08-08

### Added
- + Add account offers Add subscription via long-lived token… to add a subscription straight from a token.

### Fixed
- A pooled account shows as a pool chip naming the account it currently bills, instead of looking like an API key.
- Adding an account updates Manage agents at once, without reopening it.

## 2.254.0 — 2026-08-08

### Changed
- The top bar fits its rows with no empty band, and dragging its edge now scales its contents: drag up for a compact bar and a larger desktop.

### Fixed
- Resetting the top bar's size now reaches your other devices too.

## 2.253.1 — 2026-08-08

### Changed
- The long-lived token dialog explains plainly what the token is meant for and that it still bills your subscription.

## 2.253.0 — 2026-08-08

### Added
- A Claude subscription can hold a long-lived token (⋯ → Long-lived token…), making it usable on remote machines and paired devices without copying its login.
- Accounts with a long-lived token are tagged, turn amber under 30 days left, and an expired token is refused with how to renew it.
- ⟳ quota refresh cannot read usage through a long-lived token; usage captured from that account's own sessions still shows.

### Security
- Long-lived tokens are stored encrypted, and a stray one in the environment is removed from every session so it cannot bill silently.

## 2.252.2 — 2026-08-07

### Fixed
- A top bar or taskbar resize is no longer undone when a client viewing another desktop switches desktops.

## 2.252.1 — 2026-08-07

### Fixed
- A resized top bar keeps its height after you release the mouse, reload the page or switch themes.

## 2.252.0 — 2026-08-07

### Added
- A pool can switch by itself to the member with the most left when its account is under 5% (⋯ → Auto-switch when nearly exhausted).
- Hot switch (no restart) lets a pool change accounts without restarting the conversations on it.

## 2.251.0 — 2026-08-07

### Added
- Pooled accounts: one switchable billing identity over your signed-in Claude subscriptions (+ Add account… → Add pooled account…, Linux only).
- ⋯ → Switch target moves a pool to another member and restarts its conversations; usage is always counted on the real account.
- A pooled account bills sessions on this machine only; the Switch billing menu and New Session dialog say so for a remote session.

## 2.250.1 — 2026-08-07

### Added
- The top bar can be resized by dragging its bottom edge (double-click to reset), and its height syncs to your other devices.

### Fixed
- Right-clicking a desktop preview that you moved into the top bar shows its Rename and Delete menu again.

## 2.250.0 — 2026-08-07

### Added
- After a restart, one popup offers to resume all the interrupted sessions at once.
- Drag a desktop preview onto another to reorder your desktops.

### Fixed
- The desktop right-click menu no longer opens off the screen when the taskbar is at the top.
- Stage desktop previews now show a window's attention blink and the flash that points it out.

## 2.249.1 — 2026-08-07

### Fixed
- Ctrl+K finds a session by several words of its name, and a better-matching stopped session is no longer pushed off the list by live ones.

## 2.249.0 — 2026-08-07

### Fixed
- Adding a subscription that is already on the list no longer merges the two while either has a running session, which could switch its billing mid-turn.
- Refreshing the session list no longer briefly stalls the server on machines running many sessions.

## 2.248.0 — 2026-08-06

### Added
- An ssh machine can be upgraded to dial-out with one click, so it connects to VibeSpace itself and avoids ssh hangs; ssh stays as the fallback.
- The upgrade is refused if the machine cannot reach VibeSpace, and removing dial-out takes its installed service off the machine again.

## 2.247.4 — 2026-08-06

### Fixed
- Clicking a session card flashes its window's desktop preview when the window is on another desktop.

## 2.247.3 — 2026-08-06

### Fixed
- Resuming a remote session finds a claude still running there, including one started fresh rather than resumed, and reattaches to it.

## 2.247.2 — 2026-08-06

### Fixed
- Resuming an ssh session with its machine selected reattaches the claude still running there instead of killing and restarting it.

## 2.247.1 — 2026-08-06

### Fixed
- Resuming an ssh session reattaches a claude that survived there, instead of killing it along with its work in progress.

## 2.247.0 — 2026-08-06

### Fixed
- On a device with a flaky link, file browsing, autocomplete, mounts and port forwards give up or fall back within seconds instead of hanging for minutes.
- A connection timeout to such a device no longer risks crashing the server.

## 2.246.2 — 2026-08-06

### Fixed
- The sidebar's remote session scan no longer hangs for minutes on a flaky link; it falls back to the last known sessions within seconds.

## 2.246.1 — 2026-08-06

### Added
- The Helm chart can set a priority class so a VibeSpace pod is not the first one evicted on a busy cluster.

## 2.246.0 — 2026-08-05

### Added
- Remote → Add machine accepts ssh keys with a passphrase, unlocking them once on import and storing them without it, instead of failing to connect later.
- Pairing a device no longer needs Node installed: the installer downloads and checks its own copy when the machine has none.
- A device that cannot reach nodejs.org downloads Node through your VibeSpace instead.
- The device installer says why when it cannot provide Node, for example on Alpine or 32-bit Windows, and never installs a download that fails its checksum.

### Changed
- A wrong passphrase reopens the key dialog with your key still pasted, and .ppk keys or truncated pastes get clear instructions.

### Fixed
- The device installer finds a Node installed with nvm instead of saying Node is missing.
- Agent tools and hooks work on a paired device that has no Node of its own.
- Windows devices reconnect after a reboot.
- A device paired through the relay gets an install command it can actually reach.
- An error while adding a machine now shows a message, and a passphrase key in an imported config is skipped with the reason.

## 2.245.2 — 2026-08-05

### Changed
- The Switch billing menu also shows model quotas such as Fable, colored like the quota donuts.
- A machine's ⟳, Log in on host… and Import its key actions now sit in its row's ⋯ menu.

### Fixed
- Quota donuts in the Agents list line up in one column again, and a refresh error shows as a single line.

## 2.245.1 — 2026-08-05

### Added
- Each account in the Switch billing menu shows its 5-hour and weekly quota use, and how old the reading is.

## 2.245.0 — 2026-08-05

### Added
- Refresh all in Manage agents refreshes the quota of every account and machine login at once, with any failure shown on its row.

### Changed
- Manage agents shows this machine's full account list and one section per remote machine listing only the accounts usable there, with their quota.
- The usage popup's Remote hosts section moved into Manage agents; Full overview → opens it.

### Fixed
- An unreachable machine is shown as unreachable instead of offering Install, and Codex accounts show on remote machine views again.

## 2.244.4 — 2026-08-05

### Fixed
- Agent hooks and tools work on remote machines where Node is installed with nvm.

## 2.244.3 — 2026-08-05

### Fixed
- An account signed in on another machine now says where it is signed in, instead of "never finished signing in".

## 2.244.2 — 2026-08-05

### Changed
- Testing an account held on a machine explains that /status shows the machine's own identity while the tested account is the one billed.

### Fixed
- Agent hooks on remote machines no longer fail with "node: not found".

## 2.244.1 — 2026-08-05

### Fixed
- Account rows name the machine a login is on instead of showing its internal id.

## 2.244.0 — 2026-08-05

### Fixed
- The Switch billing menu, New Session dialog and Manage agents agree on which accounts can run on each machine, matching what a session really uses.
- A session's account for later resumes is saved from the account it actually started with, not the one requested.

## 2.243.2 — 2026-08-05

### Fixed
- A remote session started for a specific account bills that account even after the machine signs in with a different login.
- Testing an account on a remote machine no longer says "not signed in" from out-of-date information.

## 2.243.1 — 2026-08-05

### Fixed
- Test in Manage agents runs the account it names, even after the machine's own login has changed.

## 2.243.0 — 2026-08-05

### Added
- The System panel adds a Loop lag chart next to Memory and CPU.

### Fixed
- A billing switch that fails no longer saves that account for later resumes, so resuming the session by hand works again.

## 2.242.0 — 2026-08-05

### Fixed
- The whole server no longer freezes for seconds at a time while the session list refreshes.

## 2.241.2 — 2026-08-05

### Fixed
- Busy machines no longer stall briefly every 30 seconds while local ports are checked.

## 2.241.1 — 2026-08-05

### Fixed
- A dying connection to a remote machine no longer crashes the whole server.

## 2.241.0 — 2026-08-05

### Fixed
- Switching billing no longer leaves a session stuck on terminated without restarting it.
- Picking an account that is the machine's own login keeps its name on the badge and in the Switch billing menu, instead of showing CLI login.

## 2.240.3 — 2026-08-05

### Fixed
- Every open tab reloads itself after a server update, not only the first one.

## 2.240.2 — 2026-08-05

### Fixed
- Picking an account that is the remote machine's own login in the Switch billing menu now works instead of failing as not logged in.

## 2.240.1 — 2026-08-05

### Fixed
- The Switch billing menu and Manage agents agree on which account a machine is logged in as after it signs in with a new one.

## 2.240.0 — 2026-08-05

### Fixed
- The Switch billing menu disables accounts that never finished signing in and says why.
- Switching billing on a remote session waits for it to stop before resuming, so the window no longer just dies.
- The Report a problem Capture button shows progress and explains a failure instead of looking frozen.

## 2.239.2 — 2026-08-05

### Fixed
- The billing switcher no longer greys out every subscription right after a page reload; the open menu updates once it has checked the machine.

## 2.239.1 — 2026-08-05

### Fixed
- The Report a problem dialog now shows its Capture button, so you can actually send a report.

## 2.239.0 — 2026-08-01

### Changed
- Report a problem… also saves the running processes and the state of every conversation on this machine and on each remote machine your sessions use.
- The dialog asks you to capture before you try to fix things, so resuming, killing or restarting afterwards no longer destroys the evidence.

## 2.238.1 — 2026-08-01

### Changed
- A problem report also records which conversations are briefly blocked from resuming and which sessions each remote machine was last seen to have.

## 2.238.0 — 2026-08-01

### Added
- ⚙ → Report a problem… saves what the page and the server were doing in the last few minutes, takes a note from you and gives you a short id to pass on.
- Typed text and message contents are never recorded, and a second snapshot is added two minutes later for a problem that is still happening.

## 2.237.3 — 2026-08-01

### Fixed
- Manage agents → Test no longer says a linked subscription isn't signed in on a machine whose own login is that account.

## 2.237.2 — 2026-08-01

### Fixed
- Connecting a CephFS mount no longer fails with "/sbin/modprobe: not found" on the newer container image.

## 2.237.1 — 2026-07-31

### Fixed
- Update works again; since 2.235.1 it refused to run on healthy installs and told you to change file ownership.
- If you are on 2.235.1 to 2.237.0, run git pull once in the VibeSpace folder, after which Update works from the app again.

## 2.237.0 — 2026-07-31

### Changed
- When a resume is held back by the retry cooldown but the conversation still exists, a dialog offers to retry now instead of a quiet bar at the bottom.

## 2.236.1 — 2026-07-31

### Fixed
- Conversations started before your container's user name changed resume again instead of failing with "No conversation found".

## 2.236.0 — 2026-07-31

### Fixed
- Picking a subscription now works on machines whose Claude settings use apiKeyHelper, instead of silently staying on API billing.

## 2.235.1 — 2026-07-31

### Fixed
- Update no longer fails with a bare "Permission denied" when files were left owned by root; it tells you the command that fixes it.

## 2.235.0 — 2026-07-31

### Added
- When the server falls behind for minutes, a notice says it is slow and that your sessions are not dead.

### Changed
- Opening and scrolling very large conversations no longer slows the whole server down.

## 2.234.1 — 2026-07-31

### Fixed
- When the server is slow, open windows keep reconnecting instead of turning read-only with "The session no longer exists on the server".
- If a window does give up after about two minutes, its message says whether the server is just slow or may have restarted.

## 2.234.0 — 2026-07-30

### Added
- Settings → Chat → Enter sends on touch devices brings back Enter-to-send on phones and tablets.

### Changed
- On phones and tablets, the keyboard's Enter key adds a new line; send with the ▶ button.

## 2.233.2 — 2026-07-30

### Fixed
- A subagent's View Log no longer shows the parent conversation's messages above the agent's own.

## 2.233.1 — 2026-07-30

### Fixed
- A finished background agent's card says it finished, with its message count, instead of "responding" forever.

## 2.233.0 — 2026-07-30

### Fixed
- The background-task popup no longer piles up finished tasks: its chip counts running ones, and finished ones show under Recently finished.

## 2.232.4 — 2026-07-30

### Fixed
- The task board's Import button now actually shows its icon instead of an empty space.

## 2.232.3 — 2026-07-30

### Fixed
- The task board's Import button is now an icon button with a tooltip instead of an empty dashed square.

## 2.232.2 — 2026-07-30

### Changed
- Changing Task Group auto-style order also updates an open Task Group detail window right away.

## 2.232.1 — 2026-07-30

### Added
- Settings → Sidebar → Task Group auto-style order picks whether textures appear from the first groups or only after the solid colors run out.

## 2.232.0 — 2026-07-30

### Changed
- Automatic Task Group styles vary lightness and line texture from the first groups, so nearby groups look clearly different; existing auto colors change once.

## 2.231.3 — 2026-07-30

### Fixed
- Creating a Task Group no longer shows "Task Group not found".

## 2.231.2 — 2026-07-30

### Fixed
- Automatic Task Group colors no longer start repeating after many groups, and colors already assigned stay the same.

## 2.231.1 — 2026-07-30

### Changed
- A Task Group's automatic color never changes during its life, and even three groups get clearly different colors.
- A new group reuses a deleted group's color, and automatic colors stay away from colors you picked by hand.
- Existing automatic colors change once at the next server start, when every group gets its place in the new color order.

## 2.231.0 — 2026-07-30

### Added
- A Task Group's detail window lets you pick a texture (Auto, Solid, Dashed, Dotted, Diagonal) as well as a color.

### Changed
- Task Group textures also show on the task board's left strip.

## 2.230.2 — 2026-07-30

### Changed
- Automatic Task Group colors gain dashed, dotted and diagonal line textures on the flat view's color bars once you have many groups.

## 2.230.1 — 2026-07-30

### Changed
- Automatic Task Group colors now differ clearly in hue or lightness, and adding a group rarely changes the colors of the others.

## 2.230.0 — 2026-07-30

### Added
- A Task Group without a chosen color gets its own automatic color, the same on every device.
- You can pick any color for a Task Group, the preset palette grows to 18 colors, and choosing no color keeps a group grey.

## 2.229.3 — 2026-07-30

### Changed
- The background-task wakeup card shows a clock icon that matches the rest of the interface.

## 2.229.2 — 2026-07-30

### Fixed
- When a background task wakes an agent, the chat shows a card naming the task instead of a "You" message full of raw markup.

## 2.229.1 — 2026-07-29

### Fixed
- Scrolling up or down through a long chat's history no longer jumps by a big chunk.

## 2.229.0 — 2026-07-29

### Added
- Manage agents warns when a container rebuild would undo claude's updates and offers Install persistent copy, which new sessions use after the next restart.

### Changed
- A container starting without a persistent claude installs one in the background, so a rebuild no longer silently reverts claude or what its model aliases mean.

## 2.228.3 — 2026-07-29

### Fixed
- The sidebar no longer jumps back to the top when you expand a card after scrolling.
- One broken session record no longer leaves whole folders in the sidebar empty.

## 2.228.2 — 2026-07-29

### Added
- Click a pasted image's chip in the chat input to see it full-screen before you send it.

## 2.228.1 — 2026-07-29

### Added
- The "host reconnecting" chip's tooltip shows the last connection error, such as a timeout.

### Fixed
- A remote machine's row no longer shows Ready while new connections to it fail; it says the network path changed.

## 2.228.0 — 2026-07-29

### Added
- Settings → Claude → Disable model fallback makes a flagged message stop the turn instead of silently switching to another model.
- A turn stopped this way shows a notice with the reason, and you can rephrase and resend to continue.
- In sessions started before you turned it on, a fallback is interrupted and a message names both models.

## 2.227.12 — 2026-07-29

### Fixed
- An agent's npm install no longer skips dev dependencies, and a dev server it starts no longer takes VibeSpace's own port.
- "Task Group operation failed" now says what failed, with the server's status.

### Security
- Agent sessions no longer see the instance password, storage credentials and other server secrets in their environment.

## 2.227.11 — 2026-07-29

### Fixed
- Update no longer stops with "local changes would be overwritten" on an instance that had built VibeSpace before.

## 2.227.10 — 2026-07-28

### Fixed
- When the relay is not set up, its panel names the missing field, such as the relay token, instead of only "relay not configured".

## 2.227.9 — 2026-07-28

### Changed
- Launching skill cards now fold with the working cards around them instead of breaking the fold; you can turn this off in Card kinds that collapse.

### Fixed
- Foldable cards no longer flash at full size before folding while a reply streams in.

## 2.227.8 — 2026-07-28

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.227.7 — 2026-07-28

### Fixed
- A long-running Bash card no longer shows a message count and an empty View Log; it shows how long the command has been running.

## 2.227.6 — 2026-07-28

### Fixed
- The notice for a safety-check model switch names both models instead of "? → ?", and its details start with the reason.

## 2.227.5 — 2026-07-27

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.227.4 — 2026-07-27

### Fixed
- When a flagged message is retried on another model, the chat shows a notice naming both models and why; your model setting stays the same.
- The notice for a model switch after an overload is shown in your language.

## 2.227.3 — 2026-07-27

### Added
- A failed resume keeps the conversation's history readable and offers Try resuming anyway.

### Fixed
- A resume failing with "No conversation found" no longer tells you to close a conversation whose transcript still exists; it says it is not lost.

## 2.227.2 — 2026-07-25

### Changed
- Creating a mount point that needs more permissions uses passwordless sudo when available, and otherwise shows the commands to run.

### Fixed
- Empty folders left behind after unmounting or removing a storage mount are now removed.
- Moving a mount to a folder you cannot write fails in the dialog with the reason, and the mount keeps running as before.
- A CephFS mount point that cannot be created now says why.

## 2.227.1 — 2026-07-25

### Fixed
- Resume in a read-only window with incomplete session details now explains why instead of doing nothing.

## 2.227.0 — 2026-07-25

### Added
- If a resumed conversation's folder was deleted, you can recreate it empty and resume; the agent is told its earlier files are gone.

## 2.226.3 — 2026-07-24

### Added
- The System panel has a machine picker showing the memory, disk, load and top processes of your remote machines.

### Fixed
- The System panel's history charts appear again, with values on hover and 1h, 24h and 7d ranges.
- Leaving the System panel no longer stops the other sidebar panels from opening.

## 2.226.2 — 2026-07-24

### Added
- Google Drive, Gmail and other cloud sign-ins show a link you can copy into another browser where the account is signed in.

### Fixed
- A blocked sign-in popup now says it was blocked instead of claiming a page opened.

## 2.226.1 — 2026-07-23

### Changed
- Stopped, tmux and external session cards show a mode badge too; on a stopped card, the dimmed badge is the mode Resume will use.

## 2.226.0 — 2026-07-23

### Changed
- Starting an agent session in a folder that doesn't exist fails with the reason instead of silently starting in your home folder; terminals still open there.
- When an agent CLI exits with a known error, such as not being logged in, the window says why the session ended.
- Problems found by the server's background checks show as notifications on every open VibeSpace page.

### Fixed
- Broken agent hooks repair themselves within six hours and tell you; running sessions pick up the fix after a restart.

## 2.225.2 — 2026-07-23

### Fixed
- Resuming a remote session no longer fails with "No conversation found" because the machine's name ended up in its folder path.

## 2.225.1 — 2026-07-23

### Fixed
- A second VibeSpace started from a temporary folder no longer takes over your agent hooks, which stopped working once that folder was gone.

## 2.225.0 — 2026-07-23

### Added
- Hovering a session card's icon opens a legend that explains each corner badge: backend, mode, connection and custom settings.

### Changed
- Stopped session cards no longer show a dim connection dot.

## 2.224.1 — 2026-07-23

### Changed
- A session's custom settings show as a small purple dot at its icon's bottom-left instead of a gear pill; hover it for the details.

## 2.224.0 — 2026-07-23

### Changed
- Session cards fit narrow sidebars better: connection status is a dot on the icon, and star and archive stack in a small column.
- In a very narrow sidebar, chips shrink to icons and less important badges hide so the title stays readable.

## 2.223.4 — 2026-07-22

### Fixed
- Stars, renames and archives no longer vanish from a tab opened while the server restarted, and a later change can no longer erase them.

## 2.223.3 — 2026-07-22

### Fixed
- Manage agents' Update and login buttons no longer fail with "command not found" when your login shell's PATH misses the CLI's folder.

## 2.223.2 — 2026-07-21

### Fixed
- After a refresh, the sidebar highlights the panel that is actually shown, with its matching title.

## 2.223.1 — 2026-07-21

### Added
- Click a top-process row in the System panel to see its full command.

### Changed
- The System panel's history charts show values on hover and are no longer redrawn under your cursor.

## 2.223.0 — 2026-07-21

### Added
- The System panel shows memory and CPU history charts for the last hour, day or week, kept across restarts.

### Removed
- The daily cost chart added to the System panel in the previous version is removed again.

## 2.222.0 — 2026-07-21

### Added
- The System panel shows a 14-day daily cost chart with totals, and Open Usage… opens the full Usage window.

## 2.221.0 — 2026-07-21

### Fixed
- Resuming a conversation on a paired device reuses its still-running agent instead of starting a second one.
- A paired device's terminal that reconnects after a restart says it is a new session instead of looking like a continuation.
- Forwarded ports' public addresses, folders shared with paired machines and agents' tools on a paired device reconnect by themselves after a restart or failure.
- A copy or move cut off by a restart never leaves a half-written file under the final name, and an interrupted extraction or transfer says so.
- A chat message sent while the connection is down keeps its draft and warns you, and a failed image paste shows a message.
- Permission answers, pending Ctrl+G editor requests and live subagent logs survive a server restart.

## 2.220.0 — 2026-07-21

### Fixed
- Your other devices follow the Stage's main window even when it was staged before its session had fully started.
- After the container's user name changes, conversations, mounts, layouts and Task Groups move to the new home folder by themselves.
- Remote chat sessions whose agent kept running through a server restart are reconnected automatically at startup.

## 2.219.1 — 2026-07-21

### Added
- A remote session whose machine can't be reached shows a host unreachable chip; messages you send are delivered when it comes back.

## 2.219.0 — 2026-07-21

### Fixed
- Sessions on paired devices now survive a server restart.
- Resuming a conversation that another agent still has open no longer loses the new turns from its history.
- A failed resume no longer makes the window vanish on refresh; it shows the history with a Resume button.
- Terminating a restored remote session now also stops the agent on the remote machine.
- After a restart, an agent's todo list and a resumed /goal come back, and settings are refreshed when you reconnect.
- After a reconnect, an open chat no longer silently misses the messages that arrived while it was away, even in a very large conversation.

## 2.218.0 — 2026-07-21

### Fixed
- Resuming a remote conversation from an old window now runs it on its machine instead of failing with "No conversation found".
- If the conversation's agent is still running on that machine, the resume attaches to it instead of starting a second copy.
- When a session's machine is down, only the first window waits for the connection to time out; the others show the saved history at once.

## 2.217.1 — 2026-07-21

### Fixed
- A "Create failed" window now shows which conversation it was for, with its full id and folder.

## 2.217.0 — 2026-07-21

### Fixed
- After the server loses its sessions, saved chat windows show their history with a Resume bar instead of opening blank.
- A remote session's saved history shows even while its machine is down.

## 2.216.0 — 2026-07-21

### Added
- A System panel in the sidebar shows memory, disk, load and the biggest processes, and its icon warns when memory runs high.
- At 80% container memory every open page gets a warning naming the biggest consumer, so you can act before the whole container is killed.

### Fixed
- A run of cards you expanded no longer stays expanded forever as new cards join it while you follow the live chat.

## 2.215.3 — 2026-07-21

### Added
- MCP tool calls fold with the other working cards (on by default in Card kinds that collapse), and the fold summary counts them and names the server.

## 2.215.2 — 2026-07-21

### Changed
- MCP tool cards show a short tool name with a server label instead of the raw identifier, which stays in the tooltip.

## 2.215.1 — 2026-07-20

### Changed
- Sharing a folder onto a machine refuses a folder that already mirrors that same machine and tells you to open it there directly.

### Fixed
- Sharing a folder from a stalled storage mount onto a machine no longer freezes the server; it asks you to reconnect the storage first.

## 2.215.0 — 2026-07-20

### Added
- Copying or moving files in the file explorer shows live progress with a Cancel button, also between machines.

## 2.214.1 — 2026-07-20

### Fixed
- Sharing folders to or from a paired machine no longer ends in a bare "HTTP 502"; a stalled link gives a clear error after a time limit.

## 2.214.0 — 2026-07-20

### Changed
- Reading or writing an agent's memory file shows as a Memory read or Memory update card with just the file name.

## 2.213.3 — 2026-07-20

### Changed
- Codex memory files are recognized as memory too, so they fold with the memory kind.

## 2.213.2 — 2026-07-20

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.213.1 — 2026-07-20

### Added
- Reading and writing an agent's memory files is its own choice in Card kinds that collapse, folded by default.

### Changed
- Built-in tool cards such as TaskCreate or web search show readable, translated names; the raw name stays in the tooltip.

## 2.213.0 — 2026-07-20

### Added
- Settings → Chat → Card kinds that collapse picks which cards fold (thinking, Bash, file reads, file writes), and open chats re-fold at once.

### Changed
- A folded group's header shows counts per kind, the files touched and how many steps failed.

### Fixed
- Show hook cards in chat now also hides the Stop-hook reminder card.
- Switching compact mode re-renders open chats, so cards no longer look broken after the switch.

## 2.212.1 — 2026-07-20

### Fixed
- The Write and Read labels on file cards are translated like Edit's.

## 2.212.0 — 2026-07-20

### Added
- Right-clicking a title bar opens a full window menu: Switch window, Move, Minimize, Move to Desktop and Close, plus Rename… and Task Groups for sessions.
- Title-bar "Switch window" scope chooses whether that submenu lists overlapping windows, this desktop's windows or all windows.
- Taskbar window menus also offer Rename… and Task Groups.

### Fixed
- Disabled entries in a submenu no longer run when clicked.
- The Chinese labels for vendor and machine show their intended translation, and window menus are fully translated.

## 2.211.0 — 2026-07-20

### Added
- Settings → Integration can turn off Inject Task Group context and each agent tool (vibespace-status, vibespace-ask, vibespace-task) on its own.

### Changed
- Agents are not taught a tool you turned off, and turning off vibespace-status also stops its end-of-turn reminder.

## 2.210.0 — 2026-07-20

### Changed
- When an agent logs progress with vibespace-task, it is reminded to also put anything you need in its chat reply.
- Setting the Stop nudge's staleness and cooldown minutes to 0 makes the bookkeeping reminder run after every turn.

## 2.209.0 — 2026-07-20

### Fixed
- Going from the Stage to a normal desktop and back no longer piles sessions on top of each other.
- A window opened while on the Stage gets a place of its own on the desktop when you leave, instead of sitting at the Stage's slot.
- Adding, renaming or deleting a desktop on another device no longer pulls your Stage windows onto a normal desktop.
- Switching desktops while on the Stage now leaves the Stage cleanly instead of mixing its windows into a desktop.

## 2.208.0 — 2026-07-20

### Changed
- With a remote machine chosen, New Session lists your subscriptions, marking those using that machine's login and greying out unusable ones.

### Fixed
- A subscription logged in on a paired device can now be used for sessions on that device.

## 2.207.1 — 2026-07-20

### Fixed
- A session that ended before it saved any transcript is no longer resumed again and again; VibeSpace says there is nothing to resume.

## 2.207.0 — 2026-07-20

### Added
- ⚙ Diagnostics now records when sessions start, exit or are killed, and flags a conversation started three times within ten minutes.
- Diagnostics also records usage-limit hits, model fallbacks, refused permission-mode switches and failed connection checks to your machines.

## 2.206.2 — 2026-07-20

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.206.1 — 2026-07-20

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.206.0 — 2026-07-20

### Fixed
- A terminal whose program exits no longer leaves a black window; it says "Session ended" and, for an agent session, offers Resume this session.

## 2.205.0 — 2026-07-20

### Added
- Logging in to an account whose email matches one already in Manage agents merges it into that account instead of adding a duplicate.

### Fixed
- Duplicate entries of the same account merge by themselves the next time you open that machine in Manage agents.

## 2.204.0 — 2026-07-20

### Changed
- With a machine selected, "+ Add account…" offers your existing subscriptions first, so logging one in there never creates a duplicate.

### Fixed
- An account logged in only on a remote machine shows "logged in on <machine>" in the local view instead of "not logged in".

## 2.203.0 — 2026-07-20

### Fixed
- An account logged in on a remote machine can now run sessions there, instead of failing with "subscription not logged in".
- Such an account no longer shows "not logged in" next to "logged in on <machine>", and Test works for it.

## 2.202.1 — 2026-07-20

### Changed
- The API-key tag reads "master held by VibeSpace", so it no longer looks as if every machine holds its own master copy.

## 2.202.0 — 2026-07-20

### Added
- An account's ⋯ menu has "Show key…", which reveals its API key with a Copy button so you can save it elsewhere.

### Changed
- In Manage agents, an account's origin and note tags sit on their own line, and API-key accounts carry a "master copy" tag.

## 2.201.2 — 2026-07-20

### Fixed
- The confirmation for removing an API-key account is translated and says clearly what is deleted: the master copy and the copies on machines.

## 2.201.1 — 2026-07-20

### Changed
- Removing an API-key account warns that the key is deleted everywhere and the Anthropic Console cannot show it again, so save it elsewhere first.

## 2.201.0 — 2026-07-20

### Added
- A key imported from a machine shows a "from <machine>" tag; it is an independent copy you can use anywhere.
- Every account can have a short note (⋯ → Set note…), shown as a tag on its row.

## 2.200.0 — 2026-07-20

### Fixed
- With a machine selected, "Add subscription" now logs in on that machine instead of this one, and the account shows "logged in on <machine>".

## 2.199.0 — 2026-07-20

### Added
- A subscription's ⋯ menu offers "Log in on <machine> as this account…", so several accounts can be logged in on one machine side by side.
- Once logged in, the account is tagged "logged in on <machine>" and can be picked for sessions there; its login never leaves that machine.

## 2.198.0 — 2026-07-20

### Fixed
- An account that is a machine's own login is tagged "= <machine>'s own login" and can be picked for sessions there, instead of "this machine only".

## 2.197.0 — 2026-07-20

### Fixed
- Manage agents now shows the login email, API key and Codex plan of remote machines where it showed none, so "Import its key" appears for a Console login.

## 2.196.0 — 2026-07-20

### Changed
- "Log in on <machine>…" now asks before replacing the machine's current login, and first imports any Console API key it holds so it isn't lost.

### Fixed
- The command a helper terminal types for you, such as the login command, is no longer cut short by the shell's update prompt.

## 2.195.0 — 2026-07-20

### Changed
- The billing switcher and Manage agents explain how to use an account logged in on a machine: pick "CLI login @ <machine>".

### Fixed
- Switching the permission mode mid-session shows whether it took; when a switch to bypassPermissions is refused, one click restarts the session in it.
- Manage agents no longer jumps to another machine while you use it, remembers the machine you picked and keeps unsaved Agent instructions.
- After you log an account in on a remote machine, Manage agents shows that machine and marks the row "login changed" with a ⟳ to confirm.
- The Ports panel updates when you pair or unpair a machine while it is open.

## 2.194.0 — 2026-07-20

### Fixed
- Reading a PDF no longer fills the chat with one empty notification card per page; the pages show as one expandable "Attached pages (N)" card.

## 2.193.0 — 2026-07-19

### Added
- Ctrl+G opens the split-pane editor in terminal sessions on remote machines too.
- Codex sessions on remote machines are listed, and stopped ones can be viewed and resumed.

### Fixed
- Pasting an image into a terminal on a remote machine no longer does nothing; the image is saved on that machine and its path is typed in.
- After a server restart, cleaning up duplicate copies of a remote conversation keeps the live one instead of possibly closing it.

## 2.192.0 — 2026-07-19

### Changed
- Dragging a file from one machine's explorer into another machine's terminal is refused with a message instead of typing a path that isn't there.
- Setting up a Mac machine installs what it needs with Homebrew.

### Fixed
- Resume and Fork of a remote session, from the Resume bar, Ctrl+K, Resume all, a folder menu or a restored layout, run on its own machine again.
- The chat Stop button no longer risks cutting a remote session's connection.
- Machines running macOS now show session history, folder contents, file sizes and binary files correctly.
- Retrying a failed upload to a remote folder, or uploading to a ~/ folder there, puts the files in the right place.
- File links in stopped or view-only remote chats open the file on the right machine.
- Agent steps in Session Properties and /goal completion now work for remote sessions.

## 2.191.0 — 2026-07-19

### Changed
- When a machine's settings have an apiKeyHelper, Manage agents and the billing switcher warn that it overrides the login and say how to remove it.

### Fixed
- View Workflow and each agent's View Log now work for sessions on remote machines.
- Terminate now stops an external session running on a remote machine, and its card turns to stopped.

## 2.190.1 — 2026-07-19

### Changed
- The Integration master switch no longer turns off the usage meters; it only removes what the agent itself can see or use.

## 2.190.0 — 2026-07-19

### Added
- Settings has a new Integration section whose master switch turns off VibeSpace's hooks, agent tools and injected context, for plain Claude Code or Codex.
- Turning the switch off applies to running sessions too, and turning it back on restores the hooks.

### Changed
- The agent settings moved into the Integration section, and with the switch off Manage agents shows the integration as disabled.

## 2.189.1 — 2026-07-18

### Added
- The maintenance banner shows the latest progress as the work goes on and stays up while updates keep coming; a button opens the full timeline.

## 2.189.0 — 2026-07-18

### Added
- While someone is troubleshooting your instance, an amber maintenance banner across the top says so; it goes away by itself after the set time.

## 2.188.3 — 2026-07-18

### Fixed
- A remote session card always shows its machine's name before the path, and the path shortens to fit when you resize the sidebar.
- A chat window whose session vanished during a server restart turns read-only with a Resume bar instead of looking live.
- Command echoes in the chat, such as Set model, no longer show raw escape codes.
- The Usage window's "By billing type" panel shows remote-host usage with a proper label.

## 2.188.2 — 2026-07-18

### Fixed
- Scrolling down through chat history no longer stalls at the edge of what is loaded; newer messages keep loading.

## 2.188.1 — 2026-07-18

### Fixed
- A stopped remote session whose chat history was stuck at an old snapshot now loads its full history.

## 2.188.0 — 2026-07-18

### Changed
- A remote session's billing badge names the machine whose login it uses, such as "CLI login @ <machine>".
- Emails in Manage agents come from the login itself where known, so an outdated email from a config file no longer shows.

### Fixed
- Remote terminal sessions no longer show KEY? as their billing badge forever.
- The billing switcher and Session Properties no longer offer accounts that cannot run on the session's machine; they show why instead.
- Manage agents shows the right login state and email for API-key logins and for paired devices, instead of "not installed" or "unreachable".
- With a paired device selected in Manage agents, the usage ⟳ works, and the machine's own login shows its usage donuts.
- Starring a this-machine-only subscription while a machine is selected now explains that the machine cannot use it.

## 2.187.1 — 2026-07-18

### Fixed
- The Set-up dialog's "All done" button now closes the dialog, and a failed setup offers Retry.

## 2.187.0 — 2026-07-18

### Fixed
- Chat history of a large remote session is no longer stuck at an old snapshot of the conversation's beginning.
- Large files read from or saved to a paired device are no longer cut short, and downloads from it arrive whole.

## 2.186.8 — 2026-07-18

### Fixed
- A new instance with no local sessions shows the machine switchers, so you can reach your remote machines' sessions.

## 2.186.7 — 2026-07-18

### Fixed
- Manage agents recognizes Claude logins by API key or apiKeyHelper and shows the method, instead of "not logged in".

## 2.186.6 — 2026-07-18

### Changed
- A remote machine that cannot be reached shows why under its row, such as "Couldn't connect: Connection timed out".

## 2.186.5 — 2026-07-18

### Fixed
- Links clicked in a Web view page opened through the proxy stay inside the proxy instead of failing with an embedding error.

## 2.186.4 — 2026-07-18

### Fixed
- Forwarding a port on "This machine" to a LAN or Tailscale address now works instead of opening a blank page.

## 2.186.3 — 2026-07-18

### Added
- Port forwarding accepts ip:port or host:port, so you can reach a service on a paired machine's local network through that machine.

## 2.186.2 — 2026-07-17

### Fixed
- File links in a remote session's chat open the file on that machine, with right-click → Open or Ctrl+click.

## 2.186.1 — 2026-07-17

### Fixed
- Dragging a window onto a desktop preview puts it on that desktop, not the one to its right, when the Stage is on.

## 2.186.0 — 2026-07-17

### Added
- Agents can borrow a paired machine's network for a single command with the new vibespace-exit tool, without routing the whole session through it.
- An agent can also run one command directly on that machine when a proxy cannot carry it, such as ping.
- Each machine's ↗ Exit node toggle in the Remote tab allows this; it is off until you turn it on.

## 2.185.3 — 2026-07-17

### Fixed
- Two cards for one conversation are merged into one when the server restarts, keeping the live session.

## 2.185.2 — 2026-07-16

### Fixed
- A paired device no longer stays offline after VibeSpace updates.

## 2.185.1 — 2026-07-16

### Changed
- The port forwarding button on machine rows shows a plug icon instead of a power symbol.

## 2.185.0 — 2026-07-16

### Added
- Ports show their detected protocol (http, https or tcp), and the Publish button says what link publishing will give you.
- Click a port's protocol chip to force HTTP, HTTPS or TCP when detection guesses wrong; a published port switches over.

### Fixed
- View Workflow no longer shows a resumed run as Killed, even in a window already open; it shows the live run, marked as resumed.

## 2.184.1 — 2026-07-16

### Fixed
- Server updates no longer end remote chat sessions while their agent keeps running on the machine.
- Terminate stops such a session again, and one that ends by itself is shown as ended.

## 2.184.0 — 2026-07-16

### Changed
- Publishing a port detects its protocol: an HTTP server gets a trusted https:// link, HTTPS keeps its certificate, and other services get tcp://.
- Pairing a device through the public relay uses a trusted certificate.

## 2.183.0 — 2026-07-16

### Added
- A published port gets a clean https:// subdomain link instead of an address and port.
- The Pair a device dialog can have the device reach this instance through the public relay, so both sides can be behind NAT.

## 2.182.0 — 2026-07-16

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.181.1 — 2026-07-16

### Fixed
- View Workflow marks an agent attempt that was retried as "retried — replaced by a newer attempt" instead of "interrupted by user".

## 2.181.0 — 2026-07-16

### Added
- Usage dashboard panels have a Sort option: default, axis or name order, value high to low, or value low to high.

### Fixed
- The usage ⟳ no longer fails for an account whose saved login is briefly stale when the machine's own login is the same account.

## 2.180.2 — 2026-07-16

### Fixed
- The Usage dashboard's hour and weekday charts are in order again, show empty hours and days, and name the weekdays.

## 2.180.1 — 2026-07-16

### Fixed
- Agent steps no longer show long-finished tasks as in progress in very long or compacted sessions.
- An old TodoWrite list no longer hides a newer task list.

## 2.180.0 — 2026-07-16

### Added
- Ports marks a dev server whose folder was deleted as orphan, tells you about it, and offers Kill to free it.

## 2.179.1 — 2026-07-16

### Changed
- In the sidebar, the Agents panel is laid out as flat sections with small headings; the Manage agents dialog keeps its card layout.
- At narrow widths, each account in the Agents panel shows its tightest quota as one pill instead of the usage donuts.

### Fixed
- The Agents panel in the sidebar no longer overflows sideways.

## 2.179.0 — 2026-07-16

### Fixed
- Resuming a conversation that is already running opens the running session instead of starting a second copy.
- Switching a session's billing account no longer leaves the old session running beside the new one.

## 2.178.0 — 2026-07-16

### Added
- A published forward in the Ports panel shows its public address as a link with a Copy button.

### Changed
- Manage agents is redesigned: one row per account with usage donuts, ★ and a ⋯ menu holding Test, Rename, set email and Remove.
- The four Add… buttons are now one "+ Add account…" menu.

### Fixed
- Account rows no longer crush in the narrow sidebar, and Chinese or Japanese button labels no longer wrap into a vertical pile.

## 2.177.0 — 2026-07-15

### Added
- Collapsing the sidebar leaves the icon rail on screen; click an icon to reopen that panel, or turn this off in Settings.

### Changed
- Port scans show which program is listening and fold system services behind a "+N system listeners" expander.
- The Ports panel's action buttons use line icons that match the rest of the interface instead of a coloured globe emoji.

### Fixed
- The sidebar header names the open panel, and the Agents panel no longer overflows.
- Publish in the Ports panel explains why when no public relay is set up, and every Ports action reports its errors.

## 2.176.0 — 2026-07-15

### Added
- The sidebar has an icon rail instead of three tabs: Folders, Task Groups, Remote, Ports, Agents, Plugins, Diagnostics, Settings; a setting restores the tabs.
- A new Ports panel lists active forwards on all machines and scans each machine's ports so you can forward, open or publish them.
- Rail icons show badges for Task Groups needing attention, offline machines, active forwards and recent errors; click the active icon to collapse the sidebar.

### Changed
- With the rail on, ⚙ → Agents and ⚙ → Plugins open in the sidebar panel instead of a dialog.

### Fixed
- Turning a setting off and back on quickly no longer reverts it.

## 2.175.1 — 2026-07-15

### Fixed
- A terminal whose session died with the server shows "Session ended while disconnected" instead of looking alive.

## 2.175.0 — 2026-07-15

### Changed
- On cluster deployments, the public address setting defaults to the instance's own address; a value you set still wins.

### Removed
- Three device-connection switches are gone from Settings; the device connection is always used for sessions and remote machines.
- The PostHog integration is removed; local Diagnostics are unaffected.

## 2.174.2 — 2026-07-15

### Fixed
- Shell terminals no longer go blank after a server restart or when you open them again later.
- Desktop previews in the toolbar follow the desktop preview size setting again.

## 2.174.1 — 2026-07-15

### Fixed
- The new-port notification now appears even if you never opened the Remote tab, on cluster instances too.

## 2.174.0 — 2026-07-15

### Fixed
- Local terminals no longer freeze or go blank when VibeSpace updates; they reconnect and redraw their content.

## 2.173.3 — 2026-07-15

### Changed
- Machine mount rows show both ends labelled, such as Mac:/path → here:/path, with arrows for the direction.

### Fixed
- The pairing installer no longer reports a healthy device as "exited immediately".

## 2.173.2 — 2026-07-15

### Fixed
- Shell terminals on a paired device use that device's own login shell, such as zsh on a Mac.

## 2.173.1 — 2026-07-15

### Fixed
- In machine mount dialogs, the mount point field suggests folders from the right machine.
- The pairing installer checks that terminals can start on the device and fixes the "posix_spawnp failed" error on Macs.

## 2.173.0 — 2026-07-15

### Added
- Dev servers started on this instance are announced too, and "This machine" gets a ports dialog to open or publish them.

### Fixed
- A folder pushed to a machine and unmounted there turns amber "gone on machine" with a ↻ to mount it again, instead of staying green.
- Re-pairing a device no longer fights the device software already running on it, or reports "already running" when the new pairing took.

## 2.172.0 — 2026-07-15

### Added
- When a service starts listening on a linked machine, a notification names the port so you can forward or publish it; a setting turns this off.

## 2.171.1 — 2026-07-15

### Fixed
- The first action on a paired device right after it reconnects no longer fails once before working.

## 2.171.0 — 2026-07-15

### Added
- Every paired device has a ↻ Re-pair button that renews its pairing and keeps its mounts, forwards and history.

### Changed
- If the device is online, the new pairing reaches it by itself with nothing to run; the dialog shows a fresh installer command either way.

## 2.170.0 — 2026-07-15

### Changed
- The pairing dialog explains that running the command again replaces the pairing, and that one device can pair with several instances.

### Fixed
- Re-pairing a device takes effect within about 30 seconds, without restarting it or cleaning up old processes.
- On a Mac, a device no longer stays stuck at "already running" after its earlier copy is gone; the message names the process and what to do.

## 2.169.0 — 2026-07-15

### Changed
- The device software is called vibespace-device everywhere you see it, instead of agentd.

### Fixed
- A paired device no longer shows as offline or fails every action while it is actually connected.
- Terminating a chat session on a paired device stops the agent on that device too.
- Downloading files and viewing images or PDFs from a paired device works instead of hanging.
- Port forwards on a paired device survive a reconnect, and a port published again after a restart keeps its public link.
- Unpairing a machine removes its public links, and removing an ssh machine removes its forwards.
- Public URLs no longer stay down after a relay hiccup at startup, and a relay token you set can be cleared again.
- A terminal on a paired device whose folder was deleted starts in the home folder instead of failing.
- Mounting a machine's root folder works, and mounting a folder a second time no longer leaves two entries that break each other.
- The Public URLs "relay not configured" hint is shown in Chinese and Japanese too.

## 2.168.0 — 2026-07-15

### Fixed
- Mounting a folder from a machine works when its path ends in a slash, instead of failing with 403 Forbidden on every file.

## 2.167.0 — 2026-07-15

### Added
- Public URLs (⚙ → Plugins) lets you set the relay's address, port and token yourself; your cluster's values are the defaults.
- With a Subdomain host set, a published port gets a random https:// subdomain link instead of an address and port.

### Changed
- On clusters that provide a relay, Public URLs is on by default; you can turn it off.
- The device software's own messages call it vibespace-device instead of agentd.

## 2.166.0 — 2026-07-15

### Added
- A new Public URLs plugin (⚙ → Plugins) publishes a forwarded port to the internet as a shareable link.

## 2.165.0 — 2026-07-15

### Added
- Machine rows in the Remote tab have a ports action: scan the machine's listening ports and forward one to open it in your browser.
- Forwards are private, come back after a restart or reconnect, and are removed when you unpair the machine.

## 2.164.1 — 2026-07-15

### Fixed
- Terminal sessions on a paired device no longer leave the agent running on the device after reconnects or Terminate.
- A terminal on a paired device whose program exits ends and shows why, instead of restarting it again and again.
- A terminal on a paired device refuses a subscription account it cannot use there, instead of silently billing the device's own login.
- File Properties works for files on a Mac paired device, and a terminal resized while it opens keeps its size.
- New Session no longer shows another machine's home folder or recent folders after you switch machines.

## 2.164.0 — 2026-07-15

### Added
- You can now open a terminal on a paired device; keystrokes, full-screen programs and window resizing all reach the device.

### Changed
- Pairing a device now also installs terminal support; if that install fails, only terminals are affected and they say why.

### Fixed
- Starting a Codex chat on a paired device now fails at once with a clear message instead of a blank window; Codex in a terminal there works.

## 2.163.0 — 2026-07-15

### Changed
- A session on a remote machine or paired device with no folder chosen now starts in that machine's home folder, and the New Session dialog shows it.

### Fixed
- Chat on a paired device no longer goes blank when started in a folder only the server has, and a bad folder no longer knocks the device's agent offline.
- The New Session dialog no longer says an existing folder on a paired device is missing, and offers to create one that really is.
- File details, rename, copy, move and archive operations now work on the files of a paired device.

## 2.162.7 — 2026-07-15

### Fixed
- Updating a VibeSpace set up to run under your personal user name no longer fails with a git "dubious ownership" error.

## 2.162.6 — 2026-07-15

### Fixed
- Chat on a paired device no longer stays blank because none of its output was passed back to VibeSpace.

## 2.162.5 — 2026-07-15

### Fixed
- Opening a terminal on a paired device no longer shows a blank window; it says terminals are not available there yet and points you to chat.

## 2.162.4 — 2026-07-15

### Fixed
- Sessions on a paired device no longer stay blank because the device's agent could not find node or claude; the device gets the fix when it updates itself.

## 2.162.3 — 2026-07-15

### Fixed
- Files, mounts and sessions on a paired device no longer go blank while it shows online after the device updated itself.
- A device that connects right after VibeSpace starts no longer fails to reconnect its mounts.

## 2.162.2 — 2026-07-15

### Fixed
- A share token can no longer be mistaken for a machine's reverse-mount token, whatever name you give it.

## 2.162.1 — 2026-07-15

### Fixed
- A failed attempt to share a folder onto a machine no longer leaves an extra reverse-mount token behind; old leftovers are cleared at the next restart.

## 2.162.0 — 2026-07-15

### Changed
- A paired device's agent now starts by itself after a reboot and restarts after a crash (macOS and Linux); re-run the pairing command once to switch over.

### Security
- A paired device's pairing tokens no longer appear in its process list or in any service file; the device keeps them in a file instead.

## 2.161.3 — 2026-07-15

### Fixed
- Actions on a paired device that is offline now fail within a second with "device offline — rerun the install command" instead of hanging.
- A folder shared onto a paired device now shows the device's real connection state instead of always green.
- Installing rclone on a paired device with a slow connection is no longer cut off in the middle of the download.

## 2.161.2 — 2026-07-15

### Fixed
- The workspace no longer gets stuck scrolled down, pushing every window out of place, after focus lands in a window that reaches past the bottom edge.

## 2.161.1 — 2026-07-15

### Changed
- Mount tooltips, dialog titles and labels now all say "this VibeSpace" for both directions of mounting.

### Fixed
- The file explorer's right-click menus now stay on screen, tall menus scroll, submenus flip at the edges, and Escape closes them.

## 2.161.0 — 2026-07-15

### Changed
- Mount button tooltips now name the machine, e.g. Mount a folder from "Mac" into this workspace.
- A window whose request gets no reply within about 15 seconds now shows a message instead of staying blank.

### Fixed
- The device pairing command no longer fails with 401 on a VibeSpace that requires sign-in.
- Terminate in the sidebar on a session running on a remote machine now really stops it and tells you whether it worked.
- Submenus near the screen edge and menus taller than the screen now stay on screen; a long menu scrolls.

## 2.160.1 — 2026-07-15

### Fixed
- A browser tab left open across an update now reloads itself once, instead of showing every session as blank or dead.
- On macOS, a folder shared onto the Mac shows in Finder as "VibeSpace <folder>" instead of a cryptic volume name.

## 2.160.0 — 2026-07-14

### Changed
- Paired devices and ssh machines are now one list of machines in the Remote tab, with This machine shown first.
- Mounting in both directions now works the same on ssh machines and paired devices.
- Test on a paired device now also reports which tools its agent has, and unpairing takes down its mounts.
- Pairings now travel with config export and import, and importing an older bundle keeps your paired devices.
- A folder mount from a machine that never came up is now retried by itself every 5 minutes.

### Fixed
- Folder suggestions when mounting from a paired device now list the device's own folders instead of local ones.
- Manage agents names paired devices in its machine list instead of showing "undefined@undefined".
- Sharing a folder onto a Mac now works, uses the Mac's built-in mount when macFUSE is missing, and shows rclone's real error.

## 2.159.0 — 2026-07-14

### Added
- A paired device now has both mount directions and a New session on this device button, like an ssh machine.

### Fixed
- The New Session dialog labels a paired device "(device)" instead of "undefined@undefined".

## 2.158.1 — 2026-07-14

### Fixed
- A folder mounted from a paired device no longer hangs after the device updates itself; a stuck mount reconnects by itself shortly after.

## 2.158.0 — 2026-07-14

### Added
- A session on a paired device can use a selected API-key account; a subscription login is refused with a clear message instead of using the device's own.

### Changed
- The device agent is now on by default, so local and remote sessions run through it and keep running across a server restart.
- Remote files, session lists, transcripts and usage now share one lasting connection to the machine, with ssh as the fallback.

## 2.157.0 — 2026-07-14

### Added
- Chat sessions on a paired device now get the VibeSpace agent tools (status, task, ask), which reach VibeSpace without any inbound access to the device.

## 2.156.2 — 2026-07-14

### Fixed
- A remote session started in the same folder as a local one is no longer mistaken for the local session's conversation.

## 2.156.1 — 2026-07-14

### Fixed
- A remote chat session no longer goes permanently blank when reopened while its agent keeps running.

## 2.156.0 — 2026-07-14

### Added
- You can now start a chat session on a paired device; it keeps running across server restarts and, for now, uses the device's own Claude login.

## 2.155.1 — 2026-07-14

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.155.0 — 2026-07-14

### Added
- A paired device now appears wherever machines are listed, you can browse its files, and its sessions show in the session list.

### Changed
- Creating a session on a paired device now says plainly that it is not supported yet, instead of failing with a cryptic error.

## 2.154.1 — 2026-07-14

### Changed
- The device agent is now called vibespace-device and the pairing dialog shows the new commands; old pairing commands and links keep working.

## 2.154.0 — 2026-07-14

### Added
- Every machine row now also offers mounting a folder from that machine into this workspace, prefilled with its address, user, port and key.

### Changed
- A reverse-mount token now says which machine uses it for which folder and that revoking it breaks that mount; tokens of removed machines say so.

## 2.153.4 — 2026-07-14

### Fixed
- Sharing a folder onto a bare Debian machine no longer fails to install rclone for want of unzip.
- The folder field when sharing onto a machine accepts ~ and names a missing folder clearly.
- A machine using an imported ssh key now says "using imported key" instead of "using VibeSpace key".

## 2.153.3 — 2026-07-14

### Changed
- The three folder icons on machine rows now look different: share onto the machine, mount from the device, and open in Files.

### Fixed
- A folder mounted from a device now reconnects after a server restart instead of staying grey, and a stuck mount has a Remount button.

## 2.153.2 — 2026-07-14

### Changed
- A paired device's row now matches an ssh machine's row, with its buttons on the top line and a connected or offline status line.
- The device agent shows as vibespace-device in the device's process list.

## 2.153.1 — 2026-07-14

### Fixed
- A folder mounted from a device now shows as an indented row under its device, instead of looking like another machine.

## 2.153.0 — 2026-07-14

### Added
- Paired devices now show in the Remote tab's machine list with Test, Unpair, and a read-only mount of a device folder into this workspace without ssh.
- The pairing dialog gives commands for macOS, Linux and (experimental) Windows.
- One machine can now be paired with several VibeSpace instances at once.

## 2.152.1 — 2026-07-14

### Added
- The Remote tab has a Paired devices section showing whether each device is connected, with an Unpair button.

### Fixed
- Pairing a Mac now actually starts its device agent, and the install command reports a failure instead of claiming success.

## 2.152.0 — 2026-07-14

### Added
- Remote tab → Pair a device (no ssh — it dials out) gives a one-line install command, with a copy button, for a machine you cannot reach by ssh.

### Changed
- A Group manager session can now show and update any Task Group, not just its own, and is told what it may do when it starts.

### Fixed
- A closed window no longer comes back after you switch to another desktop and back.
- The Group manager toggle in Session Properties now saves.

## 2.151.0 — 2026-07-14

### Fixed
- A window borrowed onto the Stage no longer leaves a ghost at the wrong place on its home desktop's preview.
- Leaving the Stage for a desktop no longer leaves that desktop's preview blank.
- A Gmail sync no longer freezes for good when a message is deleted before it is downloaded, or when a connection hangs.

## 2.150.0 — 2026-07-14

### Fixed
- Files on a remote machine now open in every viewer, the editor and the hex viewer instead of failing; the window title names the machine.

## 2.149.0 — 2026-07-14

### Added
- Right-click a folder → Share this folder… now offers Create share link or mounting the folder onto one of your machines.

### Changed
- Folders shared onto a machine that was since removed show in their own section, where you can unmount them.

### Fixed
- Resuming a remote chat no longer leaves an older copy of the agent writing the same conversation, which made resume seem to do nothing.
- SMB/NAS mounts no longer falsely warn "access denied"; the revoked-share warning now shows only for an imported share.
- Files uploaded in a remote session's chat now land on that machine instead of the local server.
- A Web view opened from a layout preset keeps its proxy mode.

## 2.148.0 — 2026-07-14

### Added
- A machine row now has "share a folder onto this machine", which works with no public address, Tailscale or VPN; active shares show under the machine.
- A new setting chooses where files dropped or attached in chat are saved: the session's folder by default, or a folder you set.

### Fixed
- Web view windows now keep their proxy mode and current page across a refresh and on your other devices.
- A Usage window that appeared from another device now keeps syncing and closes when you close it there.

## 2.147.0 — 2026-07-14

### Added
- A remote machine can now mount a folder of this VibeSpace on Linux, macOS or Windows; rclone is installed there when missing.
- You can run a Mac or Linux machine as a VibeSpace device with an install script, even one behind NAT that connects out to VibeSpace.

## 2.146.0 — 2026-07-14

### Added
- An opt-in setting makes remote files, session lists, transcripts and usage use one lasting connection to the machine, falling back to ssh.

## 2.145.0 — 2026-07-14

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.144.0 — 2026-07-14

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.143.0 — 2026-07-14

### Added
- An opt-in setting runs remote chat sessions inside the VibeSpace device agent on that machine; the default way is unchanged.

## 2.142.2 — 2026-07-14

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.142.1 — 2026-07-14

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.142.0 — 2026-07-14

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.141.3 — 2026-07-14

### Fixed
- The Tailscale card no longer says "managed by the system" and hides its controls while VibeSpace's own Tailscale runs in kernel mode.

## 2.141.2 — 2026-07-14

### Added
- The Tailscale plugin has a Networking choice (Auto, Kernel, Userspace), switchable while it runs, and a field for extra tailscale up flags.

### Changed
- In the Helm chart, tun.enabled now mounts the host's tun device directly by default, with no cluster device plugin needed.

## 2.141.1 — 2026-07-13

### Fixed
- The Tailscale login link no longer disappears right after you click Log in….
- Switching virtual desktops quickly no longer drops a switch or makes windows vanish.

## 2.141.0 — 2026-07-13

### Added
- An opt-in setting (Session category, restart to apply) runs local terminal sessions through the VibeSpace device agent; it is off by default.

## 2.140.0 — 2026-07-13

### Added
- ⚙ → Plugins… adds host capabilities that keep their state across container rebuilds; the first plugin is Tailscale.
- Tailscale runs in kernel or userspace mode, logs in through a link you open, and reconnects after a container rebuild without logging in again.
- The Helm chart can give the pod a tun device (tun.enabled) for full Tailscale networking.

## 2.139.0 — 2026-07-13

### Added
- Codex chat sessions can now run on remote machines and keep going across ssh drops, approval requests included.

## 2.138.0 — 2026-07-13

### Added
- A remote chat created before disconnect protection existed shows an amber "no disconnect protection" chip with advice to recreate it.

### Fixed
- A remote chat now survives its helper process being killed, and one that really crashed ends plainly so Resume recovers it, instead of restarting blank.
- After a container rebuild, remote sessions still running show as resumable, and Resume picks up the running agent without stopping it.
- Resuming a remote session first stops any leftover copy writing the same conversation, so resume no longer does nothing.

## 2.137.1 — 2026-07-13

### Added
- Dropbox, Box, pCloud, Yandex Disk, Jottacloud and HiDrive are now an "Other cloud" storage type with guided sign-in instead of raw rclone settings.

### Changed
- Existing rclone mounts of those providers switch to the new type by themselves, and an expired sign-in offers Fix.

## 2.137.0 — 2026-07-13

### Changed
- Gmail "Messages to sync" 0 now means the whole mailbox with no 200,000 limit, and a number you set is followed exactly.

### Fixed
- Terminal fonts now load where Google Fonts is blocked, because they ship with VibeSpace.

## 2.136.6 — 2026-07-13

### Changed
- Backlog rows in the log viewer are quieter: the status circle leads, who parked or claimed it is plain text, and the row buttons appear on hover.

## 2.136.5 — 2026-07-13

### Fixed
- Backlog rows no longer squeeze long text into a narrow column; the buttons sit on the right and who parked or claimed it goes on a second line.

## 2.136.4 — 2026-07-13

### Fixed
- Gmail sync shows "N / total" with a real progress bar again, also after a restart.

## 2.136.3 — 2026-07-13

### Changed
- The Gmail card shows "Downloading · N so far…" during a large download instead of "Checking for new mail…".

## 2.136.2 — 2026-07-13

### Fixed
- A Gmail first sync resumed after a restart no longer skips older mail when new mail arrived in between.
- The Gmail progress bar no longer stutters in its first third.

## 2.136.1 — 2026-07-13

### Fixed
- A server restart during a Gmail first sync now continues where it stopped instead of scanning the whole mailbox again.

## 2.136.0 — 2026-07-13

### Added
- OneDrive is a storage type with guided sign-in: Personal, Work/School or SharePoint, an optional folder and drive ID, and your own Azure app if you like.

### Changed
- Existing rclone OneDrive mounts become OneDrive mounts by themselves, with their settings kept.

## 2.135.4 — 2026-07-13

### Changed
- Google Drive mounts added through rclone are now ordinary Google Drive mounts, converted by themselves with their settings kept.

## 2.135.3 — 2026-07-13

### Fixed
- A Google Drive added through rclone now has the full Drive controls when editing and in New submount: OAuth client, scope, shared drives, folder ID.

## 2.135.2 — 2026-07-13

### Fixed
- The Gmail edit dialog now shows 0 for "Messages to sync" after you saved 0, instead of a blank.

## 2.135.1 — 2026-07-13

### Fixed
- Edit dialogs now show the stored Drive and Gmail settings, such as the OAuth client, scope and labels, instead of defaults.
- Changing a Gmail mount's labels, query or message count now fetches older mail that just came into scope.

## 2.135.0 — 2026-07-13

### Added
- A "By label, then month/day" layout files mail under Inbox, Archive, Sent, Spam, Trash and Drafts; it is the default for new Gmail mounts.
- List labels in the Gmail add and edit dialogs lets you pick labels instead of typing their ids.

### Changed
- Gmail now syncs the whole mailbox by default, archived mail, spam and trash included, and "Messages to sync" 0 means everything, up to 200,000 messages.
- Storage edit dialogs use dropdowns for the OAuth client and Gmail grouping, and a WebDAV vendor can now be changed.

## 2.134.4 — 2026-07-13

### Added
- New submount under a Google Drive can pick a shared drive with List shared drives or one shared folder by ID, using the parent's sign-in.

## 2.134.3 — 2026-07-13

### Fixed
- Clicking a drive in the shared-drive list now selects it.
- Editing an existing Google Drive mount can now change its cloud-side scope from a dropdown, with List shared drives.

## 2.134.2 — 2026-07-13

### Added
- Gmail mounts can file mail into month or day folders (new mounts use month folders, existing ones stay flat), and switching re-downloads nothing.

### Fixed
- .eml files no longer show "undefined" over their name in the file explorer; they get an envelope icon.
- The Gmail sync count is no longer cut off.

## 2.134.1 — 2026-07-13

### Changed
- Gmail storage cards show a live progress bar while syncing and "Synced — N emails" when idle, and say that stopping keeps your emails.

## 2.134.0 — 2026-07-13

### Added
- Gmail as a folder: a Gmail account's mail syncs into a folder as read-only .eml files, filtered by labels or a search; unmounting keeps the files.
- A built-in email viewer opens .eml files with subject, sender and date, text or sandboxed HTML, and attachment downloads.

### Fixed
- Bringing a window onto the Stage no longer draws a phantom copy on its home desktop's preview.
- GoTo on a session card while the Stage is active now brings the window onto the Stage instead of switching desktops.

## 2.133.0 — 2026-07-13

### Added
- An admin can preset Google OAuth clients for a VibeSpace and the Drive add dialog lets you pick one; the secret is never stored in your mount.

## 2.132.0 — 2026-07-13

### Added
- A session you mark Group manager in Session Properties can create and set up Task Groups, when "Allow agents to manage Task Groups" is also on.
- A Group manager can organize only (no deleting or starting sessions), and each of its actions appears in the group's activity log.

## 2.131.0 — 2026-07-13

### Added
- Google Drive mounts and submounts can target My Drive, Shared with me or a Shared drive (List shared drives), or one shared folder by ID.
- An admin can set a default Google OAuth client for Drive, so you no longer need your own.

## 2.130.0 — 2026-07-13

### Added
- Agents can now edit a backlog item in place with vibespace-task backlog-edit, keeping its id.

### Fixed
- The guided login terminal in onboarding and Manage agents is no longer cut off on the right.

## 2.129.1 — 2026-07-13

### Fixed
- Creating a Codex chat on a remote machine now fails at once with a clear error instead of starting a broken session.

## 2.129.0 — 2026-07-13

### Added
- Manage agents shows what VibeSpace has installed on a selected remote machine (tools, hooks, node) with Install/Reinstall and Remove.

## 2.128.0 — 2026-07-13

### Changed
- The Usage window filters by device (All, This machine or a remote machine) in its own row, instead of mixing machines into the account chips.

## 2.127.0 — 2026-07-13

### Added
- The Usage window now includes usage from Claude sessions on your remote machines, each machine as its own entry.
- The quota popup has a Remote hosts section with each machine's own 5-hour and 7-day quota, refreshed only when you press ⟳.

## 2.126.0 — 2026-07-13

### Fixed
- The update log no longer fills with duplicate-key warnings.

### Security
- Remote sessions no longer put the session token or tool files on the remote machine's command line, where other users there could read them.

## 2.125.1 — 2026-07-13

### Fixed
- Searching for a remote session by its id no longer shows "No sessions" when nothing local matches.

## 2.125.0 — 2026-07-13

### Added
- While a remote chat session's connection is down, the chat status bar shows a pulsing "reconnecting" chip; the session keeps running on the host.

### Changed
- Browsing files, listing sessions and loading history on an ssh host is much faster, because one ssh connection is reused for about ten minutes.

## 2.124.0 — 2026-07-13

### Added
- Remote chat sessions keep running on their host when ssh drops, reconnect by themselves and show the output you missed; what you type meanwhile is sent after.
- Remote terminal sessions reconnect by themselves after the connection drops and say so in the terminal.

### Changed
- A silently dropped connection to a host is noticed within about a minute, so remote sessions start reconnecting sooner.
- After a reload or while a host is unreachable, the sidebar shows that host's last known sessions, marked stale, instead of an empty list.

### Fixed
- Ending a remote chat session now also stops it on the host.
- A remote session you create or end shows up in the sidebar at its next refresh instead of after a delay.
- Sidebar search finds every session on the selected host, including ones older than seven days.

## 2.123.1 — 2026-07-13

### Changed
- An agent that claims a backlog item is told which other sessions already hold it, so they can share the work instead of doing it twice.

## 2.123.0 — 2026-07-13

### Added
- Every backlog item has a short id: click it to copy, paste it to any agent in the Task Group and that agent can look the item up or claim it.
- The Backlog shows which sessions claimed each item, and you can remove a claim with ×.

### Changed
- A backlog change is told only to the sessions that created or claimed that item, not to every session in the Task Group.
- Rewording a backlog item reaches agents as a rewording, not as one item removed and another added.

## 2.122.0 — 2026-07-13

### Added
- A Task Group has a Backlog for decisions and work you put off for later; each item is open, done or dropped and shows who parked or resolved it.
- Agents park what you defer in the Backlog, never start a parked item unasked, and remind you of the open items they parked.
- The task detail has a Backlog section and the log viewer a Backlog tab, where you can mark items done, drop, filter, edit and reopen them.
- The Backlog travels with the Task Group when you export it to a repo task file or import it back.

### Changed
- Unchecked items from the removed checklist come back as open Backlog items.

## 2.121.0 — 2026-07-13

### Removed
- The Task Group checklist is gone from the task detail, the log viewer, agent commands and the task file; each agent's own steps stay on its session card.

## 2.120.0 — 2026-07-13

### Changed
- The activity log an agent receives shows more entries, because one very long progress note is shortened instead of crowding out the rest.

## 2.119.0 — 2026-07-13

### Fixed
- An agent's Task Group context always stays in its prompt; a long activity log is shortened instead of the context being moved to a file the agent had to open.

## 2.118.0 — 2026-07-13

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.117.0 — 2026-07-13

### Added
- Sidebar search finds sessions on every remote host, in a "Remote matches" section, not only on the host you selected.
- The Ctrl+K palette also matches a session's id.

### Fixed
- A session that began with injected context is named after your first real message instead of its folder, locally and on remote hosts.

## 2.116.0 — 2026-07-13

### Added
- The Ctrl+K palette finds stopped sessions on remote hosts too, and resumes them on the right machine.

### Fixed
- A resumed remote session no longer shows twice in the sidebar, once running and once stopped.

## 2.115.0 — 2026-07-13

### Added
- A deployment can keep the server's log in daily files, optionally on a shared CephFS folder, for 30 days by default; a stuck write never blocks VibeSpace.

## 2.114.1 — 2026-07-12

### Fixed
- After switching accounts with /login, the usage popup names the account the login really belongs to and warns when the config file says otherwise.

## 2.114.0 — 2026-07-12

### Added
- A deployment can turn on PostHog product analytics, with all text and inputs masked in session recordings; it stays off while diagnostics are off.
- A deployment can turn on a Prometheus metrics port, separate from the web port.

## 2.113.1 — 2026-07-12

### Changed
- When several Task Groups change on one turn, an agent gets one combined update that first names every group that changed.

## 2.113.0 — 2026-07-12

### Added
- Settings → Session → "Task Group updates as diffs" (on by default) lets you go back to sending agents the full context on every change.

### Changed
- Task Group changes reach a running agent as a short list of what changed, not the whole context again; an edit that changes nothing sends nothing.
- A session that receives several Task Groups at once gets one combined context instead of the tools repeated for each group.

### Fixed
- Checking one of two checklist items with the same text now reaches the agent, and remote sessions are no longer pointed at a task file they cannot read.

## 2.112.7 — 2026-07-12

### Fixed
- Update VibeSpace no longer fails with "package-lock.json local changes would be overwritten".

## 2.112.6 — 2026-07-12

### Changed
- The window on the Stage is shared across your devices: a device left on the Stage follows what you open on another, and entering the Stage picks it up.

### Fixed
- Closing the window on the Stage no longer brings back a hidden earlier one on every device.

## 2.112.5 — 2026-07-12

### Changed
- Moving the Stage slot, changing its grid and opening or closing helper windows there show on your other devices on the Stage at once.

### Fixed
- Bringing a session onto the Stage on a device with no window for it no longer closes that window on all your devices.
- A maximized window taken onto the Stage later un-maximizes to its own size, not the slot's.

## 2.112.4 — 2026-07-12

### Changed
- Windows can no longer be dragged between the Stage and normal desktops, and the Stage's placeholder never ends up on a normal desktop.
- Turning the dynamic desktop on or off and changing session-card settings take effect at once, without a page refresh.

### Fixed
- Leaving the Stage puts the window back on its desktop at its own size, not the slot's.
- A grid you set while on the Stage is kept.

## 2.112.3 — 2026-07-11

### Fixed
- The Stage slot stays where you drag it, across page loads, instead of jumping back to the top left.

## 2.112.2 — 2026-07-11

### Fixed
- An editor with unsaved changes is never closed to make room on the Stage.
- When the Stage brings back a session's windows, it skips those whose file, Task Group or workflow is gone instead of opening them broken.

## 2.112.1 — 2026-07-11

### Fixed
- A file you opened from inside an archive is extracted again when the Stage brings its window back.
- Windows the Stage cannot restore are skipped with one message instead of opening as broken viewers.

## 2.112.0 — 2026-07-11

### Added
- Dynamic desktop (Stage), off by default: switching to a session brings it into one movable slot together with its own helper windows, restored when you return.
- Ctrl+Alt+Left from the leftmost desktop enters the Stage; Ctrl+Alt+Right leaves it.
- A setting chooses how many sessions' helper windows the Stage keeps open (3 by default); older ones close and reopen when needed.

### Fixed
- The Update dialog no longer says "Latest version" above the changelog of a newer one.

## 2.111.30 — 2026-07-11

### Fixed
- A new version is noticed within minutes instead of hours, and opening the gear menu or the Update dialog always checks again.

## 2.111.29 — 2026-07-11

### Fixed
- Agents can report their status again; from 2.111.24 to 2.111.28 the vibespace-status command failed every time.

## 2.111.28 — 2026-07-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.111.27 — 2026-07-11

### Changed
- With SSO sign-in, the welcome wizard skips the password step, and a password in an imported configuration is ignored.

## 2.111.26 — 2026-07-11

### Fixed
- Update VibeSpace no longer fails with "local changes to vibespace-status would be overwritten".

## 2.111.25 — 2026-07-11

### Changed
- Agents are shown complete, ready-to-copy status commands, so their first report is accepted instead of rejected.

## 2.111.24 — 2026-07-11

### Changed
- An agent that says it is blocked, needs input or wants a review must give both a one-line reason and the full details.

## 2.111.23 — 2026-07-11

### Changed
- An agent can no longer mark itself blocked, needing input or waiting for review without saying why.

## 2.111.22 — 2026-07-11

### Changed
- Agents get a shorter list of VibeSpace tools, each of which explains itself in detail when run.
- An agent that marks itself as waiting on you is reminded to say so in the chat too.

### Fixed
- The Update dialog reloads the page by itself once the server restarts, even when you were already up to date, and always offers "Reload now".

## 2.111.21 — 2026-07-11

### Changed
- Signing in to or installing an agent CLI during setup runs in a terminal inside the wizard, which closes by itself once it succeeds.
- Update VibeSpace shows its progress in a dialog, reloads the page when the new version is up, and shows the log if it fails.
- Unmounting, moving or removing a mount also removes its leftover folder when that folder is empty.
- An agent that files a question for you is reminded to ask it in the chat too.

## 2.111.20 — 2026-07-11

### Added
- A setting makes the layout buttons arrange windows once and then return to free-form.
- The Settings window highlights the category you have scrolled to.

### Changed
- The gear menu is regrouped by kind, and Diagnostics has its own icon.

### Fixed
- Usage meters show grey "no data yet" donuts, and say where the numbers come from, instead of vanishing on an instance with no usage data yet.

## 2.111.19 — 2026-07-11

### Fixed
- The Desktop button comes back by itself, without a reload, when the page was loaded while the server was restarting.

## 2.111.18 — 2026-07-11

### Added
- Extracting an archive shows a progress bar with a live file count and a cancel button, in the file list and the upload menu.

### Fixed
- Extracting with existing files skipped no longer reports success as an error.

## 2.111.17 — 2026-07-11

### Fixed
- Dragging a folder onto the file explorer uploads it with its whole structure instead of failing.

## 2.111.16 — 2026-07-11

### Added
- The share dialog also gives a ready-to-paste rclone configuration.

### Fixed
- A Mac can now write into a share mounted in Finder; read-only shares still show as read-only.

## 2.111.15 — 2026-07-11

### Added
- "Share a local folder" also shows the address and token to mount the share directly in Finder or Explorer.

## 2.111.14 — 2026-07-11

### Added
- Finder (Cmd+K) and Windows Explorer can mount a shared folder: any user name, with the share's token as the password.

### Fixed
- The storage dialogs (Share a local folder, Import rclone config, Import share link, Connect storage) are translated into Chinese and Japanese.

## 2.111.13 — 2026-07-11

### Fixed
- The Desktop button no longer disappears for the whole visit when the page loaded during a server restart.

## 2.111.12 — 2026-07-11

### Fixed
- A terminal no longer stays stuck with too-wide letter spacing when its web font arrives slowly.

## 2.111.11 — 2026-07-11

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.111.10 — 2026-07-11

### Fixed
- Code blocks in the chat no longer paint lines on top of each other or squeeze a line into a narrow column.

## 2.111.9 — 2026-07-11

### Fixed
- Android Chrome no longer enlarges VibeSpace's text on its own, such as the small code font in chat.

## 2.111.8 — 2026-07-11

### Fixed
- A chat message with a code block no longer keeps the height it had in a wider window, so its lines have room when the window gets narrower.

## 2.111.7 — 2026-07-11

### Added
- Sharing a folder from a CephFS My storage can give a link the receiver mounts directly at full speed; Revoke removes its access.

## 2.111.6 — 2026-07-11

### Added
- Every For-you item has a ⤢ viewer that shows its text and detail formatted and selectable, with a Copy button.

### Changed
- Text in the For-you popup can be selected without jumping away.
- Agents are told to put the full content in the chat, never only in For you.

## 2.111.5 — 2026-07-11

### Fixed
- Scrolling up through a long chat no longer jumps around or slams to the very top.

## 2.111.4 — 2026-07-11

### Changed
- Storage rows read "[Type] /path", without the arrow.

### Fixed
- The sidebar's Folders and Remote tabs, including their section headers, empty states and action rows, are translated into Chinese and Japanese.

## 2.111.3 — 2026-07-11

### Changed
- When you are on the latest version, the Update dialog shows what is in this version.
- The Helm chart's default pod limits are 8 CPUs and 32 GiB of memory.

### Fixed
- Chromium in the in-container Desktop starts again after the pod is recreated.
- The in-container Desktop's panel buttons open the terminal, file manager, Chromium and settings directly.

## 2.111.2 — 2026-07-11

### Fixed
- On a new in-container Desktop, the panel's Settings, Terminal, Files and Browser buttons open their apps instead of doing nothing.

## 2.111.1 — 2026-07-11

### Fixed
- The in-container Desktop no longer refuses to open with "Too many security failures".
- The Update confirmation dialog no longer cuts off its buttons.

## 2.111.0 — 2026-07-11

### Added
- Settings has a notification popup duration (6 seconds by default).
- The For-you popup has a Notifications page listing recent popups.

### Changed
- Notifications, errors and confirmations show as cards next to the For-you button, with a colored edge and a close button.
- Update VibeSpace… first lists every changelog entry between your version and the latest, and updates only after you confirm.
- Storage rows show the connection type in the detail line, a Connect chip only on disconnected rows, and Remove inside the Edit dialog.

### Fixed
- Notifications no longer have a see-through background that made them easy to miss.
- Creating, renaming or deleting a file in a read-only mount says the mount is read-only instead of just "failed".

### Removed
- The duplicate-mount button is gone; use a submount instead.

## 2.110.1 — 2026-07-11

### Changed
- The gear menu's Update VibeSpace… row shows your version on a second line, and the newer one when an update is available.

## 2.110.0 — 2026-07-11

### Added
- The gear menu's Update VibeSpace… row shows the running version and highlights a newer release.
- In a container, Update VibeSpace updates and restarts in place and your agent sessions keep running (after one new image).
- A setting limits how much disk the rclone mount cache may use (10 GB by default).

### Changed
- rclone mounts cache reads and writes on local disk, so they are faster and writes not yet uploaded survive a crash.
- A mount whose connection dies or hangs reconnects by itself, showing "auto-reconnecting"; an expired sign-in still asks you, and Unmount stops it.

### Fixed
- Starting an rclone mount no longer takes about 22 seconds when VibeSpace runs from a network drive.

## 2.109.5 — 2026-07-11

### Fixed
- Scrolling up through a chat with collapsed Bash runs no longer jumps or keeps loading in a loop.
- A tool card waiting for your Allow or Deny no longer hides inside a collapsed run.
- An answered question or permission card no longer comes back as waiting for your answer after a restart.
- A tool you allowed that then fails shows Allowed, not Denied.
- A run you opened no longer snaps shut when its tool finishes, and chat windows stop redrawing their runs in the background.

## 2.109.4 — 2026-07-11

### Fixed
- A My storage set up by the deployment is mounted on the first start instead of staying unmounted.
- Upgrading a Helm deployment that has no S3 settings no longer fails.

## 2.109.3 — 2026-07-11

### Fixed
- A CephFS My storage set up by the deployment mounts itself on every start instead of sometimes staying unmounted.

## 2.109.2 — 2026-07-11

### Changed
- A CephFS My storage gets more time to answer and is disconnected only after two hangs in a row, not after a single slow response.

## 2.109.1 — 2026-07-11

### Added
- My storage can be a fast CephFS folder mounted directly, with your quota shown as its size; it replaces S3 when a deployment sets both.

## 2.109.0 — 2026-07-11

### Changed
- Saving the storage Edit dialog changes only what you edited, and clearing an rclone parameter removes it.

### Fixed
- A mounted share that was revoked or expired says so on its row instead of looking healthy while every file fails, and clears when access returns.
- A storage mount that stops responding no longer slows file browsing or sign-in elsewhere in VibeSpace.

## 2.108.8 — 2026-07-11

### Changed
- Closing a session window keeps the session running in the sidebar by default, for every kind of session.
- The storage Edit dialog shows the current connection values, tokens and keys included, instead of blank "keep" fields.

## 2.108.7 — 2026-07-11

### Changed
- A plain terminal stays alive in the sidebar when you close its window, unless you have set the close behaviour yourself.

## 2.108.6 — 2026-07-11

### Changed
- When file access gets stuck, VibeSpace checks the storage mounts at once instead of waiting up to a minute.
- A Kubernetes deployment that stops responding for about five minutes restarts itself.

## 2.108.5 — 2026-07-11

### Fixed
- Importing a share of this same instance no longer freezes it; you are told to open the folder directly instead.

## 2.108.4 — 2026-07-11

### Fixed
- Files in a mount that is still connecting or not responding fail at once with a message instead of slowing the whole server down.

## 2.108.3 — 2026-07-11

### Fixed
- A mount whose host cannot be reached no longer makes VibeSpace unreachable; it is disconnected with a message saying why.
- A mount that stops responding later is disconnected automatically, with a message, so VibeSpace stays responsive.

## 2.108.2 — 2026-07-11

### Added
- Every top-level storage row can hold submounts, with + on S3, rclone, Drive and SFTP rows.
- In the container image you can use sudo in a terminal without a password.

### Changed
- A connection whose sign-in can't open its root shows a key icon instead of Connect and mounts through its submounts; once it can, it mounts normally.

## 2.108.1 — 2026-07-11

### Added
- A setting, "Hide empty thinking blocks" (on by default), hides thinking cards that have no text.

### Fixed
- Several sessions started in the same folder are no longer mixed up, so ending or resuming one acts on the right session.
- A remote session started outside VibeSpace no longer opens blank in chat, and its View History pages and searches again.
- Thinking cards collapse into runs again, and hidden cards no longer break thinking or Bash runs.

## 2.108.0 — 2026-07-11

### Added
- A storage connection can hold several mount points, listed as remote:path rows, and refreshing its token or keys fixes all of them at once.
- When Google Drive reports its sign-in revoked or expired, "Re-authorize Google Drive…" signs you in again and reconnects the mount.
- The Edit dialog lets you change every connection field of a mount, except those provided by the deployment.

### Changed
- Mounting with a bucket-scoped S3 or R2 token turns the entry into a connection and says what to do, instead of mounting a folder where every file fails.
- A storage connection can't be removed while mount points are still under it; remove them first.

### Fixed
- A wrong S3 bucket name fails at once with a hint (lowercase letters, digits and hyphens) instead of mounting a broken folder.
- Codex chats no longer show each assistant message twice after reattaching or a restart.
- The Import rclone config dialog no longer squeezes its rows into columns.

## 2.107.1 — 2026-07-11

### Added
- The storage Edit dialog lets you choose a custom mount point for any mount.

### Changed
- A storage connection provided by the deployment cannot be edited in the app; you can still change its name and mount point.

### Fixed
- Settings, Desktop, Usage, task detail and workflow windows come back after a page refresh instead of vanishing.

## 2.107.0 — 2026-07-11

### Added
- ✎ Edit on every mount row changes its name and connection settings, and a connected mount reconnects with them.
- ⧉ New mount from this connection makes another mount with the same credentials and a different bucket, path or prefix.

### Changed
- A My storage provided by the deployment can no longer be deleted in the app, only edited, renamed or unmounted.
- A mount can't be renamed while a folder you shared points into it.

## 2.106.5 — 2026-07-11

### Changed
- Thinking and Bash cards collapse together into one group, any Bash card starts one, and a running command shows "running…" on the group's header.
- Two thinking messages in a row now collapse, and the newest message collapses like the others.
- Your own role bar in the chat is now blue, so it never looks like the assistant's, whatever the theme.

## 2.106.4 — 2026-07-11

### Fixed
- On an instance with no sessions yet, the Remote tab shows machines and storage instead of "No sessions".

## 2.106.3 — 2026-07-11

### Fixed
- A My storage added to a deployment after its first start now appears at the next restart, and one you deleted stays deleted.

## 2.106.2 — 2026-07-11

### Fixed
- Creating or resuming a remote session without choosing an account uses the host's own CLI login instead of failing.
- The Manage Agents dialog no longer stretches sideways.
- Collapsed runs of thinking and Bash cards are really hidden in the chat.

## 2.106.1 — 2026-07-11

### Added
- Double-click the taskbar's resize handle to reset its size.

### Fixed
- The sidebar keeps its scroll position when agents update their status or tasks.
- Resizing the bottom taskbar no longer resizes the top bars.

## 2.106.0 — 2026-07-11

### Added
- Runs of thinking messages or Bash cards collapse behind a clickable "N × …" line, like in the Claude Code terminal (a setting, on by default).
- A setting keeps the activity spinner turning when your system asks for reduced motion, instead of pulsing.

### Changed
- The Settings window now opens on your other devices too, like other windows.

### Fixed
- Log in or Install in the welcome wizard pauses the tour, and "Back to setup" returns you to the same step.
- In the welcome wizard, an agent's name and version stay on one line and its buttons are no longer squeezed.
- Chromium starts in the container image's desktop.

## 2.105.2 — 2026-07-11

### Fixed
- A remote session opened on another device shows the live chat instead of a blank window.
- The history of a remote session that has ended is loaded from its host.
- A new session that is refused shows the reason in its window and in a toast instead of staying blank.

## 2.105.1 — 2026-07-11

### Changed
- Codex login always uses a link and a one-time code, which works on remote hosts and in containers.

### Fixed
- A terminal opened before the font list has loaded switches to your font once it arrives.

## 2.105.0 — 2026-07-11

### Added
- The welcome wizard's first step lets you pick a theme, applied at once.

### Fixed
- On a first visit, a terminal repaints in its real font once the font arrives instead of staying on a fallback.

## 2.104.1 — 2026-07-11

### Fixed
- Signing in with Clerk no longer fails with "window.Clerk is not a constructor".
- A container instance set up from a specific release commit can now update itself.

## 2.104.0 — 2026-07-11

### Added
- A Desktop window shows the container's own desktop in your browser, with no second password; the gear menu offers it where available.
- The container image includes a desktop with Chromium and Chinese, Japanese and Korean fonts.

### Fixed
- Websites that use WebSockets now work through the Web view's proxy.

## 2.103.0 — 2026-07-10

### Added
- Optional Clerk single sign-on: the login page offers "Sign in with SSO", open only to the emails or domains the deployment allows.
- If you are already signed in with Clerk you go straight in, and a wrong account is offered "Switch account".

## 2.102.0 — 2026-07-10

### Added
- The welcome wizard's first step lets you pick the language.
- An Install button in the wizard and in Manage Agents installs a missing Claude Code or Codex CLI.
- When the instance already has a password, the wizard offers "Change password…" so you can set your own.
- The container image comes with Codex, and CLIs installed into your home folder are kept across image updates.

### Fixed
- Updating a CLI or installing a global npm package in the container no longer fails with a permission error.

## 2.101.0 — 2026-07-10

### Added
- One instance can collect the diagnostics of a whole deployment and show them in a Fleet section of the Diagnostics report, never any content.
- Diagnostics forwarding can carry a token and can be set for a whole deployment.

### Fixed
- A terminal with several browsers attached no longer prints junk such as "^[]11;rgb:ffff/ffff/ffff" at the prompt.

## 2.100.6 — 2026-07-10

### Fixed
- A terminal repaints in its real font once web fonts finish loading, instead of keeping a fallback until you switch fonts.

## 2.100.5 — 2026-07-10

### Fixed
- A markdown link to a local file in the chat opens it in the file viewer instead of a broken web address.

## 2.100.4 — 2026-07-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.100.3 — 2026-07-10

### Fixed
- With the sidebar open, dragging a snapped or maximized window, or pulling out a tab, keeps it under the pointer instead of a sidebar-width away.

## 2.100.2 — 2026-07-10

### Fixed
- A desktop's preview is no longer blank after you switch desktops.
- A desktop preview updates after you drag a window back into the same snap zone.
- A snapped or maximized window no longer drifts away from the pointer while you drag it.

## 2.100.1 — 2026-07-10

### Fixed
- The Backup & migrate dialog shows each checkbox beside its label in two columns (one on phones), so it fits without scrolling.
- Wide dialogs no longer run off the edge of a phone screen.

## 2.100.0 — 2026-07-10

### Added
- Backup & migrate can carry your billing accounts — API keys and logged-in Claude and Codex subscriptions — protected by your passphrase.
- Backup & migrate has a new section for the usage pricing table: model rates and per-account discounts.

### Changed
- Backup & migrate also carries your language, your usage-view account choices and whether onboarding is done.
- An import never overwrites an account that already exists on the new machine.

### Fixed
- Task Groups can be exported and imported in Backup & migrate; the section was missing from both dialogs.

## 2.99.3 — 2026-07-10

### Added
- A Usage dashboard panel can split its series by a second dimension ("Split series by"), such as tokens per day per account, as lines or stacked bars.

### Changed
- The Account reconciliation preset now starts with tokens and cost per day for each account.

## 2.99.2 — 2026-07-10

### Fixed
- On phones, opening a window (Properties, task details, files, viewers…) or a dialog closes the sidebar, so the window no longer opens behind it.
- On phones, tapping a billing chip in the window switcher keeps the window list open under its menu.
- The Usage window no longer shows horizontal scrollbars at any width; panels, numbers and tables fit their space.

## 2.99.1 — 2026-07-10

### Added
- On phones, the chat status bar shows which account the session bills to; tap it to switch accounts.
- On phones, each session in the window switcher shows its account, and tapping the account lets you switch it.

### Changed
- The Usage dashboard follows its window's width, folding to one column in a narrow window even on a wide screen.

## 2.99.0 — 2026-07-10

### Added
- The phone navigation bar has a ⚙ menu (Usage, Manage agents, Diagnostics report, Settings, Backup…) and a quota chip that opens the usage popup.
- Right-click or long-press a session card and choose "Switch billing…" to change its account without opening its window.

### Changed
- On phones, the usage popup and the ⚙ menu open as full-width sheets below the navigation bar.

### Fixed
- On phones, the Usage dashboard shows one panel per row instead of pushing its right column off the screen.

## 2.98.0 — 2026-07-10

### Changed
- Every Usage dashboard chart — line, bar and donut — has the same hover tooltips, legends you click to hide a series, and your theme's colors.
- Bars for hours, weekdays and days stand upright, bars for models, accounts and projects lie flat, and bars with mixed units get two axes.
- The dashboard has five presets, including a new Model comparison and fuller Cost overview, Token throughput and Account reconciliation.

### Fixed
- Usage dashboard charts no longer render black.

## 2.97.0 — 2026-07-10

### Added
- A Usage dashboard panel can show several metrics at once; a line chart mixing units, such as cost and requests, gets a second axis by itself.
- Line charts have a legend with values on hover, and you can turn each series on or off.
- Bar, big-number and table panels show every selected metric side by side.

## 2.96.0 — 2026-07-10

### Added
- The Usage window is a dashboard of panels you build: pick a metric (cost, requests, tokens, cache hit ratio, sessions), a breakdown and a chart type.
- Each panel has a ✎ editor and a ⋯ menu to move, resize or remove it; "Add panel" adds one and the Panels… menu offers four presets.
- Your dashboard layout is saved with your settings and is the same in every browser you use.

### Changed
- The previous fixed layout of the Usage window is still there as "Classic view".

## 2.95.0 — 2026-07-10

### Added
- The Diagnostics report tracks more performance numbers: reconnect outages, chat load and search times, session start time, upload speed and server load.
- Slow server requests are recorded for the Diagnostics report without your file paths.

## 2.94.0 — 2026-07-10

### Added
- The Diagnostics report has a Performance metrics table: load time, page memory, open windows, UI stalls, and server memory and responsiveness.

## 2.93.0 — 2026-07-10

### Maintenance
- Test and release tooling only; nothing changes for you.

## 2.92.0 — 2026-07-10

### Changed
- The file explorer, the file and hex viewers and the Workflow detail window are fully translated into Chinese and Japanese.
- Menu labels use sentence case everywhere, and every "Custom..." item now reads "Custom…".
- The CSV, Excel and PowerPoint viewers follow your theme's colors, and the code editor's light theme takes its accent from your theme.

### Fixed
- Scrolling up through a very long chat no longer fails with an error while it loads older messages.

## 2.91.0 — 2026-07-10

### Changed
- Long chats scroll more smoothly, and the chat minimap keeps up as new turns arrive.
- Moving a window in the taskbar's Move mode is smoother, and the sidebar refreshes faster when you have thousands of sessions.

### Fixed
- Closing the code editor, the host setup dialog or the Google Drive sign-in no longer leaves it working in the background.
- Mounted storage no longer fills its log with routine messages, so the real cause of a mount failure is easier to see.
- Removing a remote machine also deletes its cached transcripts, and leftovers are cleaned up after 30 days.

## 2.90.1 — 2026-07-10

### Fixed
- With VibeSpace open in several browsers, window moves reach the others again and an idle tab no longer puts old window positions back.

## 2.90.0 — 2026-07-10

### Fixed
- Deleting the desktop you are on no longer wipes the layout of the desktop you land on.

## 2.89.3 — 2026-07-10

### Changed
- Manage agents → Agent instructions is a collapsed section next to the VibeSpace integration row, marked "customized" once you set anything.
- Each agent instruction has its own labelled field, and the stop-nudge conditions read as sentences with the numbers inline.

## 2.89.2 — 2026-07-10

### Fixed
- After a server restart, chat history no longer stops partway with later replies and tool cards missing; affected chats show in full again.
- A single unreadable record in a chat's history is skipped instead of cutting off everything after it.

## 2.89.1 — 2026-07-10

### Fixed
- A session still running through a server restart no longer loses its saved output, so its history stays complete after later restarts.

## 2.89.0 — 2026-07-10

### Added
- In Manage agents → Agent instructions you can set when the stop nudge fires: minutes without a status update (default 10) and the gap to the next (default 30).

### Fixed
- Tab groups no longer show a stray billing badge left of the tabs, and the last window gets its own badge back when a group breaks up.

## 2.88.1 — 2026-07-10

### Fixed
- Billing badges no longer vanish from windows in a tab group or from a window you pull out of one.

## 2.88.0 — 2026-07-10

### Added
- Manage agents → Agent instructions also lets you add your own text to every prompt and to the stop nudge, each in its own field.

### Fixed
- Messages you send while the agent is working no longer disappear from the history after a restart, a resume or in a read-only view.

## 2.87.0 — 2026-07-10

### Added
- Manage agents → Agent instructions lets you give every agent your own instructions (reply language, house rules), sent once per session and again on edit.

### Fixed
- Server-side settings (quota refresh, usage polling, subscriptions on remote machines, agent reminders, telemetry, hiding empty hook cards) now take effect.
- Switching billing or resuming a session keeps the window's place and size instead of opening a default centered window.
- A message you send that starts like a hook notice (such as pasted "Stop hook feedback: …") shows as your message, not a dim notification card.
- Stop hook reasons and other notification cards are no longer cut at 80 characters; the full text is behind the expander.
- VibeSpace uses less memory and CPU with many Codex sessions and after a sub-agent's turn is interrupted.

## 2.86.0 — 2026-07-10

### Added
- A Task Group checklist item can carry a longer detail (acceptance criteria, paths, background) beside its one-line text.
- In the log viewer's Checklist tab, details expand in place, every item can be edited inline, and new items can get a detail.
- Agents can add and read checklist details too, and details travel with repo exports and the Markdown copy.

## 2.85.0 — 2026-07-10

### Added
- A Task Group log viewer opens in its own window with Checklist and Activity log tabs, search, a session filter and "Copy as Markdown".
- Activity entries show which session filed them (click the chip to filter), and checklist items show who added and who ticked them.
- Open the log viewer from the ⧉ buttons in the task detail window or from "Checklist & activity…" in the board header's menu.

## 2.84.0 — 2026-07-10

### Added
- VibeSpace records errors and feature use (names only, never content) on your machine only; in Settings you can turn it off or set a forward address.
- ⚙ → Diagnostics report… shows recent errors, events per day, and tables by event and by version.

### Fixed
- A newly added subscription no longer shows usage from before you added it, and its past usage figures are corrected.
- blob: and data: links open in the Web view again, and so does the chat's HTML Preview button.
