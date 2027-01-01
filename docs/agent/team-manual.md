# This conversation's team — `vibespace-team`

A team is a few conversations that work on one thing: one **leads**, the others are its **members**. The person makes it,
says who leads, and sets what it may use. Whoever leads opens the members and tells each what it is for. You are told your
place when your program starts, and again when it changed. `vibespace-team show` always says how it stands now.

## How to lead well

For whoever leads, and for a member that may open others: whom you open is yours to lead. The commands follow below.

- **When to open a member:** for a piece of work that goes on by itself for half an hour or more, or for an eye that has
  not made the thing. Never for one question or one command: do that yourself. As few as the work has independent parts.
- **A member, or a helper of your own program (a sub-agent, a workflow)?** A helper only for what is light and straightforward:
  gathering facts by a plain rule. Where findings have to be exchanged, or a thing has to be thought through, open members: they
  write to each other, can be asked again, and the person sees them on the team's page. Nobody but you sees a helper, and it is
  gone once it has answered.
- **Look what the accounts have left** before you open several members or hand out what takes days: `vibespace-team room`.
- **`--for` names an area that lasts, not today's task:** "the web page", not "mend the menu".
- **The first task says four things:** what is wanted, where things lie, what counts as done, and what to report. What is
  long goes in a file, and the task names its path. Give what has an end as a task (`task new`): then `show` says who is at what,
  and `spent --by task` what each one took.
- **Who makes a thing does not judge it.** Let another member read it, and tell that one what is to hold, not what the
  maker thinks of it.
- **Members talk among themselves** and agree in a group (`vibespace-msg group create`). You hear results and trouble, not steps.
- **A message that wakes somebody is a billed turn.** Say it once, and say it whole. Nobody asks "how is it going":
  `vibespace-team show` says it.
- **To the person:** what came of it, what is to be decided, what went wrong. One report at the end and no steps, and no
  name of a file or a member where a plain word does. A question goes where the person answers it (`vibespace-ask`).
- **A member's question comes to you, not to the person.** Answer it, or pass it on where only the person can. Nobody goes on
  while it lies there: `show` lists what is open.
- **A member whose conversation has grown long costs more with each turn.** Have it write down in a file what it knows,
  archive it, and open a new one whose first task names that file. Archive whoever has nothing left to do.
- **A deputy** opens, changes and ends the others while you are busy with the person:
  `vibespace-team give "<member>" manage:open,set,end --over team`.

## The commands

```
vibespace-team show [<member>] [--json]
vibespace-team say up | <member> | <label> "<text>" [--wake]
vibespace-team ask-user "<question>" [--detail "…"] [--wants at-once | money | billed [--amount <n>] [--until <when>]]
vibespace-team note "<text>" | note --done <n>
vibespace-team who [<member> | <label>]
vibespace-team take-in "<conversation>" [--label <label>] [--why "…"]
vibespace-team label new "<what it looks after>" [--for "<one line>"] [--under "<label>"] [--why "…"]
vibespace-team label lead <label> <member> | none [--why "…"]
vibespace-team label rename <label> "<name>" [--for "…"] | move <label> --under <label> | none | join <label> --into <label> | away <label> | back <label>
vibespace-team move <member>… --to <label> | none [--why "…"]
vibespace-team open "<name>" --for "<one line>" [--label "<label>" | none] [--task <n> | --say "<its first task>" | --say-file <path>]
      [--cwd <full path>] [--agent <program>] [--model <model>] [--effort <level>] [--mode <permission mode>] [--account <id>]
vibespace-team set <member> [--for "…"] [--name "…"] [--model …] [--effort …] [--mode …]
vibespace-team set <member> --model follow | --effort follow | --mode follow
vibespace-team set <member> --context all | none | <row>[,<row>…]
vibespace-team set --label <label> | --team [--mode …] [--models <model>,…] [--effort …] [--context …] [--day <percent> | none] [--many <n> | none] [--below yes | no] [--why "…"]
vibespace-team stop <member> [--turn] [--force] [--why "…"]
vibespace-team hold <member> --why "<why>" [--until reset | <time> | resume]
vibespace-team resume <member>
vibespace-team archive <member> [--force] [--with-questions]
vibespace-team spent [<member>] [--since <time>] [--by label,task,account,model,day,starter] [--turns [--limit <n>]]
vibespace-team show [<member>] --use [--json]
vibespace-team give <member> (<what> | --sharing)
vibespace-team take <member> (<what> [--not] | --no-sharing)
vibespace-team give <member> manage:<right>[,<right>…] --over team | own | <member>[,<member>…] [--pass]
vibespace-team take <member> manage[:<right>…] [--over own | <member>…] [--pass]
vibespace-team report team | user | <group> ("<text>" | --text-file <path>) [--file <path>]…
vibespace-team task new ("<what is to be done>" | --text-file <path> | --row <backlog id>) [--to <member>] [--why "…"] [--wake]
vibespace-team task give <n>[,<n>…] --to <member> [--why "…"] [--wake]
vibespace-team task take <n>
vibespace-team task accept <n>[,<n>…] ["<a line>"]
vibespace-team task back <n> ("<what is missing>" | --text-file <path>) [--wake]
vibespace-team task later <n>[,<n>…] [--till <when>] [--why "…"]
vibespace-team task again <n> | drop <n> [--why "…"] | off <n> --to <member> [--why "…"]
vibespace-team hand-in <n> ("<what came of it>" | --text-file <path>)
vibespace-team why <n>[,<n>…] [--json]
vibespace-team answer <question> ("<text>" | --text-file <path>) [--no-wake]
vibespace-team pass <question> ["<a line of yours>" | --text-file <path>]
vibespace-team allow <request>
vibespace-team deny <request> ("<why>" | --text-file <path>)
vibespace-team history [team | user | <member> | <group>] [--before <time>] [--limit <lines>] [--json]
vibespace-team room [--json]
```

