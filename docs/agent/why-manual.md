# Where a right comes from — `vibespace-why`

Who gave it, when, and by which right, step by step back to the user. It asks the door first whether the
right holds now, then reads this VibeSpace's own record of decisions for who and when. It changes nothing.

```
vibespace-why <thing>             a thing by its name, or by the word that `vibespace-team show --use` prints
vibespace-why mode                the permission mode you run in, and what was answered for good on your cards
vibespace-why group:<id>          how you come to be in that Task Group
vibespace-why manage:<right>      a right inside your team, over its members: manage:open, manage:stop, …
vibespace-why team:lead           who leads your team, and who said so. Also team:label
vibespace-why team:effort         how far its label lets you go, and who set that. Also team:mode, team:models, team:model, team:told, team:many, team:money, team:below
                                  (under which label you stand, and who leads that), team:limits, team:pay (what you may spend
                                  on an account billed by use, and till when), team:hold (are you on hold,
                                  by whom, for what), team:material (what you are told of the team's material)
  --of <member>                   of a member of your team whose rights you may see; the lead: of everybody
  --json                          the same as data
```

Use it when the user or your lead asks where a right comes from, when a member may do more or less than you
thought, or before you ask for something that somebody took back from you.

```
$ vibespace-why "Work mail"
"Work mail" (channel-reach:account:a1): you may send there
  "Release lead" changed it for you     2026-12-30 14:05 PST   draft -> send
    the user gave it to "Release lead"  2026-12-28 09:12 PST

$ vibespace-why mode --of "Prices"          (asked by the lead)
"Prices" runs in "default"
  VibeSpace set it: it did more without asking than its lead may  2026-12-30 09:12 PST   bypassPermissions -> default
    the user picked your mode                                     2026-12-30 09:12 PST   bypassPermissions -> default
```

## Reading it

- Each step further in is what the one above leans on. A road ends at the user, at the agent program itself,
  or at a sentence that says what is not recorded.
- `it stood already when this record began`: older than the record. What an older record says of it stands
  beside it, and was not checked then.
- `found so on …`: changed while nobody wrote it down. `no line of this record says by whom`: it holds, and the
  record does not say who gave it. Do not guess a name; say that it is not recorded.
- `you may not use it now`: it was given once. The line under it says who took it back, or why it lets you in
  no more: who took you out of the Task Group that has it, who keeps it from you ("not for this one"), that its
  time is over, that whoever shared it lost it and who took it from that one, that nobody leads the team now.
- A mode that is changed inside a terminal, by the program's own key, is not heard here: of a conversation in a
  terminal you read that it cannot be told, and the last mode that the record has. `from its next start on` in a
  mode: somebody set it while it did not run.
- A step that VibeSpace took by itself (a chat was cleared, a later step failed) leads on to whoever decided.
  What you had before a clear stands as `the conversation before it`.
- Not in the record yet, and said so: who let an agent manage Task Groups.
- A right inside a team is one step for each member it is over, with who gave it and by which right of its own.
  `that right ended with it`: nobody took it back by itself; whoever had given it left, or lost it.
- What a step changed from what to what, and its reason, you read where it is about you or about a member whose
  rights you may see; of any other step, who, when and for whom.
- An «always» on a card is kept by the agent program in its own settings file: it was allowed on that day, and
  whether the program still has it stands there.

Who is not of your team is «another conversation», and a Task Group that you are not in «another Task Group».

## Refusals

| code | what it means |
|---|---|
| `no_such_thing` | there is no such thing that you may use, and the record has no line that you ever could; the same words for both. Or there is no such right in a team, or you do not have it |
| `what_unclear` | the name means several things: use the word with the door in front |
| `no_team` · `no_member` · `no_right` | `--of`, `manage:` and `team:`: you are in no team · nobody of that name is in it · whose rights you may not see (ask your lead) |
| `session_only` | a background job asked: the conversation that owns it asks |
| `not_ready` · `TASK_GROUPS_UNREAD` | the record or the Task Groups cannot be read at this moment: ask again |
| `vault_locked` | who may use what is in the vault is known once the user opens it |