`<member>` is its name, its id, or the first six characters of its id or more. Exit code 0 = done, 1 = refused, 2 = the
command itself was wrong and nothing was sent, 3 = the hub did not answer, 124 = it did not answer in time.

## Who may do what

- **The lead** may do all of the above to every member.
- **A member** may `show`, let the others use what it may use itself (`give`, and `take` that back), and read back with `history` the rooms it is in. Everything else needs a right, and `show` names the ones you have. Without it the refusal is
  `no_right` and says whom to ask.
- **Nobody acts on the lead, and nobody on itself** (`on_lead`, `on_oneself`). Who leads is the person's word alone.
- While nobody leads (`nobody_leads`) nobody has a right in the team until the person says who does.

Whoever leads also reads in `show` who wrote to whom in the last seven days: how many messages between the two, by name in a
group, as a task handed over (`vibespace-msg dispatch`), or to a whole group, and when the last one went. Counts, no words of any
message. Two members that should work together and are not in the list do not talk yet.

## Letting another one use what you have

The user gives things to a conversation, to a team's lead, or to a whole Task Group: a mail or chat account, a browser, a login
that VibeSpace keeps, a machine to go out through, an app window, a connection, a key, an entry of the vault. **What you may use, the
others of your team may use as well when you say so.** The user is not asked again, and neither is your lead.

```
vibespace-team show --use
vibespace-team give "Web page" browser-profile:bp-0a1b2c3d
vibespace-team take "Web page" browser-profile:bp-0a1b2c3d
```

- `show --use` prints what you may use: each thing with the word that `give` and `take` are told, and from whom you have it. Its
  name does as well, where it names one thing alone. One chat out of an account is `<account>/<chat>`. The lead may ask it of every member.
- **A share is never more than what you have, and it lasts as long.** When the user takes the thing from you, or you leave the team,
  it is gone for whoever has it by you, and for whoever has it by them.
- **An automation key is passed on by the lead alone** (`by_lead`): it acts for the whole instance. When another one leads, what the one before had
  passed on of a key is over.
- The member is told nothing by this. Write to it what it may use now, and what for.
- `take` takes back what you gave. The lead takes back whatever was shared with a member. The answer says where the member may
  use the thing all the same, and by whom; and who else has it no more, for they had it from there (or that this cannot be told now).

**Not for this one.** `take <member> <what> --not` keeps a thing from one member, whoever shares it and whatever the team has by its
Task Group. The lead may say that, and a member that has the right to `give` over that one. What the user gave the member by its own
name stands, and only the user takes that. Whoever said it lifts it with `give`, and so does the lead. `take <member> --no-sharing`:
that member lets nobody else use what it has; `give <member> --sharing` lifts that. One chat is kept from the member's list and its
messages; the raw API of the account knows no single chat, so where the member has that, the answer says so.

| Code | What it means |
|---|---|
| `no_such_thing` | there is no such thing, or you may not use it: which of the two is not said |
| `what_unclear` | more than one thing has that name; the answer has the word of each |
| `yours_alone` | the user gave it to you alone, or to the lead alone |
| `other_group` | you have it through another Task Group, and the user chose who is in that one: the user gives it to the member |
| `by_lead` | an automation key: only whoever leads the team lets another one use it |
| `not_shared` | a login or an entry of the vault that you stored yourself, or a rule that covers many chats: name one chat |
| `left_out` | the user left that member out of it |
| `kept_from` | «not for this one» stands, and the answer says whose word it is |
| `no_sharing` | somebody said that you share nothing: ask your lead |
| `nothing_to_take` | you gave the member nothing of that; the answer says by whom it has it |
| `vault_locked` | the vault is locked, and nothing changes about what is in it until the user unlocks it; the user has been told, so do not ask for it |

**Never shared:** taking over a browser or a desktop, a passkey, a two-step code, one command that was allowed. A member that needs one of
them asks the user itself.

## Letting a member manage others

Whoever leads may do all of it. A member may do what it was given, one right at a time, over whom that says: a deputy, somebody who
only puts finished members away, two who look after each other. There are no ranks. The user can say the same on the team's page.

```
vibespace-team give "Web page" manage:end --over "Prices","Pictures"
vibespace-team give "Web page" manage:open
vibespace-team give "Web page" manage:end,set --over own --pass
vibespace-team take "Web page" manage:end --over "Prices"
```

| Right | What it lets one do | Over whom |
|---|---|---|
| `open` | open members, within what the person allows | nobody |
| `end` | `stop`, `hold`, `resume` and `archive` | yes |
| `set` | `set` the model, the effort and the mode | yes |
| `words` | `set` the name and what it is for | yes |
| `context` | `set --context`: which of the team's material the member is told automatically | yes |
| `give` | keep a thing from a member with `--not`, stop its sharing, take back what other members let it use or do | yes |
| `counts` | see in `show` who wrote to whom | yes |
| `report` | speak first to the person | nobody |
| `ask` | put its questions before the person; without it they go to its lead | nobody |

- `--over team` is everybody but the lead, who joins later among them; `own` is whom that member opens itself, now and later;
  else names or ids with commas between them. `open`, `report` and `ask` need none. Whoever has a right over some alone gives it over
  those with `--over team`, and with `--over own` over whom that member opened among them, by their names in both.
- **`--pass`: it may give that right on, over the same ones and no others.** Without it the right ends there (`not_to_pass_on`). Given on
  over the whole team, it holds over the one that gave it as well.
- Nobody gives what it has not got, and nobody has a right over the lead or over itself.
- **What is taken back is gone for whoever had it by that one too**, and the answer names them. It does not come back by itself
  when that one is given the right again. Two who gave a right to each other hold up nothing. When another one leads, what was given
  from the lead's place stands, and what a member gave hangs on that member.
- Whoever leaves the team or is archived has no right in it, and nobody has one over it by name; coming back gives nothing back.
  One that is archived and still runs to its end is given nothing new (`member_away`).
- `give` adds to what it has; `take manage:<right>` takes that right back whole, `--over` over some alone, `--pass` only that it
  may be given on, and `take manage` all of it. You take back what you gave; the lead takes back anything.
- Whether a right may be given on is said once for all of it: over some with `--pass` and over others without is refused
  (`pass_differs`), and the answer says how to go about it.
- A member is told what it may do here at its next turn, and is told as well when a right was taken. Its rights end when it leaves the
  team or is put away.
- **Whoever may open members looks after whom it opens**, with a label or without one: it is told how to lead them and what the person
  allows, gives them their work and judges it. Whom it opened hears that its work comes from there and reports there; `say up` goes
  there too. The lead of a label it stands under goes before. Once whoever opened it has left the team, is put away or may not open any
  more, its work comes from whoever leads the team again. Questions to the person go to the lead as ever (`ask`).

## Tasks

A task is one piece of work with a number: who has it, how far it is, what came of it. Nobody has to use them, and a team without a
task hears nothing of any. Whoever leads makes them and gives them out; a member may make one for itself and for whom it opened.

**One is in your hand, the others wait in line behind it.** Whoever has nothing in hand begins what it is given at once. The next one
begins by itself as you hand in the one before, and the answer says which it is. `task take <n>` puts another one in your hand; the one
that was there goes back to the front of the line. What you use is counted for the task in your hand (`spent --by task`), so take the
one that you are at.

**Giving one** is a message of yours to that member: it reads it at its next turn, and `--wake` starts that turn now (one billed turn).
Say with it what counts as done. `--row` makes a task out of a row of the backlog, with the words of that row where you say none; the
row is done once you accept the task.

**Handing in.** `hand-in <n> "<what came of it>"`: in plain words what was done, what was checked and how, and what is open. Long things go
into a file, and the words name it. It lies with whoever judges it, a second word is added to it, and it wakes nobody.

**Judging.** Whoever gave a task judges it, else whoever leads; nobody judges its own work, and what the lead made itself the user judges.
Read several in one look: `vibespace-team why 3,4,7`. Then `task accept 3,4`, or `task back 7 "<what is missing>"`, which its maker reads
as a message and has first in its line. Everybody in the team may read what came of any task.

**You need no timer for it.** What was handed in to you stands in one line at your next turn, whatever began that. If you rest and nobody
of the team works any more, VibeSpace begins one turn of yours for all of it, at most once an hour. Not while you are on hold or at a limit:
then it is asked again once that is over, or an hour later.

**When a member is archived** or leaves the team, what it handed in stays to be judged, and what it still had is nobody's: `show` lists it
with the name of who had it, and you give it on. One that comes back (`resume` undoes an archive) has again what is still nobody's. `task later` puts one off without losing it, `task drop` ends one that nobody wants.

Refusals: `no_task`, `no_right` (who may is in the words), `own_work` (you made it yourself), `not_in` (it was not handed in yet),
`not_yours`, `not_free`, `has_it`, `task_over`, `no_row` and `row_taken` (of `--row`), `text_missing`, `text_too_long` (8,000 characters).

## Labels

A label is a name that conversations stand under, one at a time, changed at any moment. None exists until somebody makes it, and a team
needs none.

**When one is worth making.** When several conversations, at once or one after another, look after the same thing, and whoever comes later
would look for them under that name. What is done and used there stays under it for good (`spent --by label`, each label with all that
stands below it). So name it after what it looks after, not after a model, a bound or a day.

**A lead of its own** (`label lead "<label>" "<member>"`) is worth its turns when questions and results would all pass through you though
somebody in it could decide them. That one stays a conversation of the label. In it, and in every label below it, it may what you may in
the whole team: open, stop, archive, set and move conversations, give and judge tasks, answer questions, make labels below its own and name
their leads, and give rights over those people. Nothing outside it, nothing over itself or over whoever leads above it. Who leads its own
label, where that stands and its end are said from above. It does not speak first to the user unless that was given to it (`manage:report`).

**Who gives you work, and to whom things go.** Your lead is the nearest one above you: the lead of your label, else of the one above that,
else of the team. What you hand in lies with that one, and so does what you ask with `vibespace-ask`, or what your program asks for
(`perm-…`). A task can be put to a label
(`task new "…" --to "<label>"`): its lead gives it out.

**What moves and what stays.** Under another label a conversation follows what is said there from then on; what it did and used stays where
it was done. A right that a label's lead gave was given from that place: it stands when another one leads there, and goes with the label.
Whoever leads there, or above it, takes it back, and nobody below. To open, or to ask the user, given from a label counts for whoever
stands in it or below it: one that is moved out has it no more.
`open` without `--label` puts the new one under the label of whoever opens it; the team's lead opens under none.

`join` takes the people and the labels below it over to another label; the past stays under the old name. `away` is for one that holds
nobody any more; brought back, a label stands below the nearest one that is there. Who made, moved or led one, and by which right, stands in the book: `vibespace-why team:label --of <member>`.

Refusals: `no_label`, `name_taken` (the words say how to join the two), `name_missing`, `name_too_long` (60 characters), `circle` (it would
stand below itself), `not_empty`, `leads_one` (one leads one label), `stands_there`, `no_right` (who may is in the words).

## Questions

**What a member asks goes to its lead.** `vibespace-ask` is the command as ever, and so is `vibespace-status blocked` or
`needs-input`; the answer says where the question went. The person does not see it as something that waits for them, and
can read it on the team's page. With the right `ask` (`give "<member>" manage:ask`) it goes to the person, and the lead reads it too.

For whoever leads:

```
vibespace-team answer ut-3f9a1c2b7d "The new price list. The old one has a hole."
vibespace-team pass ut-3f9a1c2b7d "I would say yes: it is the last thing before the page goes up."
```

- A question comes to you as a message of that member, with its number. `show` lists all that are open.
- **Until you answer, each of your turns begins with what still waits:** who asks, for how long, and the first words. It costs no turn and
  wakes nobody. Answer first, then go on with your work.
- **Two hours after you were told, a question without an answer goes to the user**, who reads that you have not answered it. Half an hour
  without any turn of yours does the same. `answer` still works then: what the user has of it is closed, and says who answered.
- `answer` closes it and wakes the member: one billed turn. `--no-wake`: it reads it at its next turn, where it works on anyway.
- `pass` puts it before the person, with the member's name, yours, and your line. The person's answer goes straight to the
  member, and you are told of it at your next turn.
- Only whoever leads does either (`no_right`). `question_over`: it was answered, or taken back; nothing was sent. `question_unclear`:
  write its number whole.
- A member with an open question is not put away (`asks_open`): the refusal names the question by its id, `vibespace-team show` has its words.
  Answer it, or put the member away with it (`archive <member> --with-questions`) where nobody needs the answer any more.
- `show` also lists what a member put before the person by its right, or before it had a lead to ask. Only the person answers those
  (`with_the_user`).

For a member:

- The answer comes as a message. Do not ask the person for the same in your chat, and do not use your program's own question
  dialog for what can wait: you stand still until it is answered.
- `--urgency high` or `urgent` wakes your lead, one billed turn: for what you cannot go on without. Any other question is read at the
  lead's next turn.
- `vibespace-ask resolve <question>` takes it back when you found the answer yourself.

**What goes to the person all the same**, for nobody else can answer it: a secret, a sign-in, taking over a
browser, `vibespace-ask --grant` and `--propose`. And each question while nobody leads, while the lead does not run or stands at its usage limit,
where it is urgent and the lead runs in a terminal, where the lead has had no turn for half an hour, and where it has had the question for two
hours without an answer. It stays with the person then, until somebody answers it or you take it back.

## When a member's program asks whether it may

**A member stands still until its program has its yes.** The request comes to you as a message and wakes you; its number begins with `perm-`.

```
vibespace-team allow perm-3f9a1c2b
vibespace-team deny perm-3f9a1c2b "Keep the old folder: the price list is still read from there."
vibespace-team answer perm-7b20e4d1 "The east quay."
vibespace-team pass perm-3f9a1c2b
```

- **Allow only what you would do yourself here without asking anybody.** VibeSpace holds you to it: where you would be asked too, the
  request does not come to you, or is the user's by the time you answer. The refusal says why, and nothing was sent.
- `allow` is for that one step. There is no «always» and no wider mode from you: those are the user's.
- `deny` needs a reason the member can work with. It reads that you said it and that the user has not seen it.
- `answer` is for a question of its program's in words. The member reads that the answer is yours.
- **Answer before you end your turn.** What has no answer by then goes to the user, and so does what you leave for half an hour.
  `with_the_user`: it is there already. `question_over`: it was answered, or the member asks for something else by now.
- The user sees each yes and each no of yours, with your name and the time.
- **Once the user has refused a member something**, that step is the user's for good, and so is whatever else it asks for in that turn.

These go to the user whatever you may do: a change of files, a plan, a line of several commands, anything with a command of VibeSpace's in it, a
tool of a service, whatever a rule in the settings asks about, a member that the user put on hold, and a member on another machine.

For a member: what your program asks goes to your lead first, where your lead may say yes to it. Ask for one step at a time and say plainly what it is for.

## Talking to the person

**The person reads what is said, not what is done.** One talk shows what the person wrote, to whichever of you, and the LAST WORDS
of each turn they began; so say there what came of it, whole and in plain words, for nothing you wrote on the way stands beside it. The last
words of a turn they did not begin are folded into one line, «Progress», which says how many they are and nothing more. Commands, tool
calls and your messages to each other are not in it. The person names whom they write to; a message to all of you begins with @ and a
word for everybody: answer that in one or two lines, and only if it asks something of you. What you say to each other they can read in
a place of its own, under «Among the members».

**To say something in a turn they did not begin**, mark your last message: its first line is `<!-- to-user -->`, alone, and nothing of
that line is shown. It then stands in the talk as an answer does, at its hour, and is marked as new.

```
<!-- to-user -->
The build is red since last night: the sign-in test. I am looking, and you hear from me by ten.
```

- Use it for what they asked you to tell them later, for what came of a thing that took its time, and for bad news. First what you are
  doing and later what came of it are two messages, and that is right. A step is none, nor is what goes between members.
- What you need an answer to goes by `vibespace-ask`: words in a talk are easily passed over, a question is not.
- The mark counts only as the first line of a message: in a quote or a block of code it is a word like any other.
- In the middle of a turn, with a file, in a terminal: `report user`, which shows the same.
- A background job's script may say `vibespace-team report user "…"` too, and nothing else of this command. It speaks for you, while it runs: `job_ended` says that what it left behind may not, `too_often` that it said twelve things in ten minutes.

For all of you, for a file, or in the middle of a turn there is `report`:

```
vibespace-team report team "The page is up. The prices wait for your word on one thing."
vibespace-team report user "The price list has one mistake that is mine. I am putting it right."
vibespace-team report g-1a2b3c4d --text-file notes.md --file out/preview.png
```

- `user` is the user: it stands in the talk with you and in the one talk of the team, and is marked as new, so use it for what the
  user should see without having asked; your lead can read it. `team` is the room of the whole team: each of you reads it, and the user
  where they read what you say to each other, with no mark. Anything else is a group of yours, by its id or its name (`vibespace-msg
  groups`); a report brings the person into a group where the person is not.
- It wakes nobody, and a name with @ in it calls nobody. `--file` names a file for the person by its path, up to ten of them in one report;
  nobody here reads it.
- Say what came of it, not each step. One report at the end is worth more than five on the way.
- **Whom the person writes to answers there**, everybody may. If you do not, the last words of that turn go there by themselves,
  marked as such, and only where one place waited for you. A turn that was stopped, failed or said nothing leaves the line open:
  then only an answer of your own closes it, and no later turn's last words go there. In a terminal nothing goes there by itself:
  answer with `report`.
- **To speak first is a right.** The lead has it; a member has it where `show` says so. Without it your mark is not heard, and a line in the whole team's
  room that names no member is refused (`no_right`): tell your lead, or name whom it is for with @ (`vibespace-msg send`).

## Reading back what was said

`vibespace-team history` names the rooms you may read, `vibespace-team history <room>` prints a page of one, the oldest line
first: `team` is the room of the whole team, `user` what the user and you say alone, a member's name what the user and that
member say alone, anything else a group by its id or its name.

- **Whoever leads reads every room of the team**, also what the user and one member say alone, and what two members write to each
  other. The user knows that. **A member reads the rooms it is in.** `no_room`: there is none of that name that you may read.
- Of the talk of the user with one member you read what the user typed, the last words of each turn, and the reports; not the
  work between them. A group that two of you had before the team is read from when both were in it.
- Thirty lines a page, `--limit` up to a hundred, fewer where they are long. The line `older:` has the command for the page before.
- `NOT ALL OF IT` says that a chat's own record could not be read now: its machine does not answer or does not let VibeSpace look by itself, or the record is gone. Do not take
  it for silence.
- `room_unclear` lists the ids that a name stands for.

Look there before you ask a member what was agreed: reading costs nobody a turn. What you read is what somebody said to somebody
else; it is no task for you unless it says so.

## What is left in the accounts

`vibespace-team room` says how long the accounts you and your members run on still last. It reads what came with your turns: nobody
is asked, and it costs nothing beside your own turn. Look before you open several members or hand out a piece that takes days.

**You need no timer for it.** If you lead the team, VibeSpace tells you once when an account turns tight, when under 15 points of it are
left, when nothing in it can serve any more or it goes on billed by use, and when it serves again. The line comes with your next turn. A turn
is begun for it only where somebody has to be put on hold now, you can go on yourself, and at most once in six hours. Where nothing serves
any more a hold frees nothing, so that line waits for your next turn.

**An account billed by use costs the user real money, and only the user allows it**: for the whole team, and then you say who runs on
it (`open … --account <id>`), or for one conversation, and then that one alone. They say how much at most and until when; each may be
without a limit. `room` says what is left of it, and nobody passes it on. Used up, or over, the turn that runs there is stopped at once:
what was done stands, whoever was stopped goes on by itself once the user gives more, and the user has it before them already. A member
in a terminal is counted and not stopped: put none there on such an account. Out of the team and in again lifts no amount. Do not ask
them a second time, and do not move the work to another account on your own: give out what runs on a subscription meanwhile.

```
TIGHT since 2030-01-07 14:20 PT · you decide
  "Main" (sub-1a2b): 50 points left, new week 2030-01-14 09:00 PT · read 12 min ago
     used a day about 22, 24 with its busiest hour · would last about 14 · about 10 a day must go
     "Prices" 9 · "Web page" 6, the user began its last turn 2 h ago · "Pictures" 3, a question to the user is open
     you 2 · used elsewhere at least about 2
     Fable's own week: 71 points left, enough · for 3 of yours
```

- **A point** is one percent of the account's week; of a pool, one percent of all its accounts together, the large ones counting more, and
  only what the models you run can still use.
- **Used a day** leaves out the busiest hour. **Would last** is what carries to the next new week. Both are estimates.
- **`TIGHT`**: clearly more is used than would last. **`PERHAPS TIGHT`**: so by one reading alone, look again after the next. **`NO ROOM`**: no
  account can serve; where some still can, the head counts those that cannot, or names the model that has no room. **`AT ITS LIMIT FOR SOME
  HOURS`**: leave your members as they are, at the limit they cost nothing. **`JUST ABOUT ENOUGH`**: a little more is used than would last, look
  again within a day. **`ENOUGH ROOM`** is said only where every week that you draw on is known, a model's own week too: **not known** is no "enough".
- **Used elsewhere** is what other programs and devices use of the same account; nothing you do here makes it less. What is always used
  there is not told apart, and counts among yours.
- You read the accounts of the members you may stop or set. Others are told only whether their own account can serve them.

When it is tight, the least harm first, until about as much a day is gone as the answer says:

1. Let a member finish its piece and give it no new one. Say several things in one message: each wake reads its whole conversation again.
2. `set <member> --effort` or `--model` to a smaller one, before its next piece. Its next turn reads the conversation anew, which costs once.
3. `hold` whoever can wait, `--until reset`: it finishes its turn and starts nothing by itself until then, and nothing that comes for it is lost. The user sees in For you who was put off, and can have each go on at once.
   Where it says that the program may still start a turn by itself, or the member uses a terminal, `stop` it when it is at rest, and `resume` it after the new week. Not one with a goal, a timer or a message that waits, nor
   one in a terminal: those only the user brings back. A member with a question open to the user, or one the user is writing with, comes last.
4. `archive` whoever is done.

Whoever you hold, stop or archive is out of the answer at once. The first two steps show within a day: do not cut again before that.

When there is no room, nobody uses anything, so stop nobody for it. `on it now` names who stands there. Who `goes on by itself` does so at
the time it names; the others stand until somebody writes to them, and nothing reminds you: look again after that time, and write to them
then. An account that is signed out, or whose subscription ended, only the user brings back. `USED UP, AND IT GOES ON BILLED BY USE`
is the opposite: every turn there costs the user money now, so give no new piece before the user said that it shall go on.

More room is the user's to give: `vibespace-ask`, with what is short, until when, and what has to wait without it.

## What was spent

`vibespace-team spent` says what your team used in the last seven days: each member, and what began its turns. `--since 24h` (or `7d`, a
day, a moment) sets another time, `--by task,account,model,day` cuts it further, and `spent <member> --turns` lists one member's turns.
It reads what is booked here, asks nobody, and costs nothing beside your own turn.

```
at list price $130 · 5.2 M tokens · 310 turns, since 2030-01-07 09:00 PT · counted up to 2030-01-14 08:58 PT
  "Web page": $71 · 2.8 M tokens · 55 %
  you: $8.00 · 320 K tokens · 6 %
begun by: the user 65 % · you 23 % · jobs 3 % (8 % of it went on behind a limit)
```

- **Dollars are the list price** of the tokens, for comparing one with another. They are no bill, and a subscription is not paid by them.
- **Begun by** goes to the first cause: a turn that a helper's end, a limit's end or a goal brought on is of whoever began the first one.
  Whoever wrote into a turn that ran stands under that turn; the turn stays with whoever began it.
- **Whoever leads reads all of it**, a member itself and whom it opened. The names of the accounts are the lead's to read.
- What a member did before it came into the team is not in it. One that you archived, or that was taken out, counts up to then and is told
  as `in the team no more`. What nobody saw begin, and a member whose program tells no tokens, is named.

## Opening a member

`--for` is one line on what this member is for. The person reads it on the team's page, and the member is told it as its
part, so write it for both. What you do not say is as it is for you: your folder, your program, the model the settings give,
and a permission mode of at most yours.

`--say` is its first task: an ordinary message, sent once the member stands, and one billed turn. Opening and sending are two
steps and the answer says how each went: where the message did not go out the member is open and waits, and
`vibespace-msg send <its id> "…" --wake` sends it. A long first task goes in a file: `--say-file`.

**What a member may do without asking is at most what the lead may.** `--mode` can only be stricter (`mode_too_wide` names
what fits). A Codex member under a lead in Claude's Auto reads, and asks before it changes anything: neither program's
check stands in for the other's. While you are in Plan, a member you open begins in no more than that: `set --mode` when the
plan is over.

A mode that the person picked by hand for a member stands, though it may do more than yours. `resume` brings that member back
in it where it fits under yours; where it does not (`set_by_person`), only the person starts it. A message of the team that would
wake that member is held against the lead in the same way: it waits for the member's next turn. Where two wrote and one of them is
of the team, nobody's message wakes it then; the words stay in the group. A model that the person locked in its window stands too.

`lead_in_terminal`: whoever leads is a chat. A lead that was brought back in a terminal can open, change and end nobody, for
VibeSpace does not hear there which mode it is in.

**Some things the person is asked for once**, in their tray, with your team's name on it. The act is refused then; do not
ask again. You are told the answer, and open the member again when it is yes.

- `folder_not_allowed`: a folder that is not in the lead's own.
- `settings_not_allowed`: a folder with settings that run commands or allow some, where a member of another program could
  change them without asking.

## Words

- `say up "…"` goes to whoever gives you your work, and from the team's lead to the user. `say "<member>"` and `say "<label>"` write to one,
  or to all under a label. It is the message of `vibespace-msg send`, by the same road: read at the next turn there and free; `--wake` is
  a billed turn now. Everybody may write to everybody in the team.
- `ask-user "…"` is for what only the user can decide, and `--wants` for what only the user gives (`at-once`, `money`, `billed`). Where you may
  not ask the user yourself, it waits for your lead, who answers it or passes it on. Say in your answer what you do until then.
- `note "…"` keeps a word for your own next turns. `show` has your notes, and nobody else's, until you say `note --done <n>`. It wakes
  nobody and costs nothing until you read it.
- `who "<member>"`, `who "<label>"`, or `who` alone: who may do what there. By which right one has it: `vibespace-why`.
- `take-in "<conversation>"` asks the user to let one into the team that runs outside it and that you can write to. With one press it
  is a member, under the label you named, and goes on as it is. Refusals: `no_such_conversation`, `in_it_already`, `in_another_team`.
- `open "<name>" --for "…" --task <n>` opens somebody for a task that stands: it is given it and begins (one billed turn).
- `--why "<one line>"` goes with `open`'s task, `stop`, `resume`, `archive`, `give`, `take`, `label`, `move` and `set`: it stands in the record
  for good, and `vibespace-why` reads it back.

Whoever begins to lead a team, or a label, is told once how leading works here, with the user's own words for this team at its end.

## What a layer sets

The whole team is the top layer, each label stands in the one above it, and a conversation in its label. `set --team` and
`set --label "<label>"` say how far whoever stands there may go:

| Flag | What it says |
|---|---|
| `--mode` | the widest permission mode, as Claude calls them; of another program the widest that lets no more run unasked |
| `--models a,b` | the models that may run there; the first is what a new one gets |
| `--effort` | the highest effort; a new one begins at `high`, or lower where this says so |
| `--context` | the most that is told automatically of the team's material: `all`, `none`, or rows |
| `--day 5` | all in it together may use at most 5% a day of what a week of all the accounts of this team holds; `none`: no limit |
| `--many 3` | at most three of all in it are at work at the same time; `none`: no limit |
| `--below no` | no label is made below it |

- **What the user set at a layer stands over what you or another lead set there,** larger or smaller, and over what comes from above it,
  until the user takes it back; then yours holds again. `show` says so: `at most 10 (set by the user, over 6)`. Plan with what holds.
  Until then nobody who leads changes it there (`set_by_person`): say less for a label below it, or for one member. So with what the
  user picked for one member, in its window or on this team's page. If the work needs another value, ask the user to press
  "Give back to the lead" beside it on the page of the team: yours holds again at once.
- **What nobody set follows the layer above, and the smallest holds.** The limits of the user for the team and the mode of its lead hold
  over all of it. Models of which the user allows none here are refused (`model_left_out`).
- **Nobody gives more than they have** (`beyond`: the words say what there is, and from where). Whoever leads a label may make its mode,
  models, effort and material smaller for all in it, and put them back up to what was given. Whether labels are made below it,
  how many are at work in it, and how much it may use a day, is the word of whoever leads above that label.
- **It is said from a place.** It stands when another one leads there, and goes when the label stands below that place no more.
- **Whoever runs is put under it at once** where its program takes that, without a turn; else from its next start on. When you take a
  value back (`--effort follow`), or make it larger, each has again what it ran in before. So is what you picked for one member:
  `set "Jam cook" --effort low --why "the recipe is known"`, and later `set "Jam cook" --effort follow`.
- **What was picked for one alone stays with it** wherever it is moved, as far as its label lets it: also the model, the effort and the
  mode that you named as you opened it. What the user picked for it, its model and its effort too, stands whatever you or a label say
  (`set_by_person`), also what was picked before it came into the team.
- It stops nothing that works.

**How many are at work at once** (`--many`) counts whoever stands in that layer or below it and whose turn runs now, whoever leads there
too. At that number a turn that the user did not type waits, and begins in its turn as one of them is done: the first come first, and
whoever leads before those they lead. What the user types or presses begins at once. Nobody has to send anything again: what was written
to one that waits is kept, and goes in with its turn. `show` says who waits, and how many before it. So:

- Do not wait inside your own turn for somebody who may not begin until you are done: hand out the work, and end your turn. You hear of it.
- One that waits for the user's yes or for an answer is not at work, and takes nobody's room.
- `--many 0`: nobody there begins by itself until that is changed.

**What may be used a day** (`--day`) counts all that was done in that layer and below it since the user's midnight, by the label that a turn
was begun under. Once it is used, nothing begins there that the user did not type until the next day; what runs is finished, so a day may
end a little over it. What was written to one that waits is kept, and goes in with the next day by itself. What is paid by use is not in it.
While VibeSpace has not learned how much a week of these accounts holds, nobody can say a percent and nothing is held.

`show` has what is set at each layer, and how far you may go yourself. Who set it, and by which right: `vibespace-why team:effort`
(or `team:mode`, `team:models`, `team:told`, `team:many`, `team:money`, `team:below`).

Refusals: `beyond`, `set_by_person` (the user's word stands there), `nothing_set` (nothing of yours does), `set_already`, `none_below`.

## What the person allows

`show` lists it: how many members, and for each program whether it may be used, which models, how high an effort, whose
account. A refusal says what is open instead:

| Code | What to do |
|---|---|
| `team_full` | archive a member that is done; one that is only stopped still takes its place |
| `agent_off`, `agent_unknown` | open it with another program. A member whose program the person allows no more (`resume`): only the person starts it |
| `model_left_out`, `model_not_placed`, `no_model_allowed` | name a model that is allowed |
| `model_not_said` | name the model: the person limits them, and which one the settings give is not known |
| `effort_too_high` | name less |
| `account_not_allowed` | leave `--account` out, or name one that is allowed. Where you named none, the account that the settings give bills by use, or nobody can say whether it does, and the person has not allowed that, or what they allowed is used up: tell the person. An account counts by what pays in the end: a sign-in that is billed by use, one made with a key, and a key or a cloud in the person's own settings of that program all bill by use, whatever the account is called |
| `account_unread` | how that program is signed in could not be read just now: ask again in a moment; tell the person only where it stays so |
| `bad_cwd` | name the folder by its full path, one that begins with `/` |

You cannot change these limits, and there is no need to work around one: tell the person what you need and why.
The refusal ends with an address (`vibespace://team/<id>:settings.<which>`). Write it as a link, `[the setting](vibespace://team/…)`:
a press on it opens the team's settings at that very choice. The person decides; nothing is changed by the press.

## Its other messages

Talk to a member, and to your lead, with `vibespace-msg send <its id> "…"` (`vibespace-docs msg`). It is read at the next
turn there; `--wake` starts one now, which is billed. A member answers in the same way.

**Outside the team its lead speaks for it.** The conversations of the Task Group that the team stands in can write to the lead,
and the lead to them; so can the leads of two teams in one group. A member reaches its team. What it needs from outside goes
through its lead.

**What you are told of the group above:** all it has in its Context table, read only, and its standing rules.

## Stopping, bringing back, putting away

- `stop` ends its program. The conversation stays, takes its place still, and can be brought back. `--turn` stops only the
  turn that runs, of a chat (`no_turn`: none that VibeSpace sees runs; `not_changeable`: it runs in a terminal; `not_sent`: the stop did not reach
  it, its turn goes on).
- A member in the middle of a turn, with a background task or a question to the person is not ended (`subject_busy`).
  `--force` ends it all the same: what it was doing is lost.
- `end_not_known`: VibeSpace cannot see whether something of it still runs. That is so for each member of Codex, Antigravity and
  OpenCode and for one in a terminal, at rest too. Look with `show` or ask it; `--force` ends it.
- `hold` puts it off: it stays, runs on to the end of its turn, and starts nothing by itself until the hold ends. Messages, notices of jobs and
  urgent ones too are kept (up to 300 of them; past that the oldest fall, and it reads how many), and go in together as it ends, in one turn;
  what one message cannot hold follows by itself behind that turn, from the oldest on, and each part says how many newer ones are still to
  come (an urgent one that comes meanwhile is in the next part; where no further turn may start now, the next part waits for a free place). Whoever writes to it hears that and until when.
  It ends at its hour, by your `resume`, or as the user writes to it by its name: the user's words go in at once (what the user writes to everybody passes it over: in any group it reads that with its next turn; what stands in the team's talk it does not get, so tell it yourself if it matters). `--until`: `reset` (when its account's
  week begins anew, or it serves again: `no_reset` where nobody knows when, and nothing was done), a time (`22:00`, `90m`, `6h`, `3d`, a moment),
  or `resume`, which is also what stands where you say none. The same member again changes the hour. You read one line with your next turn when
  it ended without you, and when a goal of its program could not be set aside and goes on there all the same (`stop` ends that). A brief with a compaction first is kept without the compaction.
- `resume` brings it back, in at most what the lead may do by now, and it waits for a message. It ends a hold as well. **What the person ended only
  the person brings back** (`ended_by_person`). `mode_not_known`, `no_mode_fits`: nothing says what it may do without asking
  here, and nothing was started; the person says so by picking a mode for it.
- `archive` ends it and puts it away, and its place is free. It waits while the member has a question open, with you or with the person
  (`asks_open`).
- `archive --with-questions` closes them with it, unanswered: for a member whose work is over, also one that the person ended. Whoever
  leads may say it, and nobody else (`no_right`). The answer tells you what each one was: read it, for one may still be yours to settle.
  The person finds each in the record, with your name, the member's and the hour. A permission or a sign-in the member had asked for is
  over with its program, and nothing is granted. What you asked yourself stays.
  Where something stays that only the person closes (a request to read a mailbox, a running job's question), the member is ended and not
  archived (`asks_not_dismissed`, with its id): say the same command again once it is answered.

Archive a member whose work is done. Stop one that will be needed again.

## Changing a member

`set` changes what it is for, its name, its model, its effort and its mode, each within the limits. A mode, a model
or an effort that the person picked for it stands (`set_by_person`). Of a member that is stopped only `--for` and `--mode` change, for its next start.
Where a part of what you asked for failed, the answer names what was done before that.

A mode counts once the member's program says that it runs in it. "Which its program has not taken yet" beside it: look with `show`
before you rely on it. `mode_not_taken`: it runs as before. `mode_at_start`: its program takes that one only as it starts. For
both: `stop` it, `set` the mode, `resume` it.

## What a member is told automatically

Every member is told the team's material at its start, and what changes in it at its turns: what the team is about, its Context
table with all that comes from the groups above, its log. Where that is more than a member needs, choose for it:

```
vibespace-team set "Prices" --context "/srv/shop/prices","notes.md"
vibespace-team set "Pictures" --context none
vibespace-team set "Pictures" --context all
```

- `show` prints the rows of the table for whoever may choose, and beside each member what it is told where that is not all of it.
  A row is named by its path as it stands there, or by its last name where only one has that.
- With rows named, what the team is about and its log come along. **A row that is added later is not told to that member**: name it too.
- With `none` it hears nothing of the material unless it asks. It still gets messages, and is told its place and who leads.
- This says what a member is told, not what it may read: `vibespace-task --group <the team's id> show --full` gives it all of the table when it asks. What it
  must not have is no matter for this: keep that out of the table.
- A member hears all of the team's material at its first start: it can be chosen for once it runs and `show` has its id (`member_starting` before that).
  A choice counts from its next turn on, and at every later start. The person can choose the same on the team's page, and the later word stands. The lead is told everything.
- `no_such_row` names the rows there are, `row_unclear` the ones that word could mean.

## When something is not known

`TASK_GROUPS_UNREAD` and `not_ready` say that VibeSpace cannot tell now who is in which team, or what whoever leads it may do;
never that you are in none. Nothing was started or changed but for what the answer names as done: ask again in a moment. Where the hub did not answer, look with `show` before you open or stop anything a second time.
