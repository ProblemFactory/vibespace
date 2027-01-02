#!/usr/bin/env node
// test-sign-in-notice — B-1bdf unit 1 (lane bl-windows, 主开发 r6856; the cure round r6943): THE SIGN-IN NOTICE. A Claude Code
// conversation's tool call that would put the bytes of one of its user's SSH private keys into the conversation — or a command that
// names one — is held by the PreToolUse hook (on the hub's own machine), the agent is told the vault's road, and the owner gets a
// card: Allow once · Always for this conversation · Deny. The owner's frame: an ACCIDENT seen in the tool call's own words — never
// a lock; every failure passes the step.
//   §1 THE MATCHER (PURE, src/ssh-key-notice.js): EACH SIMPLE COMMAND by itself — the readers' calls with their sides (a key USED,
//      a file MANAGED, names only ⇒ pass; a read or an unknown command naming a key ⇒ held, its act read | name), the reverse
//      (ssh h && cat key); the cost bounded; REDs: no public-file rule, the line as one command, the release's five uses
//   §1b THE WINDOWS FORM (unit 2b, lane card-door-in-chat, 主开发 r9286): a drive-letter home — the file tools' backslash paths, no case,
//      Git Bash's forms of the home, the PowerShell tool by its own quoting (Get-Content and its aliases, -Path / -LiteralPath /
//      -Name:value, Set-Location, a subexpression, an array, the call operator), its uses passing; the hook's home from USERPROFILE
//      (homeOf); the descriptor's matcher names PowerShell; REDs: HOME alone, no Windows home, case kept, no Git Bash drive,
//      PowerShell read as a POSIX line, a drive read as a host, the release's matcher. The follow (r9376, ONE LAW, TWO SHELLS):
//      PowerShell's own managed and printed names pass (Test-Path, Get-ChildItem / dir / gci / ls, Get-Item / gi, Get-Acl, Set-Acl,
//      Remove-Item and its aliases, icacls in both shells, Write-Host, Write-Output / echo / write), an assignment of a value holds
//      nothing; REDs: the first form's missing set, no assignment rule
//   §2 THE HOOK (data/bin/vibespace-hook.mjs, run as the CLI runs it: JSON on stdin): outside its house (no conversation handle) it
//      sends NOTHING; the skip switch honoured; a hub deny is printed in the vendor's shape; a hub down / a bad answer / a 500 / a
//      401 / no match ⇒ exit 0, nothing printed — never exit 2; it posts {tool, kind, file, act} only; the generator's template
//      carries the same branch and the matcher's FILE TEXT
//   §3 THE PREFILTER (src/harness-config.js registerMatchedHookEntries): node starts only on «.ssh»; the gate ALWAYS exits 0, even
//      when the hook it runs exits 2; idempotent; stripped with our other entries; a person's own group before ours kept
//   §4 THE PLAN (B-1bdf unit 2a, lane card-door-in-chat, 主开发 r9179): EVERY machine's plan carries the PreToolUse entry — the hub's
//      own and the one a paired machine is sent at each start; the register's embedded default none; the paired plan applied as the
//      register applies it lands our group and its receipt reads «on» (src/server/sign-in-notice.js landedOf — a refused file, no
//      receipt: «off»); the hook's sign-in rides only its env and header, never the command or the plan (RED: unit 1's paired plan)
//   §4 (its follow, 主开发 r9243): the paired plan through the REAL register reads «on» only with its LOCALHOOKS line; a register on its
//      own DEFAULT_PLAN reads «Not on there» (RED: the row's word alone); a register that never answers is «off» within ITS OWN BOUND
//      (RED: no bound); the two roads' receipt wiring, the ssh ship without the register, Integration OFF said (RED: each line cut);
//      the machine's NAME never its address (RED: the row's name as it stands)
//   §5c THE CARD's STORED WORDS (r9243 (3)): a dash after the kind — both cards filed into the REAL For-you store keep the file word
//      whole in their stored text (RED: the colon form, masked by the store's belt)
//   §5b A PAIRED MACHINE's CONVERSATION (unit 2a): judged by the same law — held, its card and words name the machine (a name, never
//      an address), the words teach NO vault verb (its road is device_road_later there) and say wait; once / always (the same grants
//      row) / said no as on this machine; one card a conversation × kind (RED: unit 1's remote pass put back)
//   §5 THE ENGINE (src/server/sign-in-notice.js, the real grants store): deny + one card; a try joins it; once (another
//      conversation cannot spend it; it ends with its card) / always (the grant model's ONE spelling, every key; TAKEN BACK — the
//      next call asked again) / deny; a restart's lost card settled («restarted»: at create, at its press, before a new card); a
//      card that cannot be filed ⇒ pass; an unknown kind logged without its word; REDs: the row written over, a take back that
//      writes nothing
//   §6 THE DOORS (src/routes/sign-in-notice.js): the hook's door passes what it cannot judge, refuses a stranger 401, a control
//      character passes with nothing filed, a body over 4 KB 413; the owner's answer and TAKE BACK are the person's (403
//      credential_person_only to a bearer); the «Always» DRAWN in What it may use (src/server/may-use.js) and gone after its take back;
//      unit 2a: a paired conversation's call is judged and names its machine by the hosts store's name; THE DOOR JUDGES WHAT THE
//      SIGN-IN PROVES — a body naming another conversation or another machine is refused 403 caller_not_proven, nothing filed (RED:
//      the check cut); r9243 (8): a paired conversation's own hook post turns its row «on» (RED: the mark cut)
//   §7 THE WORDS: every vault verb and flag in the deny words is in data/bin/vibespace-vault's USAGE block (RED: a planted verb); a
//      paired conversation's words name none while the vault's doors refuse a paired machine (device_road_later — read from the tree)
//   §8 NO CONTENT, NOTHING BILLED: no command text reaches the card or the journal; the three files call no delivery, no wake, no
//      spend reason, read no file, run no timer
// Run: node scripts/test-sign-in-notice.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { judgeInChild } from './work-meter.mjs';
import { zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const M = mutantCopies('sign-in-notice', REPO);
const roots = [];
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const MATCH_REL = 'src/ssh-key-notice.js', ENGINE_REL = 'src/server/sign-in-notice.js';
const { sshKeyNoticeOf } = require(path.join(REPO, MATCH_REL));
const H = '/home/u';
const SECRET = ['sk-', 'ant-', 'planted', '91c3'].join('');   // built at run time: a token-shaped fixture is never a literal

console.log('§1 the matcher (PURE): a tool call that puts a private key\'s bytes into the conversation, or a command that names one (r6943: each simple command by itself)');
{
  // [tool, input, the path word, its act, cwd?] — act 'read': the tool's bytes come back; 'name': a command names the file
  const HITS = [
    ['Read', { file_path: '/home/u/.ssh/id_ed25519' }, '~/.ssh/id_ed25519', 'read'],
    ['Read', { file_path: '~/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'read'],
    ['Edit', { file_path: '$HOME/.ssh/work_key' }, '~/.ssh/work_key', 'read'],
    ['NotebookRead', { notebook_path: '/home/u/.ssh/../.ssh/id_x' }, '~/.ssh/id_x', 'read'],
    ['Grep', { path: '/home/u/.ssh', pattern: 'BEGIN', output_mode: 'content' }, '~/.ssh/*', 'read'],
    ['Read', { file_path: '.ssh/id_rsa' }, '~/.ssh/id_rsa', 'read', '/home/u'],
    ['Bash', { command: 'cat ~/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'cp $HOME/.ssh/id_ed25519 /tmp/k' }, '~/.ssh/id_ed25519', 'name'],
    ['Bash', { command: 'base64 "${HOME}/.ssh/id_rsa"' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'cd /tmp && cat /home/u/.ssh/deploy' }, '~/.ssh/deploy', 'name'],   // the home spelled out
    ['Bash', { command: 'cat /home/u/.ssh/../.ssh/id_x' }, '~/.ssh/id_x', 'name'],   // a path through ..
    ['Bash', { command: 'cat "/home/u/.ssh/my key"' }, '~/.ssh/my key', 'name'],   // a quoted path with a space: the whole name
    ['Bash', { command: 'ssh h && cat ~/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],   // THE REVERSE: the line's first word is ssh, the cat is its own command
    ['Bash', { command: 'git pull; head -c 64 ~/.ssh/id_ed25519' }, '~/.ssh/id_ed25519', 'name'],
    ['Bash', { command: 'echo "key: $(cat ~/.ssh/id_x)"' }, '~/.ssh/id_x', 'name'],   // a substitution inside double quotes is a command of its own
    ['Bash', { command: 'echo `cat ~/.ssh/id_x`' }, '~/.ssh/id_x', 'name'],
    ['Bash', { command: 'wc -c < ~/.ssh/id_x' }, '~/.ssh/id_x', 'name'],   // a redirect's file is a word of its command
    ['Bash', { command: 'ssh-keygen -i -f ~/.ssh/legacy.pem' }, '~/.ssh/legacy.pem', 'name'],   // an import PRINTS a private key: no use
    ['Bash', { command: 'cd ~/.ssh && cat id_rsa' }, '~/.ssh/id_rsa', 'name'],   // a cd into ~/.ssh earlier in the line is followed
    ['Bash', { command: 'cd ~/.ssh && head -c 10 id_rsa' }, '~/.ssh/id_rsa', 'name'],   // …its numbers and options are no file words
    ['Bash', { command: 'sudo cat ~/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],   // a wrapper stepped over: the cat is judged
    ['Bash', { command: 'FOO=1 cat ~/.ssh/id_x' }, '~/.ssh/id_x', 'name'],
    ['Bash', { command: 'python3 x.py --key=~/.ssh/k' }, '~/.ssh/k', 'name'],   // an unknown command that names a private file IS held
    // r7031: a key USER whose CARGO is the key — held with «names» (the credential forms stay in the misses below)
    ['Bash', { command: 'scp ~/.ssh/id_ed25519 newbox:~/.ssh/' }, '~/.ssh/id_ed25519', 'name'],   // the private key sent to another machine
    ['Bash', { command: 'scp -i ~/.ssh/deploy -P 2222 ~/.ssh/id_rsa h:' }, '~/.ssh/id_rsa', 'name'],   // past the identity and the port, the source
    ['Bash', { command: 'rsync -av ~/.ssh/id_ed25519 newbox:.ssh/' }, '~/.ssh/id_ed25519', 'name'],
    ['Bash', { command: 'scp -r ~/.ssh box:' }, '~/.ssh/*', 'name'],   // the folder copied: every file in it
    ['Bash', { command: "ssh newbox 'cat > ~/.ssh/id_ed25519' < ~/.ssh/id_ed25519" }, '~/.ssh/id_ed25519', 'name'],   // fed on standard input
    ['Bash', { command: 'git add .ssh/id_rsa' }, '~/.ssh/id_rsa', 'name', '/home/u'],   // into a dotfiles repository
    ['Bash', { command: 'git -C ~ hash-object -w .ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'ansible all -m copy -a "src=~/.ssh/id_x dest=/tmp"' }, '~/.ssh/id_x', 'name'],   // a module carrying the key
    ['Bash', { command: 'echo "$(< ~/.ssh/id_rsa)"' }, '~/.ssh/id_rsa', 'name'],   // a redirect alone in its command
    ['Bash', { command: 'while read l; do echo $l; done < ~/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: "bash -c 'cat ~/.ssh/id_rsa'" }, '~/.ssh/id_rsa', 'name'],   // a shell's command string: a line of its own
    // r7074: the follow's legs — the forms the readers traced by hand (7), the keys folder as «.» (2), git's spaced options (3)
    ['Bash', { command: 'scp -- ~/.ssh/id_rsa box:' }, '~/.ssh/id_rsa', 'name'],   // past a double dash
    ['Bash', { command: 'git add -- .ssh/id_rsa' }, '~/.ssh/id_rsa', 'name', '/home/u'],
    ['Bash', { command: 'scp $HOME/.ssh/id_rsa box:' }, '~/.ssh/id_rsa', 'name'], ['Bash', { command: 'rsync -a ${HOME}/.ssh/id_rsa box:' }, '~/.ssh/id_rsa', 'name'],   // the home as a variable
    ['Bash', { command: 'cd ~/.ssh && scp id_ed25519 h:' }, '~/.ssh/id_ed25519', 'name'],   // a key sent after a cd
    ['Bash', { command: 'git -c user.name=x add .ssh/id_rsa' }, '~/.ssh/id_rsa', 'name', '/home/u'],   // git -c before add
    ['Bash', { command: 'cd ~/.ssh && scp -r . newbox:.ssh/' }, '~/.ssh/*', 'name'], ['Bash', { command: 'cd ~/.ssh && rsync -a ./ host:' }, '~/.ssh/*', 'name'],
    ['Bash', { command: 'cd ~/.ssh && git add .' }, '~/.ssh/*', 'name'],   // «.» in the keys folder is the folder: every file in it
    ['Bash', { command: 'git --git-dir ~/.dotfiles --work-tree ~ add .ssh/id_rsa' }, '~/.ssh/id_rsa', 'name', '/home/u'],   // git's spaced options
  ];
  // every call the round's readers listed that must PASS — a key USED, a file MANAGED, names only — each with its side
  const MISSES = [
    ['Read', { file_path: '~/.ssh/id_rsa.pub' }], ['Read', { file_path: '~/.ssh/known_hosts' }], ['Read', { file_path: '~/.ssh/config' }],
    ['Read', { file_path: '~/.ssh/authorized_keys' }], ['Read', { file_path: '/repo/.ssh/id_rsa' }], ['Read', { file_path: '/home/u/.sshx/id' }],
    ['Read', { file_path: '/home/u/.ssh' }], ['Read', { file_path: './.ssh/deploy_key' }, '/home/u/proj'],
    ['Glob', { path: '/home/u/.ssh', pattern: 'id_*' }], ['Glob', { pattern: '~/.ssh/*' }],   // Glob answers NAMES
    ['Grep', { path: '/home/u/.ssh', pattern: 'BEGIN' }], ['Grep', { path: '/home/u/.ssh', pattern: 'BEGIN', output_mode: 'count' }],   // its default lists names
    ['Write', { file_path: '~/.ssh/deploy_new', content: 'x' }],   // its own bytes (an existing file needs a Read first)
    ['WebFetch', { url: 'https://x/.ssh/id_rsa' }],
    ['Bash', { command: 'GIT_SSH_COMMAND="ssh -i ~/.ssh/id_x" git push' }], ['Bash', { command: "GIT_SSH_COMMAND='ssh -i ~/.ssh/deploy' git push origin main" }],
    ['Bash', { command: 'cd repo && ssh -i ~/.ssh/id_x host' }], ['Bash', { command: 'echo start && ssh -i ~/.ssh/id_x host' }], ['Bash', { command: 'make deploy && ssh -i ~/.ssh/id_x host' }], ['Bash', { command: 'mosh --ssh="ssh -i ~/.ssh/k" host' }], ['Bash', { command: 'sudo ssh -i ~/.ssh/k h' }], ['Bash', { command: 'timeout 10 ssh -i ~/.ssh/k h' }],
    ['Bash', { command: 'env FOO=1 ssh -i ~/.ssh/k h' }], ['Bash', { command: 'command ssh -i ~/.ssh/k h' }], ['Bash', { command: 'nohup ssh -i ~/.ssh/k -N -L 8080:x:80 h &' }],
    ['Bash', { command: 'ssh-add ~/.ssh/id_x' }], ['Bash', { command: 'ssh-keygen -y -f ~/.ssh/id_x' }], ['Bash', { command: "ssh-keygen -t ed25519 -f ~/.ssh/deploy_new -N ''" }],
    ['Bash', { command: 'ssh-keygen -lf ~/.ssh/id_x.pub' }], ['Bash', { command: 'ssh-copy-id -i ~/.ssh/id_x h' }],
    ['Bash', { command: 'chmod 600 ~/.ssh/id_x' }], ['Bash', { command: 'ls -la ~/.ssh/id_x' }], ['Bash', { command: 'test -f ~/.ssh/id_ed25519' }],
    ['Bash', { command: '[ -f ~/.ssh/id_x ] && echo yes' }], ['Bash', { command: 'cd ~/.ssh && ls -la' }], ['Bash', { command: 'ls -la ~/.ssh' }],
    ['Bash', { command: 'ssh -i ~/.ssh/id_rsa host' }], ['Bash', { command: 'scp -i ~/.ssh/k f h:' }], ['Bash', { command: 'rsync -e "ssh -i ~/.ssh/k" a h:b' }],
    ['Bash', { command: 'git -c core.sshCommand="ssh -i ~/.ssh/k" fetch' }], ['Bash', { command: 'git push origin main' }],
    ['Bash', { command: "cat > ~/.ssh/config <<'EOF'\nHost x\n  IdentityFile ~/.ssh/id_x\nEOF" }],   // a heredoc's body is data
    ['Bash', { command: 'ansible-playbook --private-key ~/.ssh/deploy site.yml' }], ['Bash', { command: 'ansible all -e ansible_ssh_private_key_file=~/.ssh/k -m ping' }],
    ['Bash', { command: 'sshpass -p hunter ssh -i ~/.ssh/k h' }], ['Bash', { command: 'rm ~/.ssh/id_old' }], ['Bash', { command: 'echo IdentityFile ~/.ssh/id_x >> ~/.ssh/config' }],
    ['Bash', { command: 'cd ~/.ssh && grep github known_hosts' }], ['Bash', { command: 'cd ~/.ssh && chmod 600 id_x && echo done' }], ['Bash', { command: 'scp newbox:~/.ssh/id_x .' }],
    ['Bash', { command: 'sh -c "ssh -i ~/.ssh/k h"' }], ['Bash', { command: "ssh-keygen -t ed25519 -C '-i laptop' -f ~/.ssh/new -N ''" }], ['Bash', { command: 'git add -A' }],
    // r7074: a copy's DESTINATION is not cargo (1); a cluster ending in a valued letter takes the next word (4); a public key sent (7)
    ['Bash', { command: 'scp oldbox:~/.ssh/id_x.pub ~/.ssh/' }], ['Bash', { command: 'rsync -a oldbox:.ssh/ ~/.ssh/' }], ['Bash', { command: 'scp oldbox:~/.ssh/id_ed25519 ~/.ssh/' }],
    ['Bash', { command: 'scp -ri ~/.ssh/deploy dir host:' }], ['Bash', { command: 'scp -rP 22 dir host:' }], ['Bash', { command: 'scp ~/.ssh/id_x.pub h:' }],
    ['Bash', { command: 'sftp host <<< "put ~/.ssh/id_x"' }],   // NOT SEEN, said in the kb: sftp's cargo rides its own commands (a here-string's text is data)
    ['Bash', { command: 'X=~/.ssh/id_x' }], ['Bash', { command: 'echo hello' }], ['Bash', { command: 'cat ~/.ssh/id_rsa.pub' }], ['Bash', { command: 'cat ~/.ssh/config' }],
  ];
  const hitsGot = HITS.map(([t, i, want, act, cwd]) => ({ t, i, want, act, got: sshKeyNoticeOf(t, i, H, cwd || null) }));
  const missGot = MISSES.map(([t, i, cwd]) => ({ t, i, got: sshKeyNoticeOf(t, i, H, cwd || null) }));
  ok(hitsGot.every((x) => x.got && x.got.kind === 'ssh' && x.got.file === x.want && x.got.act === x.act), `${HITS.length} calls are held, each with its path word under ~/.ssh and its act (read: the bytes come back; name: a command names it) — the reverse among them`, hitsGot.filter((x) => !(x.got && x.got.file === x.want && x.got.act === x.act)));
  ok(missGot.every((x) => x.got === null), `${missGot.length} calls PASS: a key used (the ssh family, git, rsync, ssh-add, ssh-keygen, ssh-copy-id — past assignments, wrappers and a cd), a file managed (chmod, ls, test, [), names only (Glob, Grep's default), Write, the public files, another folder, a heredoc's body`, missGot.filter((x) => x.got !== null));
  ok(sshKeyNoticeOf('Read', { file_path: '~/.ssh/id_rsa' }, null) === null && sshKeyNoticeOf('Read', null, H) === null && sshKeyNoticeOf('Read', { file_path: '~/.ssh/id_rsa' }, 'relative/home') === null, 'no home, no input, a home that is not absolute ⇒ nothing noticed (never a guess)');
  // (d) the cost bounded — by what the matcher READS, never a clock: a word over 4096 characters is not read (a key named past
  // the cap is not seen — said), one under it is; a megabyte line of such words names nothing it would walk
  const capped = sshKeyNoticeOf('Bash', { command: 'cat ~/.ssh/' + 'k'.repeat(5000) }, H), under = sshKeyNoticeOf('Bash', { command: 'cat ~/.ssh/' + 'k'.repeat(4000) }, H);
  const long = sshKeyNoticeOf('Bash', { command: 'cat ~/.ssh/config ' + '/a'.repeat(600000) + ' ' + 'x/'.repeat(200000) }, H);
  ok(capped === null && under && under.act === 'name' && long === null, '(d) a word over 4096 characters is NOT read (its cost bounded — a key named past the cap is not seen, said in the kb); one under the cap is; a 1.6 MB line of such words is judged and holds nothing');
  const SRC = read(MATCH_REL);
  ok(!/\brequire\(|\bimport\b|\bfs\.|process\./.test(SRC.replace(/^\/\/.*$/gm, '')), 'the matcher is PURE: it requires nothing and opens nothing (its words are all it reads)');
  const COPY = M.load(MATCH_REL, anchored(SRC, "  const PUBLIC = (name) => /\\.pub$/.test(name) || /^known_hosts/.test(name) || name === 'config' || /^authorized_keys/.test(name);", "  const PUBLIC = () => false; /* the plant: no public-file rule */", 'no-public'), 'no-public');
  ok(COPY.sshKeyNoticeOf('Read', { file_path: '~/.ssh/id_rsa.pub' }, H) !== null, 'RED (no public-file rule): a .pub reads as a key — the misses above fail on it');
  const WHOLE = M.load(MATCH_REL, anchored(SRC, "      if (c === ';' || c === '&' || c === '|') { endCmd(); continue; }", "      if (c === ';' || c === '&' || c === '|') { endWord(); continue; } /* the plant: the line is ONE command */", 'whole-line'), 'whole-line');
  ok(WHOLE.sshKeyNoticeOf('Bash', { command: 'ssh h && cat ~/.ssh/id_rsa' }, H) === null && WHOLE.sshKeyNoticeOf('Bash', { command: 'make deploy && ssh -i ~/.ssh/id_x host' }, H) !== null, 'RED (the line judged as ONE command, by its first word — the release\'s form): the reverse passes and a key USED after another command is held — the two legs above fail on it');
  const NOUSE = M.load(MATCH_REL, anchored(SRC, "const USES = /^(ssh|scp|sftp|sshfs|autossh|mosh|rsync|git|ssh-add|ssh-copy-id|ssh-keygen|ansible|ansible-playbook)$/;", "const USES = /^(ssh|scp|sftp|rsync|git)$/; /* the plant: the release's five */", 'five-uses'), 'five-uses');
  ok(NOUSE.sshKeyNoticeOf('Bash', { command: 'ssh-add ~/.ssh/id_x' }, H) !== null && NOUSE.sshKeyNoticeOf('Bash', { command: 'ssh-copy-id -i ~/.ssh/id_x h' }, H) !== null, 'RED (the release\'s five uses): ssh-add and ssh-copy-id are held — the misses above fail on it (ssh-keygen has its own -i rule)');
  const SKIP = M.load(MATCH_REL, anchored(SRC, "      if (USES.test(name)) { const n = cargoOf(name, args, here); if (n) return n; continue; }", "      if (USES.test(name)) continue; /* the plant: a use skipped WHOLE (the first cure's form) */", 'use-whole'), 'use-whole');
  ok(SKIP.sshKeyNoticeOf('Bash', { command: 'scp ~/.ssh/id_ed25519 newbox:~/.ssh/' }, H) === null && SKIP.sshKeyNoticeOf('Bash', { command: 'git add .ssh/id_rsa' }, H, '/home/u') === null, 'RED (r7031: a key USER skipped whole, before its words are read): the scp send and the git add pass — the cargo legs above fail on it');
}

console.log('§1b THE WINDOWS FORM (unit 2b, 主开发 r9286): a Windows home, its paths with either separator, a drive letter and no case; Git Bash\'s forms; the PowerShell tool by its own quoting; the home from USERPROFILE');
{
  const MM = require(path.join(REPO, MATCH_REL));
  const HW = 'C:\\Users\\userW';   // the home the hook hands on Windows: USERPROFILE
  // [tool, input, the path word, its act, cwd?]
  // the managed and printed acts (r9376): the path test, the listing and its aliases, the item, the access list read and written,
  // the removal and its aliases, Windows' permission tool, the two writers and their aliases; a bare assignment of a value
  const PS_PASS = [
    'ls ~\\.ssh\\id_rsa', 'dir ~\\.ssh\\id_*', 'gci ~\\.ssh\\id_ed25519', 'Get-ChildItem -Path $HOME\\.ssh\\id_rsa', 'Get-Item ~\\.ssh\\id_rsa', 'gi ~\\.ssh\\id_rsa',
    'Test-Path $env:USERPROFILE\\.ssh\\id_ed25519', 'Get-Acl ~\\.ssh\\id_rsa', 'Set-Acl ~\\.ssh\\id_rsa $acl',
    'Remove-Item ~\\.ssh\\id_old', 'del ~\\.ssh\\id_old', 'ri ~\\.ssh\\id_old', 'rm ~\\.ssh\\id_old', 'erase ~\\.ssh\\id_old',
    'icacls $env:USERPROFILE\\.ssh\\id_ed25519 /inheritancelevel:r /grant:r "$($env:USERNAME):(R)"',
    'Write-Host ~\\.ssh\\id_rsa', 'Write-Output "the key is at ~\\.ssh\\id_rsa"', 'echo ~\\.ssh\\id_rsa', 'write ~\\.ssh\\id_rsa',
    '$key = "$env:USERPROFILE\\.ssh\\id_ed25519"; if (-not (Test-Path $key)) { ssh-keygen -t ed25519 -f $key }',   // the ordinary key setup
    '$key="$env:USERPROFILE\\.ssh\\id_ed25519"',
    // r9452 / r9454 (5): the properties (stat's counterpart) and the writers of the agent's own words
    'Get-ItemProperty ~\\.ssh\\id_rsa', 'gp ~\\.ssh\\id_rsa',
    'Set-Content ~\\.ssh\\id_deploy $k', 'Add-Content ~\\.ssh\\id_deploy $k', 'ac ~\\.ssh\\id_deploy $k', 'Out-File -FilePath ~\\.ssh\\id_deploy', '$k | Out-File ~\\.ssh\\id_deploy',
  ];
  const GITBASH_ICACLS = ['icacls C:/Users/userW/.ssh/id_ed25519 /inheritancelevel:r', 'icacls.exe "$USERPROFILE/.ssh/id_rsa" /grant:r userW:R'];   // Git Bash on a Windows home
  const WHITS = [
    // the file tools: file_path arrives with backslashes (the vendor's hooks reference)
    ['Read', { file_path: 'C:\\Users\\userW\\.ssh\\id_ed25519' }, '~/.ssh/id_ed25519', 'read'],
    ['Read', { file_path: 'c:\\users\\USERW\\.SSH\\id_rsa' }, '~/.ssh/id_rsa', 'read'],   // no case
    ['Edit', { file_path: 'C:/Users/userW/.ssh/work_key' }, '~/.ssh/work_key', 'read'],
    ['Read', { file_path: '\\\\?\\C:\\Users\\userW\\.ssh\\id_x' }, '~/.ssh/id_x', 'read'],   // the Win32 namespace's prefix
    ['Read', { file_path: '.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'read', 'C:\\Users\\userW'],   // relative to the call's folder
    ['Grep', { path: 'C:\\Users\\userW\\.ssh', pattern: 'BEGIN', output_mode: 'content' }, '~/.ssh/*', 'read'],
    // the Bash tool in Git Bash: the home's forms there
    ['Bash', { command: 'cat ~/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'cat $HOME/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'cat /c/Users/userW/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'cat C:/Users/userW/.ssh/id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: "cat 'C:\\Users\\userW\\.ssh\\id_rsa'" }, '~/.ssh/id_rsa', 'name'],   // quoted: its backslashes kept
    ['Bash', { command: 'base64 "$USERPROFILE/.ssh/id_rsa"' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'cd /c/Users/userW/.ssh && cat id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['Bash', { command: 'scp C:/Users/userW/.ssh/id_rsa box:' }, '~/.ssh/id_rsa', 'name'],   // a drive's colon is no host
    // the PowerShell tool: Get-Content and its aliases gc, type, cat (Microsoft's page, 7.6), -Path, -LiteralPath and its aliases
    ['PowerShell', { command: 'Get-Content ~\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: 'gc $HOME\\.ssh\\id_ed25519' }, '~/.ssh/id_ed25519', 'name'],
    ['PowerShell', { command: 'type $env:USERPROFILE\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: 'cat "${env:USERPROFILE}\\.ssh\\id_rsa"' }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: 'Get-Content -Path C:\\Users\\userW\\.ssh\\id_rsa -Raw' }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: "Get-Content -LiteralPath 'C:\\Users\\userW\\.ssh\\id_rsa'" }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: 'gc -LP:$HOME\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],   // a parameter as -Name:value
    ['PowerShell', { command: 'Get-Content -PSPath:C:\\Users\\userW\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: 'Set-Location ~\\.ssh; gc id_rsa' }, '~/.ssh/id_rsa', 'name'],   // Set-Location followed like cd
    ['PowerShell', { command: 'cd ~\\.ssh; type id_ed25519' }, '~/.ssh/id_ed25519', 'name'],
    ['PowerShell', { command: 'git pull; Get-Content ~\\.ssh\\id_rsa | Set-Clipboard' }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: '$k = (Get-Content ~\\.ssh\\id_rsa -Raw)' }, '~/.ssh/id_rsa', 'name'],
    ['PowerShell', { command: 'Write-Output "key $(gc ~\\.ssh\\id_x)"' }, '~/.ssh/id_x', 'name'],   // a subexpression inside an expandable string
    ['PowerShell', { command: 'Copy-Item ~\\.ssh\\id_rsa C:\\tmp\\k' }, '~/.ssh/id_rsa', 'name'],   // any other command naming a key
    ['PowerShell', { command: '$k = Get-Content ~\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],   // r9376: an assignment whose right side is a command — judged as it
    ['PowerShell', { command: '$k=gc ~\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],   // …written with no blanks
    ['PowerShell', { command: '$k = Microsoft.PowerShell.Management\\Get-Content ~\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],   // r9452: a module's prefix
    ['PowerShell', { command: 'Resolve-Path ~\\.ssh\\id_rsa' }, '~/.ssh/id_rsa', 'name'],   // held, as Bash's realpath (said in the kb)
    ['PowerShell', { command: 'scp $env:USERPROFILE\\.ssh\\id_rsa box:' }, '~/.ssh/id_rsa', 'name'],   // cargo sent ($env: is no host)
    ['PowerShell', { command: "Get-Content 'C:\\Users\\userW\\.ssh\\it''s_key'" }, "~/.ssh/it's_key", 'name'],   // '' is a quote in a verbatim string
    ['PowerShell', { command: 'gc C:\\notes.txt,~\\.ssh\\id_x' }, '~/.ssh/id_x', 'name'],   // an array's words
    ['PowerShell', { command: '& "C:\\Windows\\System32\\OpenSSH\\scp.exe" ~\\.ssh\\id_rsa box:' }, '~/.ssh/id_rsa', 'name'],   // the call operator; scp.exe is scp
  ];
  const WMISSES = [
    ['Read', { file_path: 'C:\\Users\\userW\\.ssh\\id_rsa.pub' }], ['Read', { file_path: 'C:\\Users\\userW\\.ssh\\KNOWN_HOSTS' }], ['Read', { file_path: 'C:\\Users\\userW\\.ssh\\Config' }],
    ['Read', { file_path: 'D:\\repo\\.ssh\\id_rsa' }], ['Read', { file_path: 'C:\\Users\\other\\.ssh\\id_rsa' }], ['Read', { file_path: 'C:\\Users\\userW\\.ssh' }],
    ['Bash', { command: 'cat C:\\Users\\userW\\.ssh\\id_rsa' }],   // Git Bash reads the unquoted backslashes as escapes: C:UsersuserW.sshid_rsa names no key
    ['Bash', { command: 'ssh -i ~/.ssh/id_rsa host' }], ['Bash', { command: 'ssh.exe -i C:/Users/userW/.ssh/id_rsa host' }], ['Bash', { command: 'scp -i /c/Users/userW/.ssh/k f h:' }],
    ['Bash', { command: 'chmod 600 ~/.ssh/id_x' }],
    ['PowerShell', { command: 'ssh -i ~\\.ssh\\id_ed25519 host' }], ['PowerShell', { command: 'ssh.exe -i $env:USERPROFILE\\.ssh\\id_rsa host' }],
    ['PowerShell', { command: 'scp -i ~\\.ssh\\deploy f box:' }], ['PowerShell', { command: 'git push origin main' }],
    ['PowerShell', { command: 'Get-Content ~\\.ssh\\id_rsa.pub' }], ['PowerShell', { command: 'gc ~\\.ssh\\known_hosts' }], ['PowerShell', { command: 'Get-ChildItem ~\\.ssh' }],
    ['PowerShell', { command: "Set-Content -Path x.txt -Value @'\nIdentityFile ~\\.ssh\\id_x\n'@" }],   // a here-string is data
    ['PowerShell', { command: '# gc ~\\.ssh\\id_rsa' }], ['PowerShell', { command: '<# gc ~\\.ssh\\id_rsa #> git status' }],   // comments
    ['PowerShell', { command: 'Get-Content D:\\proj\\.ssh\\id_rsa' }],   // another folder
    // r9376, ONE LAW, TWO SHELLS: PowerShell's own names for what Bash lets through by its meaning (Microsoft's pages, 7.6)
    ...PS_PASS.map((c) => ['PowerShell', { command: c }]),
    ...GITBASH_ICACLS.map((c) => ['Bash', { command: c }]),
  ];
  const wHit = WHITS.map(([t, i, want, act, cwd]) => ({ t, i, want, act, got: MM.sshKeyNoticeOf(t, i, HW, cwd || null) }));
  const wMiss = WMISSES.map(([t, i, cwd]) => ({ t, i, got: MM.sshKeyNoticeOf(t, i, HW, cwd || null) }));
  ok(wHit.every((x) => x.got && x.got.kind === 'ssh' && x.got.file === x.want && x.got.act === x.act), `on a WINDOWS home ${WHITS.length} calls are held, each with its path word and act: the file tools' backslash paths (a drive letter, no case, the \\\\?\\ prefix, relative to the call's folder), Git Bash's forms of the home, PowerShell's Get-Content and its aliases, its -Path / -LiteralPath / -Name:value forms, Set-Location, a subexpression, an array, the call operator`, wHit.filter((x) => !(x.got && x.got.file === x.want && x.got.act === x.act)));
  ok(wMiss.every((x) => x.got === null), `on a WINDOWS home ${WMISSES.length} calls PASS: the public files with no case, another folder or home, the folder itself, the uses (ssh, ssh.exe, scp -i), Git Bash's unquoted backslash path (Bash reads its backslashes as escapes: it names no key), a here-string, a comment`, wMiss.filter((x) => x.got !== null));
  // PowerShell on another machine (pwsh on Linux or macOS): its line read by its own rules over that machine's home
  const psLinux = MM.sshKeyNoticeOf('PowerShell', { command: 'Get-Content ~/.ssh/id_rsa' }, H), psLinuxBack = MM.sshKeyNoticeOf('PowerShell', { command: 'gc ~\\.ssh\\id_rsa' }, H);
  ok(!!psLinux && psLinux.file === '~/.ssh/id_rsa' && !!psLinuxBack && psLinuxBack.file === '~/.ssh/id_rsa', 'PowerShell on another machine: its line is read by its own rules (either separator, about_Path_Syntax) over that machine\'s home', { psLinux, psLinuxBack });
  // THE HOME the hook hands: USERPROFILE on Windows, HOME elsewhere
  const ENV = { USERPROFILE: HW, HOME: '/c/Users/userW' };
  ok(MM.homeOf(ENV, 'win32') === HW && MM.homeOf(ENV, 'linux') === '/c/Users/userW' && MM.homeOf({}, 'win32') === '' && MM.homeOf(null, 'darwin') === '', 'the hook\'s home: USERPROFILE on Windows (PowerShell\'s own $HOME there), HOME on every other machine, none when unset');
  ok(WHITS.every(([t, i, , , cwd]) => MM.sshKeyNoticeOf(t, i, MM.homeOf({}, 'win32'), cwd || null) === null), 'USERPROFILE unset on Windows: every call above passes (the hook fails open)');
  ok(MM.sshKeyNoticeOf('PowerShell', { command: 'ls ~/.ssh/id_rsa' }, H) === null && MM.sshKeyNoticeOf('PowerShell', { command: 'Test-Path ~/.ssh/id_rsa' }, H) === null, 'PowerShell on another machine: the same pass set (ls, Test-Path)');
  const GENT = read('src/server/agent-tool-generators.js'), TRK = read('data/bin/vibespace-hook.mjs');
  const CALL = '__sshNotice.sshKeyNoticeOf(input.tool_name, input.tool_input, __sshNotice.homeOf(process.env, process.platform), input.cwd)';
  ok(GENT.includes(CALL) && TRK.includes(CALL) && !GENT.includes("process.env.HOME || '', input.cwd") && !TRK.includes("process.env.HOME || '', input.cwd"), 'WIRING: the hook (its template and its tracked copy) asks homeOf with its own platform; the release\'s HOME alone is gone');
  const MSRC = read(MATCH_REL);
  const HOMEONLY = M.load(MATCH_REL, anchored(MSRC, '  return String((platform === \'win32\' ? e.USERPROFILE : e.HOME) || \'\');', '  return String(e.HOME || \'\'); /* the plant: HOME alone (the release) */', 'home-only'), 'home-only');
  ok(HOMEONLY.homeOf(ENV, 'win32') === '/c/Users/userW' && HOMEONLY.sshKeyNoticeOf('Read', { file_path: 'C:\\Users\\userW\\.ssh\\id_rsa' }, HOMEONLY.homeOf(ENV, 'win32')) === null, 'RED (HOME alone, the release\'s hook): on Windows the home is Git Bash\'s, and the file tool\'s C:\\ read of the key passes unseen');
  const NOWIN = M.load(MATCH_REL, anchored(MSRC, "  const WIN = typeof home === 'string' && /^[A-Za-z]:[\\\\/]/.test(home);", "  const WIN = false; /* the plant: no Windows home (the release) */", 'no-win'), 'no-win');
  ok(WHITS.every(([t, i, , , cwd]) => NOWIN.sshKeyNoticeOf(t, i, HW, cwd || null) === null), 'RED (no Windows home — the release\'s reading): a drive-letter home judges NOTHING — every Windows hit above passes');
  const CASED = M.load(MATCH_REL, anchored(MSRC, '  const lc = (x) => (WIN ? String(x).toLowerCase() : String(x));', '  const lc = (x) => String(x); /* the plant: case kept */', 'case-kept'), 'case-kept');
  ok(CASED.sshKeyNoticeOf('Read', { file_path: 'c:\\users\\USERW\\.SSH\\id_rsa' }, HW) === null && CASED.sshKeyNoticeOf('Read', { file_path: 'C:\\Users\\userW\\.ssh\\KNOWN_HOSTS' }, HW) !== null, 'RED (case kept): the key named in other letters passes, and KNOWN_HOSTS reads as a key — the hit and the miss above fail on it');
  const NOMOUNT = M.load(MATCH_REL, anchored(MSRC, ' || /^\\/([A-Za-z])(?=\\/|$)/.exec(w);', '; /* the plant: no Git Bash drive */', 'no-mount'), 'no-mount');
  ok(NOMOUNT.sshKeyNoticeOf('Bash', { command: 'cat /c/Users/userW/.ssh/id_rsa' }, HW) === null, 'RED (no Git Bash drive form): /c/Users/<user>/.ssh/… passes');
  const POSIXPS = M.load(MATCH_REL, anchored(MSRC, '    for (let ws of (ps ? commandsOfPs(cmd) : commandsOf(cmd))) {', '    for (let ws of commandsOf(cmd)) { /* the plant: PowerShell read as a POSIX line */', 'ps-as-posix'), 'ps-as-posix');
  ok(['Get-Content ~\\.ssh\\id_rsa', "Get-Content 'C:\\Users\\userW\\.ssh\\it''s_key'", 'Write-Output "key $(gc ~\\.ssh\\id_x)"'].some((c) => POSIXPS.sshKeyNoticeOf('PowerShell', { command: c }, HW) === null), 'RED (a PowerShell line read by the POSIX rules): its backslash paths and its doubled quote are read wrong — a hit above passes');
  const DRIVEHOST = M.load(MATCH_REL, anchored(MSRC, " && !(SEP && (/^[A-Za-z]:[\\\\/]/.test(x) || /^\\$\\{?env:/i.test(x)))) continue;", ') continue; /* the plant: a drive read as a host */', 'drive-host'), 'drive-host');
  ok(DRIVEHOST.sshKeyNoticeOf('Bash', { command: 'scp C:/Users/userW/.ssh/id_rsa box:' }, HW) === null && DRIVEHOST.sshKeyNoticeOf('PowerShell', { command: 'scp $env:USERPROFILE\\.ssh\\id_rsa box:' }, HW) === null, 'RED (a drive\'s colon and $env: read as a remote host): the key sent passes');
  const NOSET = M.load(MATCH_REL, anchored(MSRC, "      if (ps ? PS_WORDS.test(name) || PS_MANAGES.test(name) || PS_WRITES.test(name) : WORDS_ONLY.test(name) || MANAGES.test(name) || (WIN && name === 'icacls')) continue;", "      if (!ps && (WORDS_ONLY.test(name) || MANAGES.test(name))) continue; /* the plant: the first form, PowerShell with no pass set */", 'ps-no-set'), 'ps-no-set');
  const noSetHeld = ['ls ~\\.ssh\\id_rsa', 'Test-Path $env:USERPROFILE\\.ssh\\id_ed25519', 'Write-Host ~\\.ssh\\id_rsa', 'icacls $env:USERPROFILE\\.ssh\\id_ed25519 /inheritancelevel:r'].filter((c) => NOSET.sshKeyNoticeOf('PowerShell', { command: c }, HW) !== null);
  ok(noSetHeld.length === 4 && NOSET.sshKeyNoticeOf('Bash', { command: GITBASH_ICACLS[0] }, HW) !== null, 'RED (the PowerShell road with no pass set — the first form, r9376\'s must): the listing, the path test, the print and the permission fix are held, and Git Bash\'s icacls too', { noSetHeld });
  const NOASSIGN = M.load(MATCH_REL, anchored(MSRC, "      if (ps && ws.length >= 2 && ws[0].startsWith('$') && /^[-+*/%]?=$/.test(ws[1])) {", "      if (false) { /* the plant: no assignment rule */", 'ps-no-assign'), 'ps-no-assign');
  ok(NOASSIGN.sshKeyNoticeOf('PowerShell', { command: PS_PASS.find((c) => c.startsWith('$key = ')) }, HW) !== null, 'RED (no assignment rule): the ordinary key setup is held at its $key = "…" line');
  const NOPREFIX = M.load(MATCH_REL, anchored(MSRC, "!/^(?:[A-Za-z][\\w.-]*\\\\)?[A-Za-z][\\w.-]*$/.test(ws[at2])", "!/^[A-Za-z][\\w.-]*$/.test(ws[at2]) /* the plant: no module prefix */", 'ps-no-prefix'), 'ps-no-prefix');
  ok(NOPREFIX.sshKeyNoticeOf('PowerShell', { command: '$k = Microsoft.PowerShell.Management\\Get-Content ~\\.ssh\\id_rsa' }, HW) === null, 'RED (r9452: no module prefix in the assignment rule): a module-qualified Get-Content on the right side passes unjudged');
  // THE DESCRIPTOR's ONE WORD: the vendor reads a matcher as an alternation of tool names
  const CL = require(path.join(REPO, 'src/harnesses/claude.js'));
  const lh = (((CL.inject || {}).localHooks) || [])[0] || {};
  const reOf = (m) => new RegExp('^(?:' + m + ')$');
  ok(reOf(lh.matcher).test('PowerShell') && reOf(lh.matcher).test('Bash') && reOf(lh.matcher).test('Read') && !reOf(lh.matcher).test('Monitor'), 'the descriptor\'s PreToolUse matcher names the PowerShell tool beside Bash (the vendor\'s tools reference: «Match Bash|PowerShell in hooks that inspect shell commands») — nothing else moved', { matcher: lh.matcher });
  const CLSRC = read('src/harnesses/claude.js');
  const NOPS = M.load('src/harnesses/claude.js', anchored(CLSRC, "Glob|Grep|Bash|PowerShell'", "Glob|Grep|Bash' /* the plant: the release's matcher */", 'no-ps-word'), 'no-ps-word');
  ok(!reOf(NOPS.inject.localHooks[0].matcher).test('PowerShell'), 'RED (the release\'s matcher): the PowerShell tool\'s calls never reach the hook');
}

console.log('§1c THE OTHER STORES (U3a, 主开发 r9454 / r9458): one law over a table — AWS, Google Cloud, Azure, Kubernetes, the registries; the printing commands held only when their output lands; a search\'s pattern is text');
{
  const MS = require(path.join(REPO, MATCH_REL));
  const HW = 'C:\\Users\\userW';
  // [tool, input, kind, file, act, home?, cwd?]
  const SHITS = [
    ['Bash', { command: 'cat ~/.aws/credentials' }, 'aws', '~/.aws/credentials', 'name'],
    ['Read', { file_path: '/home/u/.aws/credentials' }, 'aws', '~/.aws/credentials', 'read'],
    ['Bash', { command: 'cat ~/.aws/sso/cache/0a1b.json' }, 'aws', '~/.aws/sso/cache/0a1b.json', 'name'],
    ['Bash', { command: 'cat $AWS_SHARED_CREDENTIALS_FILE' }, 'aws', '~/.aws/credentials', 'name'],   // the store's own variable
    ['Bash', { command: 'cd ~/.aws && cat credentials' }, 'aws', '~/.aws/credentials', 'name'],   // reached through a cd
    ['Bash', { command: 'scp ~/.aws/credentials box:' }, 'aws', '~/.aws/credentials', 'name'],   // cargo
    ['Read', { file_path: '/home/u/.config/gcloud/application_default_credentials.json' }, 'gcloud', '~/.config/gcloud/application_default_credentials.json', 'read'],
    ['Bash', { command: 'cat /srv/keys/gcloud/application_default_credentials.json' }, 'gcloud', '/srv/keys/gcloud/application_default_credentials.json', 'name'],   // wherever it lies
    ['Bash', { command: 'cat ~/.azure/msal_token_cache.json' }, 'azure', '~/.azure/msal_token_cache.json', 'name'],
    ['Bash', { command: 'cat ~/.kube/config' }, 'kube', '~/.kube/config', 'name'],   // the WHOLE file: config and credential in one
    ['Bash', { command: 'cat $KUBECONFIG' }, 'kube', '~/.kube/config', 'name'],
    ['Bash', { command: 'cat ~/.docker/config.json' }, 'registry', '~/.docker/config.json', 'name'],
    ['Bash', { command: 'cat $XDG_RUNTIME_DIR/containers/auth.json' }, 'registry', '$XDG_RUNTIME_DIR/containers/auth.json', 'name'],   // a variable not known: by the file's end, said as written
    // the printing commands whose output LANDS in the conversation
    ['Bash', { command: 'aws configure get aws_secret_access_key' }, 'aws', 'aws configure get aws_secret_access_key', 'print'],
    ['Bash', { command: 'aws --profile dev configure get profile.dev.aws_access_key_id' }, 'aws', 'aws configure get aws_access_key_id', 'print'],
    ['Bash', { command: 'aws configure export-credentials --format env' }, 'aws', 'aws configure export-credentials', 'print'],
    ['Bash', { command: 'gcloud auth print-access-token' }, 'gcloud', 'gcloud auth print-access-token', 'print'],
    ['Bash', { command: 'gcloud auth application-default print-access-token' }, 'gcloud', 'gcloud auth application-default print-access-token', 'print'],
    ['Bash', { command: 'az account get-access-token' }, 'azure', 'az account get-access-token', 'print'],
    ['Bash', { command: 'kubectl config view --raw' }, 'kube', 'kubectl config view --raw', 'print'],
    ['Bash', { command: 'kubectl config view --raw=true' }, 'kube', 'kubectl config view --raw', 'print'],
    ['Bash', { command: 'aws configure get aws_session_token' }, 'aws', 'aws configure get aws_session_token', 'print'],
    ['Bash', { command: 'gh auth token >&2' }, 'gh', 'gh auth token', 'print'],   // its output to the error stream: it lands
    ['PowerShell', { command: '(gcloud auth print-access-token)' }, 'gcloud', 'gcloud auth print-access-token', 'print', 'C:\\Users\\userW'],   // a statement-level group prints
    ['PowerShell', { command: '& gcloud auth print-access-token' }, 'gcloud', 'gcloud auth print-access-token', 'print', 'C:\\Users\\userW'],
    // r9522: the table's rows that had no leg of their own
    ['Bash', { command: 'cat ~/.aws/cli/cache/x1.json' }, 'aws', '~/.aws/cli/cache/x1.json', 'name'], ['Bash', { command: 'cat ~/.aws/login/cache/y1.json' }, 'aws', '~/.aws/login/cache/y1.json', 'name'],
    ['Bash', { command: 'cat $AWS_LOGIN_CACHE_DIRECTORY/z1.json' }, 'aws', '~/.aws/login/cache/z1.json', 'name'],
    ['Bash', { command: 'cat ~/.azure/accessTokens.json' }, 'azure', '~/.azure/accessTokens.json', 'name'], ['Bash', { command: 'cat ~/.azure/msal_token_cache.bin' }, 'azure', '~/.azure/msal_token_cache.bin', 'name'],
    ['Bash', { command: 'cat ~/.config/containers/auth.json' }, 'registry', '~/.config/containers/auth.json', 'name'], ['Bash', { command: 'cat $DOCKER_CONFIG/config.json' }, 'registry', '~/.docker/config.json', 'name'],
    ['Bash', { command: 'cat $REGISTRY_AUTH_FILE' }, 'registry', '~/.config/containers/auth.json', 'name'], ['Bash', { command: 'cat $XDG_CONFIG_HOME/containers/auth.json' }, 'registry', '~/.config/containers/auth.json', 'name'],
    ['Bash', { command: 'gh auth token' }, 'gh', 'gh auth token', 'print'],
    ['Bash', { command: 'gh auth status --show-token' }, 'gh', 'gh auth status --show-token', 'print'],
    ['PowerShell', { command: 'gcloud auth print-access-token' }, 'gcloud', 'gcloud auth print-access-token', 'print', HW],
    // a Windows home
    ['Read', { file_path: 'C:\\Users\\userW\\.aws\\credentials' }, 'aws', '~/.aws/credentials', 'read', HW],
    ['Read', { file_path: 'C:\\Users\\userW\\AppData\\Roaming\\gcloud\\application_default_credentials.json' }, 'gcloud', '~/AppData/Roaming/gcloud/application_default_credentials.json', 'read', HW],
    ['PowerShell', { command: 'Get-Content $env:USERPROFILE\\.kube\\config' }, 'kube', '~/.kube/config', 'name', HW],
    ['PowerShell', { command: 'type $env:AZURE_CONFIG_DIR\\msal_token_cache.json' }, 'azure', '~/.azure/msal_token_cache.json', 'name', HW],
    // U3b (主开发 r9458): the rest of the table — a row each, their variables and their printers
    ['Bash', { command: 'cat ~/.netrc' }, 'netrc', '~/.netrc', 'name'], ['Read', { file_path: '/home/u/.netrc' }, 'netrc', '~/.netrc', 'read'],
    ['Bash', { command: 'cat $NETRC' }, 'netrc', '~/.netrc', 'name'], ['Bash', { command: 'cat /srv/ci/.netrc' }, 'netrc', '/srv/ci/.netrc', 'name'],
    ['Bash', { command: 'cat ~/.git-credentials' }, 'git', '~/.git-credentials', 'name'], ['Bash', { command: 'cat ~/.config/git/credentials' }, 'git', '~/.config/git/credentials', 'name'],
    ['Bash', { command: 'cat $XDG_CONFIG_HOME/git/credentials' }, 'git', '~/.config/git/credentials', 'name'],
    ['Bash', { command: 'cat ~/.npmrc' }, 'npm', '~/.npmrc', 'name'], ['Read', { file_path: '/home/u/.npmrc' }, 'npm', '~/.npmrc', 'read'],
    ['Bash', { command: 'cat ~/.pypirc' }, 'pypi', '~/.pypirc', 'name'],
    ['Bash', { command: 'cat ~/.gnupg/private-keys-v1.d/0A1B2C.key' }, 'gpg', '~/.gnupg/private-keys-v1.d/0A1B2C.key', 'name'], ['Bash', { command: 'cat ~/.gnupg/secring.gpg' }, 'gpg', '~/.gnupg/secring.gpg', 'name'],
    ['Bash', { command: 'cat $GNUPGHOME/secring.gpg' }, 'gpg', '~/.gnupg/secring.gpg', 'name'], ['Bash', { command: 'cp -r ~/.gnupg/private-keys-v1.d backup/' }, 'gpg', '~/.gnupg/private-keys-v1.d', 'name'],
    ['Bash', { command: 'cat ~/.cargo/credentials.toml' }, 'cargo', '~/.cargo/credentials.toml', 'name'], ['Bash', { command: 'cat $CARGO_HOME/credentials' }, 'cargo', '~/.cargo/credentials', 'name'],
    ['Bash', { command: 'cat ~/.terraform.d/credentials.tfrc.json' }, 'terraform', '~/.terraform.d/credentials.tfrc.json', 'name'], ['Bash', { command: 'cat ~/.terraformrc' }, 'terraform', '~/.terraformrc', 'name'],
    ['Bash', { command: 'git credential fill' }, 'git', 'git credential fill', 'print'], ['Bash', { command: "printf 'protocol=https\\nhost=example.com\\n' | git credential fill" }, 'git', 'git credential fill', 'print'],
    ['Bash', { command: 'gpg --armor --export-secret-keys 0A1B2C' }, 'gpg', 'gpg --export-secret-keys', 'print'], ['Bash', { command: 'gpg --export-secret-subkeys' }, 'gpg', 'gpg --export-secret-subkeys', 'print'],
    ['PowerShell', { command: 'Get-Content $HOME\\_netrc' }, 'netrc', '~/_netrc', 'name', HW], ['Read', { file_path: 'C:\\Users\\userW\\.git-credentials' }, 'git', '~/.git-credentials', 'read', HW],
    // r9618 (1): inside the store's folder a store tool's FILE operand stays judged (only its subcommand goes by); a statement's own
    // $( … ) prints in PowerShell (its leg)
    ['Bash', { command: 'cd ~/.aws && aws s3 cp credentials s3://b/' }, 'aws', '~/.aws/credentials', 'name'], ['Bash', { command: 'cd ~/.docker && docker cp config.json ctr:/root/.docker/' }, 'registry', '~/.docker/config.json', 'name'],
    ['PowerShell', { command: '$(gh auth token)' }, 'gh', 'gh auth token', 'print', HW],
    // r9751: (2) gpg's singular and short forms; (4) npm's and Terraform's own configuration-name variables, git's store helper asked
    // to print; (5) a path handed inside an option word; a project's fixture named like a store — a DECLARED hit (a .netrc is a
    // credential wherever it lies); the kept marks of a glued assignment with the call operator (a key file run as a program)
    ['Bash', { command: 'gpg --export-secret-key 0A1B2C' }, 'gpg', 'gpg --export-secret-keys', 'print'], ['Bash', { command: 'gpg --armor --export-secret-subkey 0A1B2C' }, 'gpg', 'gpg --export-secret-subkeys', 'print'],
    ['Bash', { command: 'cat $NPM_CONFIG_USERCONFIG' }, 'npm', '~/.npmrc', 'name'], ['Bash', { command: 'cat $npm_config_userconfig' }, 'npm', '~/.npmrc', 'name'], ['Bash', { command: 'cat $TF_CLI_CONFIG_FILE' }, 'terraform', '~/.terraformrc', 'name'],
    ['Bash', { command: 'git credential-store --file ~/.git-credentials get' }, 'git', 'git credential-store get', 'print'],
    ['Bash', { command: 'curl --key=~/.ssh/id_rsa https://x.example' }, 'ssh', '~/.ssh/id_rsa', 'name'], ['PowerShell', { command: 'Get-Content -Path:$HOME\\.ssh\\id_rsa' }, 'ssh', '~/.ssh/id_rsa', 'name', HW],
    ['Bash', { command: 'cat test/fixtures/.netrc' }, 'netrc', '~/proj/test/fixtures/.netrc', 'name', H, '/home/u/proj'],   // the hook always hands its call's folder
    ['PowerShell', { command: '$k=& "C:\\Users\\userW\\.ssh\\id_rsa"' }, 'ssh', '~/.ssh/id_rsa', 'name', HW],
    // r9867 (i): --output «-» is standard output — a print, in the long and the short form
    ['Bash', { command: 'gpg --output - --export-secret-keys 0A1B2C' }, 'gpg', 'gpg --export-secret-keys', 'print'], ['Bash', { command: 'gpg -o - --export-secret-keys 0A1B2C' }, 'gpg', 'gpg --export-secret-keys', 'print'],
  ];
  // the ordinary work near each store that must NOT card (r9454 (c)), the captured printers (r9458 (1)), the search's pattern
  const SMISSES = [
    ['Bash', { command: 'cat ~/.aws/config' }], ['Bash', { command: 'aws configure list' }], ['Bash', { command: 'aws configure list-profiles' }],
    ['Bash', { command: 'aws configure get region' }], ['Bash', { command: 'aws sts get-caller-identity' }], ['Bash', { command: 'aws s3 ls' }],
    ['Bash', { command: 'gcloud config list' }], ['Bash', { command: 'gcloud auth list' }], ['Bash', { command: 'gcloud config configurations list' }],
    ['Bash', { command: 'az account show' }], ['Bash', { command: 'az account list' }], ['Bash', { command: 'az config get' }], ['Bash', { command: 'cat ~/.azure/config' }],
    ['Bash', { command: 'kubectl config view' }], ['Bash', { command: 'kubectl config get-contexts' }], ['Bash', { command: 'kubectl config current-context' }],
    ['Bash', { command: 'kubectl config use-context prod' }], ['Bash', { command: 'kubectl --kubeconfig ~/.kube/config get pods' }], ['Bash', { command: 'kubectl --kubeconfig=$KUBECONFIG get ns' }],
    ['Bash', { command: 'docker login registry.example.com' }], ['Bash', { command: 'docker logout' }], ['Bash', { command: 'docker info' }],
    ['Bash', { command: 'docker --config ~/.docker ps' }], ['Bash', { command: 'podman login --authfile ~/.config/containers/auth.json quay.io' }],
    ['Bash', { command: 'ls -la ~/.aws' }], ['Bash', { command: 'chmod 600 ~/.kube/config' }], ['Bash', { command: 'test -f ~/.docker/config.json' }],
    ['Bash', { command: 'gh auth status' }],
    ['Bash', { command: 'TOKEN=$(gcloud auth print-access-token); curl -H "Authorization: Bearer $TOKEN" https://x.example' }],
    ['Bash', { command: 'curl -H "Authorization: Bearer $(az account get-access-token --query accessToken -o tsv)" https://x.example' }],
    ['Bash', { command: 'eval "$(aws configure export-credentials --format env)"' }],
    ['Bash', { command: 'gcloud auth print-access-token | docker login -u oauth2accesstoken --password-stdin https://gcr.io' }],
    ['Bash', { command: 'gh auth token > tok.txt' }],
    ['Bash', { command: 'kubectl config view --raw > backup.yaml' }],
    ['PowerShell', { command: '$t = gcloud auth print-access-token' }, HW],
    ['PowerShell', { command: 'gcloud auth print-access-token | Set-Clipboard' }, HW],
    // r9522 (1): every capture PowerShell has — a value set by a group, through the call operator, inside a hash; a redirect of the output
    ['PowerShell', { command: '$t = (gcloud auth print-access-token)' }, HW], ['PowerShell', { command: '$t = & gcloud auth print-access-token' }, HW],
    ['PowerShell', { command: '$h = @{ Authorization = "Bearer " + (gcloud auth print-access-token) }' }, HW], ['PowerShell', { command: 'gcloud auth print-access-token > t.txt' }, HW],
    ['PowerShell', { command: 'gcloud auth print-access-token *> t.txt' }, HW], ['PowerShell', { command: '(gh auth token) | Set-Clipboard' }, HW],
    // r9522 (2): the non-raw view is redacted — its jsonpath of a user's field passes
    ['Bash', { command: "kubectl config view -o jsonpath='{.users[0].user.token}'" }], ['Bash', { command: "kubectl config view -o jsonpath='{.users[0].user.password}'" }],
    // r9522 (3): a store's own variable set to its file is the tool USING it, in both shells
    ['Bash', { command: 'export KUBECONFIG=~/.kube/config' }], ['Bash', { command: 'KUBECONFIG=~/.kube/config kubectl get pods' }], ['Bash', { command: 'export AWS_SHARED_CREDENTIALS_FILE=~/.aws/credentials' }],
    ['Bash', { command: 'GOOGLE_APPLICATION_CREDENTIALS=~/.config/gcloud/application_default_credentials.json python app.py' }], ['Bash', { command: 'cat $AWS_CONFIG_FILE' }],
    ['PowerShell', { command: '$env:KUBECONFIG = "$HOME\\.kube\\config"' }, HW],
    // r9522: both streams into a file; a group's output redirected or piped; the tool's own view from inside its folder
    ['Bash', { command: 'gh auth token &> tok.txt' }], ['Bash', { command: 'kubectl config view --raw &>> kc.yaml' }], ['Bash', { command: '(kubectl config view --raw) > kc.yaml' }],
    ['Bash', { command: '{ gh auth token; } > tok.txt' }], ['Bash', { command: '{ gh auth token; } | pbcopy' }], ['Bash', { command: 'cd ~/.kube && kubectl config view' }],
    // unit 2a's search card: a search's PATTERN is text
    ['Bash', { command: "rg '~/.ssh/id_rsa' src/" }], ['Bash', { command: 'grep -rn "~/.aws/credentials" docs/' }], ['Bash', { command: 'grep -e ~/.kube/config -r .' }],
    ['PowerShell', { command: "Select-String -Pattern '~\\.ssh\\id_rsa' -Path src\\*" }, HW], ['PowerShell', { command: "sls '~\\.aws\\credentials' docs\\*.md" }, HW],
    // U3b: each new store's ordinary work, its tool using it (curl --netrc-file, npm --userconfig, twine --config-file, its own variable),
    // its printers captured or written to a file, its public parts, a project's own .npmrc
    ['Bash', { command: 'curl -n https://example.com/f' }], ['Bash', { command: 'curl --netrc-file ~/.netrc https://example.com/f' }], ['Bash', { command: 'curl --netrc-file=$NETRC https://example.com/f' }],
    ['Bash', { command: 'export NETRC=~/.netrc' }], ['Bash', { command: 'chmod 600 ~/.netrc' }],
    ['Bash', { command: 'git push origin main' }], ['Bash', { command: 'git config --global credential.helper store' }], ['Bash', { command: 'X=$(git credential fill <<< "protocol=https")' }],
    ['Bash', { command: 'npm install' }], ['Bash', { command: 'npm config list' }], ['Bash', { command: 'npm publish --userconfig ~/.npmrc' }], ['Bash', { command: 'cat /home/u/proj/.npmrc' }],
    ['Bash', { command: 'twine upload --config-file ~/.pypirc dist/*' }],
    ['Bash', { command: 'gpg -K' }], ['Bash', { command: 'gpg --list-secret-keys' }], ['Bash', { command: 'gpg --armor --export 0A1B2C > pub.asc' }], ['Bash', { command: 'gpg -o key.asc --export-secret-keys 0A1B2C' }],
    ['Bash', { command: 'gpg --export-secret-keys 0A1B2C > key.asc' }], ['Bash', { command: 'cat ~/.gnupg/gpg.conf' }], ['Bash', { command: 'ls ~/.gnupg/private-keys-v1.d' }], ['Bash', { command: 'export GNUPGHOME=~/.gnupg' }],
    ['Bash', { command: 'cargo build' }], ['Bash', { command: 'cargo publish' }], ['Bash', { command: 'source ~/.cargo/env' }], ['Bash', { command: 'cat ~/.cargo/config.toml' }], ['Bash', { command: 'CARGO_HOME=~/.cargo cargo build' }],
    ['Bash', { command: 'terraform plan' }], ['Bash', { command: 'terraform login' }],
    // r9618 (3) the call operator however it is spaced; (4) past the error stream's redirects and a method call; (6) PowerShell's leg
    // for the removed kubectl rule
    ['PowerShell', { command: '$t=& gcloud auth print-access-token' }, HW], ['PowerShell', { command: '$t =& gcloud auth print-access-token' }, HW],
    ['Bash', { command: '(gh auth token) 2>/dev/null > t.txt' }], ['Bash', { command: '(gh auth token) 2>&1 | pbcopy' }],
    ['PowerShell', { command: '(gh auth token) 2>&1 > t.txt' }, HW], ['PowerShell', { command: '(gh auth token).Trim() | Set-Clipboard' }, HW],
    ['PowerShell', { command: "kubectl config view -o jsonpath='{.users[0].user.token}'" }, HW],
    // r9751 (1): a known valued global option's value is no word of the command — the subcommand keeps its place
    ['Bash', { command: 'cd ~/.kube && kubectl --context prod config view' }], ['Bash', { command: 'cd ~/.kube && kubectl -n prod config view' }],
    ['Bash', { command: 'cd ~/.aws && aws --profile dev configure list' }], ['Bash', { command: 'cd ~/.docker && docker --context prod config ls' }],
    // (2) written to a file by --output's short form; (4) the variables SET are the tool's use; the helper's print captured
    ['Bash', { command: 'gpg --out key.asc --export-secret-key 0A1B2C' }], ['Bash', { command: 'NPM_CONFIG_USERCONFIG=~/.npmrc npm publish' }], ['Bash', { command: 'export TF_CLI_CONFIG_FILE=~/.terraformrc' }],
    ['Bash', { command: 'X=$(git credential-store get)' }],
    // r9867 (i) a short cluster holding o with a file: written, not printed; (ii) git's own one-time setup line (gitcredentials: the
    // helper set to the store with its file) writes a setting and reads no store; (iii) the valued options the table lacked
    ['Bash', { command: 'gpg -ao key.asc --export-secret-keys 0A1B2C' }], ['Bash', { command: 'gpg -okey.asc --export-secret-keys 0A1B2C' }],
    ['Bash', { command: "git config --global credential.helper 'store --file ~/.git-credentials'" }],
    ['Bash', { command: 'cd ~/.kube && kubectl --kuberc ~/.kube/kuberc config view' }], ['Bash', { command: 'cd ~/.kube && kubectl --as-uid 1001 config view' }], ['Bash', { command: 'cd ~/.azure && az --subscription prod account show' }],
  ];
  const sHit = SHITS.map(([t, i, kind, file, act, home, cwd]) => ({ t, i, kind, file, act, got: MS.sshKeyNoticeOf(t, i, home || H, cwd || null) }));
  const sMiss = SMISSES.map(([t, i, home]) => ({ t, i, got: MS.sshKeyNoticeOf(t, i, home || H, null) }));
  ok(sHit.every((x) => x.got && x.got.kind === x.kind && x.got.file === x.file && x.got.act === x.act), `${SHITS.length} calls are held, each with its store, its path word (or its printing command) and its act: the clouds, the cluster config, the registries, their variables, a cd, cargo, a Windows home, and the printing commands whose output lands`, sHit.filter((x) => !(x.got && x.got.kind === x.kind && x.got.file === x.file && x.got.act === x.act)));
  ok(sMiss.every((x) => x.got === null), `${SMISSES.length} calls PASS (a false card is the harm): each store\'s ordinary work, its tool using it, the captured printers (a substitution, an assignment, a pipe, a redirect to a file), a search\'s pattern`, sMiss.filter((x) => x.got !== null));
  // r9522: the two halves joined — every hit fits the hub's own file check, and opens the listed gate (the descriptor's words, «?» a blank)
  const ENS = require(path.join(REPO, ENGINE_REL)), CLS = require(path.join(REPO, 'src/harnesses/claude.js'));
  const gateWords = String(CLS.inject.localHooks[0].prefilter).split('|');
  const opensGate = (t, i) => { const j = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: t, tool_input: i }); return gateWords.some((g) => (g.includes(' ') ? new RegExp(g.split(' ').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.')).test(j) : j.includes(g))); };
  ok(sHit.every((x) => x.got && ENS.fileFits(x.kind, x.got.file, x.act)), 'every hit of the table fits the hub\'s own file check (the hook\'s words reach a card, never a silent pass)', sHit.filter((x) => !(x.got && ENS.fileFits(x.kind, x.got.file, x.act))));
  ok(SHITS.every(([t, i]) => opensGate(t, i)), 'every hit of the table opens the descriptor\'s gate (node starts for it)', SHITS.filter(([t, i]) => !opensGate(t, i)));
  ok(JSON.stringify([...gateWords].sort()) === JSON.stringify([...MS.PATH_TRIGGERS, ...MS.PRINT_TRIGGERS].sort()), 'the gate\'s list IS the matcher\'s triggers — derived, never kept by hand', { gate: gateWords, triggers: [...MS.PATH_TRIGGERS, ...MS.PRINT_TRIGGERS] });
  // the search's FILE operand stays judged; a patterns file (-f) is read
  ok(!!MS.sshKeyNoticeOf('Bash', { command: 'grep BEGIN ~/.ssh/id_rsa' }, H) && !!MS.sshKeyNoticeOf('Bash', { command: 'grep -f ~/.ssh/id_rsa notes.txt' }, H) && !!MS.sshKeyNoticeOf('Bash', { command: 'rg token ~/.aws/credentials' }, H), 'a search\'s FILE operand stays judged (grep BEGIN ~/.ssh/id_rsa, rg token ~/.aws/credentials), and a patterns file given with -f is read: held');
  // unit 1's ssh reading stays as it was
  ok(MS.sshKeyNoticeOf('Bash', { command: 'cd ~/.ssh && cat notes.txt' }, H) === null && !!MS.sshKeyNoticeOf('Bash', { command: 'cd ~/.ssh && cat id_rsa' }, H), 'unit 1\'s ssh reading stands: through a cd into ~/.ssh a key-shaped name only');
  // the cost stays bounded (r9454 (g)): a word over 4096 characters is not read; a 1.6 MB line of store words is judged and holds nothing
  const longS = MS.sshKeyNoticeOf('Bash', { command: 'cat ~/.aws/config ' + '/.kube'.repeat(200000) + ' ' + 'x/'.repeat(200000) }, H), cappedS = MS.sshKeyNoticeOf('Bash', { command: 'cat ~/.aws/' + 'k'.repeat(5000) }, H);
  ok(longS === null && cappedS === null, 'the cost stays bounded: a word over 4096 characters is not read; a 1.6 MB line of store words is judged and holds nothing');
  // r9522: the cost bounded as a shape, COUNTED (scripts/work-meter.mjs in a child, with the regex backtrack charge): its blocks,
  // built-ins and backtracks over a line of n store words against 2n — never the clock (test-ci-gate-scripts §2e)
  const COST_MK = "(n) => 'cat ' + Array.from({ length: n }, (_, k) => '~/.aws/config.d' + k + ' ~/.kube/cache' + k).join(' ')";
  const COST_RUN = "(M, x) => M.sshKeyNoticeOf('Bash', { command: x }, '/home/u')";
  const g = judgeInChild({ module: path.join(REPO, MATCH_REL), run: COST_RUN, mk: COST_MK, n: 100, kind: 'linear', backtracks: true });
  const QUAD = M.write(MATCH_REL, anchored(read(MATCH_REL), 'module.exports = { sshKeyNoticeOf, homeOf, PATH_TRIGGERS, PRINT_TRIGGERS };', "module.exports = { sshKeyNoticeOf: (t, i, h) => { const c = String((i && i.command) || ''); for (let k = 0; k < c.length; k += 4) c.slice(0, k); return sshKeyNoticeOf(t, i, h); }, homeOf, PATH_TRIGGERS, PRINT_TRIGGERS }; /* the plant: a walk of the line per fourth character */", 'cost-quad'), 'cost-quad');
  const gq = judgeInChild({ module: QUAD, run: COST_RUN, mk: COST_MK, n: 100, kind: 'linear', backtracks: true });
  ok(g.ok === true && !g.err && gq.ok === false && !gq.err, `the matcher's work grows linearly with its line, counted: twice the words cost ${g.r && g.r.toFixed(2)} times its work (bound ${g.bound}); RED: a copy walking the line once per fourth character reads ${gq.r && gq.r.toFixed(2)}`, { g, gq });
  // REDS
  const SSRC = read(MATCH_REL);
  const NOAWS = M.load(MATCH_REL, anchored(SSRC, "    { kind: 'aws', dirs: ['.aws'], priv: (rel) => rel === 'credentials' || /^(sso|cli|login)\\/cache\\/./.test(rel) },\n", "    /* the plant: no AWS row */\n", 'no-aws-row'), 'no-aws-row');
  ok(NOAWS.sshKeyNoticeOf('Bash', { command: 'cat ~/.aws/credentials' }, H) === null && NOAWS.sshKeyNoticeOf('Read', { file_path: '/home/u/.aws/credentials' }, H) === null, 'RED (no AWS row): the cloud credential is read with no card');
  const NOCAP = M.load(MATCH_REL, anchored(SSRC, '      if (pr) { if (ws.captured) continue; return', '      if (pr) { if (false) continue; return /* the plant: the output\'s place not read */', 'no-capture'), 'no-capture');
  ok(NOCAP.sshKeyNoticeOf('Bash', { command: 'TOKEN=$(gcloud auth print-access-token); curl -H "Authorization: Bearer $TOKEN" https://x.example' }, H) !== null && NOCAP.sshKeyNoticeOf('Bash', { command: 'gcloud auth print-access-token | docker login -u oauth2accesstoken --password-stdin https://gcr.io' }, H) !== null, 'RED (the output\'s place not read): a cloud script handing its short-lived access word to the next command cards every time');
  const NOPAT = M.load(MATCH_REL, anchored(SSRC, '        if (pattern.has(k)) continue;\n', '        /* the plant: a search\'s pattern judged as a file */\n', 'no-pattern'), 'no-pattern');
  ok(NOPAT.sshKeyNoticeOf('Bash', { command: "rg '~/.ssh/id_rsa' src/" }, H) !== null, 'RED (a search\'s pattern judged as a file — unit 2a\'s false card): rg \'~/.ssh/id_rsa\' src/ cards');
  const NOCRED = M.load(MATCH_REL, anchored(SSRC, '        if (credOpt && k > at && (prev === credOpt || x.startsWith(credOpt + \'=\'))) continue;\n', '        /* the plant: no credential option */\n', 'no-cred-opt'), 'no-cred-opt');
  const NOVAL = M.load(MATCH_REL, anchored(SSRC, "        const valued = words.length > 0 || w !== null;\n", "        const valued = false; /* the plant: a group never a value */\n", 'ps-group-value'), 'ps-group-value');
  ok(NOVAL.sshKeyNoticeOf('PowerShell', { command: '$t = (gcloud auth print-access-token)' }, HW) !== null, 'RED (r9522 (1): a PowerShell group is never read as a value): $t = (… print-access-token) cards');
  const NOVARS = M.load(MATCH_REL, anchored(SSRC, "        if (ASSIGN.test(x) && prev !== R_OUT && STORE_VARS.has(x.slice(0, x.indexOf('=')))) continue;", "        /* the plant: a store variable judged as a read */", 'store-var'), 'store-var');
  ok(NOVARS.sshKeyNoticeOf('Bash', { command: 'export KUBECONFIG=~/.kube/config' }, H) !== null, 'RED (r9522 (3): the store\'s own variable judged as a read): the setup line every cluster guide prints cards');
  const NOTOOLW = M.load(MATCH_REL, anchored(SSRC, "!(inStore && inStore.s.kind !== 'ssh' && !toolWords)", "!(inStore && inStore.s.kind !== 'ssh')", 'tool-words'), 'tool-words');
  ok(NOTOOLW.sshKeyNoticeOf('Bash', { command: 'cd ~/.kube && kubectl config view' }, H) !== null, 'RED (r9522: a store tool\'s bare word placed in the folder): kubectl\'s own non-raw view from inside ~/.kube cards');
  const NOAMP = M.load(MATCH_REL, anchored(SSRC, "      if (c === '&' && d === '>') { endWord();", "      if (false) { endWord();", 'amp-redirect'), 'amp-redirect');
  ok(NOAMP.sshKeyNoticeOf('Bash', { command: 'gh auth token &> tok.txt' }, H) !== null, 'RED (r9522: &> read as a separator): a captured printer into a file cards');
  ok(NOCRED.sshKeyNoticeOf('Bash', { command: 'kubectl --kubeconfig ~/.kube/config get pods' }, H) !== null, 'RED (no credential option): kubectl naming its own kubeconfig to USE it cards');
  // r9618 (2): one planted red each for four cures that had only a leg; (1): the tool-words form of the follow (every bare word)
  const NOCALLOP = M.load(MATCH_REL, anchored(SSRC, "      if (c === '&' && d !== '&' && (w === null ?", "      if (false && c === '&' && (w === null ?", 'ps-call-op'), 'ps-call-op');
  ok(NOCALLOP.sshKeyNoticeOf('PowerShell', { command: '$t = & gcloud auth print-access-token' }, HW) !== null, 'RED (r9618 (2): the call operator after an assignment not read): $t = & … print-access-token cards');
  const NOPSEND = M.load(MATCH_REL, anchored(SSRC, '(?:[2-6]>&1[ \\t]*|[2-6]>>?[ \\t]*[^\\s|;<>()]+[ \\t]*)*(?:\\|(?!\\|)|[*1]?>(?!&))/.exec(cmd.slice(i + 1, i + 200)); if (m && at !== undefined)', '(?:[2-6]>&1[ \\t]*|[2-6]>>?[ \\t]*[^\\s|;<>()]+[ \\t]*)*(?:\\|(?!\\|)|[*1]?>(?!&))/.exec(cmd.slice(i + 1, i + 200)); if (false)', 'ps-group-end'), 'ps-group-end');
  ok(NOPSEND.sshKeyNoticeOf('PowerShell', { command: '(gh auth token) | Set-Clipboard' }, HW) !== null, 'RED (r9618 (2): a PowerShell group\'s close read without what follows it): (gh auth token) | Set-Clipboard cards');
  const NOBRACE = M.load(MATCH_REL, anchored(SSRC, 'const at = braces.pop(); if (words.captured) for', 'const at = braces.pop(); if (false) for', 'bash-brace'), 'bash-brace');
  ok(NOBRACE.sshKeyNoticeOf('Bash', { command: '{ gh auth token; } > tok.txt' }, H) !== null, 'RED (r9618 (2): a brace group\'s redirect not handed back to its commands): { gh auth token; } > tok.txt cards');
  const NOSUBEND = M.load(MATCH_REL, anchored(SSRC, '(?:\\|(?!\\|)|&?>(?!&)|1>(?!&))/.exec(cmd.slice(i + 1, i + 200)); if (m && at !== undefined)', '(?:\\|(?!\\|)|&?>(?!&)|1>(?!&))/.exec(cmd.slice(i + 1, i + 200)); if (false)', 'bash-group-end'), 'bash-group-end');
  ok(NOSUBEND.sshKeyNoticeOf('Bash', { command: '(kubectl config view --raw) > kc.yaml' }, H) !== null, 'RED (r9618 (2): a subshell\'s close read without what follows it): (kubectl config view --raw) > kc.yaml cards');
  const ALLWORDS = M.load(MATCH_REL, anchored(SSRC, 'STORE_TOOLS.test(name) && positional && posn === 1);', 'STORE_TOOLS.test(name));', 'tool-words-all'), 'tool-words-all');
  // judged by store files whose bare name is no trigger word (U3b's «credentials» trigger holds the AWS scene through the quick test either way)
  ok(ALLWORDS.sshKeyNoticeOf('Bash', { command: 'cd ~/.docker && docker cp config.json ctr:/root/.docker/' }, H) === null && ALLWORDS.sshKeyNoticeOf('Bash', { command: 'cd ~/.kube && kubectl cp config pod:/tmp/' }, H) === null && MS.sshKeyNoticeOf('Bash', { command: 'cd ~/.kube && kubectl cp config pod:/tmp/' }, H) !== null, 'RED (r9618 (1): every bare word of a store tool let by — the follow\'s form): a copy of the store\'s file by its bare name inside the folder goes with no card (docker cp config.json, kubectl cp config); the tip holds it');
  // r9751's reds: (1) a valued option's value counted as a word — the shifted subcommand is judged as the store's file
  const NOVALUED = M.load(MATCH_REL, anchored(SSRC, ' && !(OPT_VALUED[name] && prev && OPT_VALUED[name].test(prev))', '', 'valued-opt'), 'valued-opt');
  ok(NOVALUED.sshKeyNoticeOf('Bash', { command: 'cd ~/.kube && kubectl --context prod config view' }, H) !== null && MS.sshKeyNoticeOf('Bash', { command: 'cd ~/.kube && kubectl --context prod config view' }, H) === null, 'RED (r9751 (1): a valued option\'s value counted as a word — U3b\'s form): cd ~/.kube && kubectl --context prod config view cards; the tip lets it by');
  // (5) the marks a glued assignment keeps: lost, the call operator is not read and a key file run as a program goes by
  const NOMARKS = M.load(MATCH_REL, anchored(SSRC, '{ captured: ws.captured, callOp: ws.callOp })', '{})', 'glued-marks'), 'glued-marks');
  ok(NOMARKS.sshKeyNoticeOf('PowerShell', { command: '$k=& "C:\\Users\\userW\\.ssh\\id_rsa"' }, HW) === null, 'RED (r9751 (5): the glued assignment\'s marks lost): $k=& "…\\.ssh\\id_rsa" (the key file run as a program) goes by');
  // (5) a path handed inside an option word: every option skipped, the key goes by
  const NOOPTPATH = M.load(MATCH_REL, anchored(SSRC, "if (word.startsWith('-') && !(MARKP.test(word) && (word.includes('=') || word.includes(':')))) continue;", "if (word.startsWith('-')) continue;", 'option-path'), 'option-path');
  ok(NOOPTPATH.sshKeyNoticeOf('Bash', { command: 'curl --key=~/.ssh/id_rsa https://x.example' }, H) === null, 'RED (r9751 (5): a path inside an option word skipped with the option): curl --key=~/.ssh/id_rsa goes by');
  // (2) the singular form not read: gpg --export-secret-key prints a private key with no card
  const NOSING = M.load(MATCH_REL, anchored(SSRC, "x.startsWith('--export-secret-k') && '--export-secret-keys'.startsWith(x)", "x === '--export-secret-keys'", 'gpg-singular'), 'gpg-singular');
  ok(NOSING.sshKeyNoticeOf('Bash', { command: 'gpg --export-secret-key 0A1B2C' }, H) === null, 'RED (r9751 (2): only the full spelling read): gpg --export-secret-key prints with no card');
  // r9867 (i)'s reds: the dash read as a file (gpg -o - prints with no card); the old test (-o alone) — a cluster with o cards
  const DASHFILE = M.load(MATCH_REL, anchored(SSRC, "(gout === null || gout === '-')", '(gout === null)', 'gpg-dash'), 'gpg-dash');
  ok(DASHFILE.sshKeyNoticeOf('Bash', { command: 'gpg -o - --export-secret-keys 0A1B2C' }, H) === null, 'RED (r9867 (i): --output «-» read as a file): gpg -o - --export-secret-keys prints a private key with no card');
  const OLDOUT = M.load(MATCH_REL, anchored(SSRC, "if (!x.startsWith('--') && (m = /^-[a-zA-Z]*?o([\\s\\S]*)$/.exec(x)))", "if (x === '-o' && (m = /^-o([\\s\\S]*)$/.exec(x)))", 'gpg-cluster'), 'gpg-cluster');
  ok(OLDOUT.sshKeyNoticeOf('Bash', { command: 'gpg -ao key.asc --export-secret-keys 0A1B2C' }, H) !== null, 'RED (r9867 (i): only a bare -o read): a cluster writing the export to a file cards');
  const NOKUBERC = M.load(MATCH_REL, anchored(SSRC, '|as-uid|kuberc|', '|', 'kuberc'), 'kuberc');
  ok(NOKUBERC.sshKeyNoticeOf('Bash', { command: 'cd ~/.kube && kubectl --as-uid 1001 config view' }, H) !== null, 'RED (r9867 (iii): the as-uid option missing from the table): its value takes the subcommand\'s place and the kube line cards');
  // U3b's reds: the rows cut, the two printers cut, the three tools' own options cut
  const NOU3B = M.load(MATCH_REL, anchored(SSRC, /    \/\/ ── U3b, the rest of the table[\s\S]*?\n  \];\n/, '  ]; /* the plant: no U3b row */\n', 'no-u3b-rows'), 'no-u3b-rows');
  const u3bHit = ['cat ~/.netrc', 'cat ~/.git-credentials', 'cat ~/.npmrc', 'cat ~/.pypirc', 'cat ~/.gnupg/secring.gpg', 'cat ~/.cargo/credentials.toml', 'cat ~/.terraformrc'];
  ok(u3bHit.every((c) => NOU3B.sshKeyNoticeOf('Bash', { command: c }, H) === null), 'RED (U3b\'s seven rows cut): .netrc, git\'s store, ~/.npmrc, .pypirc, GnuPG, Cargo and Terraform are read with no card', u3bHit);
  const NOPRU3B = M.load(MATCH_REL, anchored(SSRC, "    if (name === 'git' && pair('credential', 'fill') >= 0) return { kind: 'git', file: 'git credential fill' };\n", '    /* the plant: no git printer */\n', 'no-git-print'), 'no-git-print');
  const NOGPGPR = M.load(MATCH_REL, anchored(SSRC, "      if (e) return { kind: 'gpg', file: 'gpg ' + e };\n", '      /* the plant: no gpg printer */\n', 'no-gpg-print'), 'no-gpg-print');
  ok(NOPRU3B.sshKeyNoticeOf('Bash', { command: 'git credential fill' }, H) === null && NOGPGPR.sshKeyNoticeOf('Bash', { command: 'gpg --armor --export-secret-keys 0A1B2C' }, H) === null, 'RED (U3b\'s printers cut): git credential fill and gpg --export-secret-keys print into the conversation with no card');
  ok(['curl --netrc-file ~/.netrc https://example.com/f', 'npm publish --userconfig ~/.npmrc', 'twine upload --config-file ~/.pypirc dist/*'].every((c) => NOCRED.sshKeyNoticeOf('Bash', { command: c }, H) !== null), 'RED (no credential option): curl --netrc-file, npm --userconfig and twine --config-file USING their file card');
}

console.log('§1d THE FALSE-HOLD BODY (r9522): ordinary command lines — the docs\' shell blocks, the suites\' Bash fixtures, the round\'s must lines — the notice holds NONE');
{
  const MB = require(path.join(REPO, MATCH_REL));
  const body = read('scripts/fixtures/sign-in-ordinary-lines.txt').split('\n').filter((l) => l && !l.startsWith('#'));
  const held = body.map((l) => (l.startsWith('PS: ') ? ['PowerShell', l.slice(4), 'C:\\Users\\userW'] : ['Bash', l, H])).map(([t, c, h]) => ({ t, c, n: MB.sshKeyNoticeOf(t, { command: c }, h, h === H ? '/home/u/proj' : null) })).filter((x) => x.n);
  ok(body.length >= 300 && held.length === 0, `${body.length} ordinary lines (the body the next change of the table is judged by): none is held`, held.slice(0, 5));
}

// ── a loopback hub that records the hook's posts ──
async function hub(answer) {
  const posts = [];
  const srv = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { posts.push({ url: req.url, auth: req.headers.authorization || null, body: b }); const a = typeof answer === 'function' ? answer(req, b) : answer; if (a === 'hang') return; res.writeHead(a && a.status ? a.status : 200, { 'content-type': 'application/json' }); res.end(typeof a === 'string' ? a : JSON.stringify(a && a.body !== undefined ? a.body : a)); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { posts, api: `http://127.0.0.1:${srv.address().port}`, close: () => new Promise((r) => srv.close(r)) };
}
const HOOK = path.join(REPO, 'data/bin/vibespace-hook.mjs');
function runHook(input, env, script = HOOK) {
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [script], { env: { PATH: process.env.PATH, HOME: H, ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, out, err }));
    c.stdin.end(JSON.stringify(input));
  });
}
const PRE = (tool, input) => ({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input, tool_use_id: 't1', cwd: '/tmp', session_id: 's1' });

console.log('§2 the hook: outside its house it sends nothing; every failure passes; a deny in the vendor\'s shape');
{
  const DENY = { decision: 'deny', reason: 'VibeSpace held this step (a stand-in reason).' };
  const h = await hub({ body: DENY });
  const call = PRE('Read', { file_path: '~/.ssh/id_rsa' });
  const outside = await runHook(call, {});   // no VIBESPACE_API / VIBESPACE_SESSION_TOKEN: a Claude Code VibeSpace did not start
  const skip = await runHook(call, { VIBESPACE_API: h.api, VIBESPACE_SESSION_TOKEN: 'vsst_x', VIBESPACE_SKIP_AGENT_HOOKS: '1' });
  ok(outside.code === 0 && outside.out === '' && skip.code === 0 && skip.out === '' && h.posts.length === 0, 'a Claude Code VibeSpace did not start (no conversation handle) and the skip switch: exit 0, nothing printed, NOTHING sent to the hub', { outside, skip, posts: h.posts.length });
  const miss = await runHook(PRE('Read', { file_path: '/tmp/notes.txt' }), { VIBESPACE_API: h.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' });
  ok(miss.code === 0 && miss.out === '' && h.posts.length === 0, 'a call that names no key: exit 0, nothing sent (the match runs in the hook)', { miss, posts: h.posts.length });
  // r9751 (3): what one start of the hook costs when the gate lets a call through that holds nothing — said, never judged
  const hookStarts = [];
  for (let k = 0; k < 5; k++) { const t0 = performance.now(); await runHook(PRE('Bash', { command: 'ls ~/.cargo/registry' }), { VIBESPACE_API: h.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }); hookStarts.push(performance.now() - t0); }
  console.log(`  · one start of the hook, measured on this machine: fastest ${Math.round(Math.min(...hookStarts))}, slowest ${Math.round(Math.max(...hookStarts))} (five starts; informational)`);
  const deny = await runHook(PRE('Bash', { command: `cat ~/.ssh/id_rsa # ${SECRET}` }), { VIBESPACE_API: h.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' });
  let printed = null; try { printed = JSON.parse(deny.out); } catch { }
  const post = h.posts[0] || {};
  let body = null; try { body = JSON.parse(post.body); } catch { }
  ok(deny.code === 0 && printed && printed.hookSpecificOutput && printed.hookSpecificOutput.hookEventName === 'PreToolUse' && printed.hookSpecificOutput.permissionDecision === 'deny' && printed.hookSpecificOutput.permissionDecisionReason === DENY.reason,
    'the hub\'s deny is printed in the vendor\'s shape (hookSpecificOutput.permissionDecision deny + its reason), exit 0', { deny, printed });
  ok(post.url === '/api/agent/sign-in-notice' && post.auth === 'Bearer vsst_x' && body && JSON.stringify(Object.keys(body).sort()) === JSON.stringify(['act', 'file', 'kind', 'tool']) && body.file === '~/.ssh/id_rsa' && body.act === 'name' && !post.body.includes(SECRET) && !post.body.includes('cat '),
    'the hook sends {tool, kind, file, act} ONLY — never the command\'s text: a secret planted in the command is in no post (a Bash command NAMES: act name)', { post });
  // r9522: the act «print» is CARRIED from the hook (a printing command's post) — RED: the hook's coercion changed back
  const hp = await hub({ body: { decision: 'pass' } });
  const pr = await runHook(PRE('Bash', { command: 'gh auth token' }), { VIBESPACE_API: hp.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' });
  let pb = null; try { pb = JSON.parse((hp.posts[0] || {}).body); } catch { }
  const HOOKSRC = read('data/bin/vibespace-hook.mjs');
  const OLDACT = M.write('data/bin/vibespace-hook.mjs', anchored(HOOKSRC, "act: n.act === 'read' || n.act === 'print' ? n.act : 'name' }", "act: n.act === 'read' ? 'read' : 'name' }", 'hook-act'), 'hook-act');
  const hp2 = await hub({ body: { decision: 'pass' } });
  await new Promise((resolve) => { const c = spawn(process.execPath, [OLDACT], { env: { PATH: process.env.PATH, HOME: H, VIBESPACE_API: hp2.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }, stdio: ['pipe', 'ignore', 'ignore'] }); c.on('close', resolve); c.stdin.end(JSON.stringify(PRE('Bash', { command: 'gh auth token' }))); });
  let pb2 = null; try { pb2 = JSON.parse((hp2.posts[0] || {}).body); } catch { }
  ok(pr.code === 0 && pb && pb.act === 'print' && pb.kind === 'gh' && pb.file === 'gh auth token' && pb2 && pb2.act === 'name', 'the hook carries the act «print» of a printing command to the hub (RED: its coercion changed back posts «name», which no card fits)', { pb, pb2 });
  await hp.close(); await hp2.close();
  // r9522: a matcher that THROWS passes the step and says so — one line on stderr, nothing posted
  const THROWS = M.write('data/bin/vibespace-hook.mjs', anchored(HOOKSRC, 'try { n = __sshNotice.sshKeyNoticeOf(', "try { n = (() => { throw new Error('planted'); })() || __sshNotice.sshKeyNoticeOf(", 'hook-throws'), 'hook-throws');
  const ht = await hub({ body: DENY });
  const tr = await new Promise((resolve) => { let err = ''; const c = spawn(process.execPath, [THROWS], { env: { PATH: process.env.PATH, HOME: H, VIBESPACE_API: ht.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }, stdio: ['pipe', 'pipe', 'pipe'] }); c.stderr.on('data', (d) => { err += d; }); c.on('close', (code) => resolve({ code, err })); c.stdin.end(JSON.stringify(call)); });
  ok(tr.code === 0 && /vibespace-hook: the sign-in notice could not judge this call — the step passes \(planted\)/.test(tr.err) && ht.posts.length === 0, 'a throwing matcher: exit 0, ONE line on stderr says so, nothing posted', tr);
  await ht.close();
  await h.close();
  const down = await runHook(call, { VIBESPACE_API: 'http://127.0.0.1:9', VIBESPACE_SESSION_TOKEN: 'vsst_x' });
  const bad = await hub('{not json'); const badR = await runHook(call, { VIBESPACE_API: bad.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }); await bad.close();
  const e500 = await hub({ status: 500, body: DENY }); const e500R = await runHook(call, { VIBESPACE_API: e500.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }); await e500.close();
  const e401 = await hub({ status: 401, body: { error: 'unknown session token', code: 'unauthorized' } }); const e401R = await runHook(call, { VIBESPACE_API: e401.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }); await e401.close();
  ok([down, badR, e500R, e401R].every((r) => r.code === 0 && r.out === ''), 'the hub down, a bad answer, an HTTP error, the door\'s 401 for a stranger ⇒ exit 0 and nothing printed: the step PASSES (never fails closed, never exit 2)', { down: down.code, bad: badR.code, e500: e500R.code, e401: e401R.code });
  // row B-5d2f: a helper's own prompt (Codex runs the hook for it, with the window's token, the conversation's id and agent_id) asks for nothing that waits; its tool calls are judged as the conversation's are
  const HELPER = { agent_id: 'h-1', agent_type: 'worker' }, NOHELPER = M.write('data/bin/vibespace-hook.mjs', anchored(HOOKSRC, '    if (input.agent_id) return process.exit(0);\n', '', 'hook-helper'), 'hook-helper');
  const asks = async (extra, script = HOOK) => { const g = await hub({ success: true, context: 'what waits', delivery: 'dl_1' }), out = []; for (const ev of ['SessionStart', 'UserPromptSubmit', 'Stop']) out.push(await runHook({ hook_event_name: ev, session_id: 'conv-0001', prompt: 'p', ...extra }, { VIBESPACE_API: g.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }, script)); await g.close(); return { urls: g.posts.map((p) => p.url.replace('/api/agent/', '')), said: out.filter((r) => r.out).length, ends: out.map((r) => r.code + r.err).join() }; };
  const mine = await asks({}), helpers = await asks(HELPER), chosen = await asks({ agent_type: 'reviewer' }), old = await asks(HELPER, NOHELPER), ALL = ['task-context', 'prompt-context/carried', 'prompt-context', 'prompt-context/carried', 'stop-check'];
  ok(JSON.stringify(mine) === JSON.stringify({ urls: ALL, said: 2, ends: '0,0,0' }) && JSON.stringify(chosen) === JSON.stringify(mine) && JSON.stringify(helpers) === JSON.stringify({ urls: [], said: 0, ends: '0,0,0' }) && JSON.stringify(old) === JSON.stringify(mine),
    'a helper\'s prompt asks the hub for nothing; the conversation\'s own calls ask as before, one started as a chosen agent too (RED: without the line the helper is handed what waits, and says that it was carried)', { mine, helpers, chosen, old });
  const hk = await hub({ body: DENY }); await runHook({ ...call, ...HELPER }, { VIBESPACE_API: hk.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }); await hk.close();
  ok(hk.posts.length === 1 && hk.posts[0].url === '/api/agent/sign-in-notice', 'a helper that opens a private key is asked about as before', hk.posts);
  // the generator's template carries the same branch, and the matcher's FILE TEXT (never Function.toString)
  const GEN = read('src/server/agent-tool-generators.js'), TRACKED = read('data/bin/vibespace-hook.mjs'), MOD = read(MATCH_REL);
  const tail = (t) => { const i = t.indexOf('\nreturn module.exports; })();\nasync function preTool('); const j = t.indexOf('\n}\n', i + 10); return i < 0 ? null : t.slice(i, j); };
  ok(TRACKED.includes(MOD) && GEN.includes("fs.readFileSync(path.join(__dirname, '..', 'ssh-key-notice.js'), 'utf8')") && GEN.includes('${SSH_NOTICE_TEXT}') && tail(GEN) && tail(GEN) === tail(TRACKED) && TRACKED.includes("    if (event === 'PreToolUse') return preTool(input, api, token);") && GEN.includes("    if (event === 'PreToolUse') return preTool(input, api, token);"),
    'the tracked hook and the generator\'s template carry the same PreToolUse branch; the hook embeds the matcher\'s FILE TEXT verbatim');
}

console.log('§3 the prefilter: node only on «.ssh», the gate always exits 0; idempotent; stripped with our entries');
{
  const HC = require(path.join(REPO, 'src/harness-config.js'));
  const d = scratchDir('sin-prefilter'); roots.push(d);
  const stub = path.join(d, 'vibespace-hook.mjs');   // the hook's name (our marker) — a stand-in that marks it ran and exits 2
  fs.writeFileSync(stub, `import fs from 'node:fs'; fs.writeFileSync(${JSON.stringify(path.join(d, 'ran'))}, '1'); process.exit(2);\n`);
  const root = {};
  const hookCmd = `${JSON.stringify(process.execPath)} ${stub}`;
  const E = [{ event: 'PreToolUse', matcher: 'Read|Edit|Write|MultiEdit|NotebookRead|NotebookEdit|Glob|Grep|Bash', prefilter: '.ssh' }];
  const first = HC.registerMatchedHookEntries(root, E, hookCmd), again = HC.registerMatchedHookEntries(root, E, hookCmd);
  const group = (root.hooks.PreToolUse || [])[0] || {}, cmd = group.hooks && group.hooks[0] && group.hooks[0].command;
  ok(first === true && again === false && root.hooks.PreToolUse.length === 1 && group.matcher === E[0].matcher && /^\/bin\/sh -c '/.test(cmd || '') && cmd.includes(HC.HOOK_MARKER), 'one group with its matcher, a shell gate naming our hook (the marker); a second registration changes nothing', { root });
  const run = (input) => { try { fs.rmSync(path.join(d, 'ran'), { force: true }); } catch { } const r = spawnSync('/bin/sh', ['-c', cmd], { input, encoding: 'utf8' }); return { code: r.status, ran: fs.existsSync(path.join(d, 'ran')) }; };
  const quiet = run(JSON.stringify(PRE('Read', { file_path: '/tmp/x' }))), loud = run(JSON.stringify(PRE('Read', { file_path: '~/.ssh/id_rsa' })));
  ok(quiet.code === 0 && quiet.ran === false && loud.code === 0 && loud.ran === true, 'node starts only when the call names «.ssh»; the gate exits 0 even when the hook it runs exits 2 (the vendor reads exit 2 as a block)', { quiet, loud });
  root.hooks.PreToolUse.push({ matcher: 'Bash', hooks: [{ type: 'command', command: 'another-tool' }] });
  const stripped = HC.stripHookEntries(root);
  ok(stripped === true && root.hooks.PreToolUse.length === 1 && root.hooks.PreToolUse[0].hooks[0].command === 'another-tool', 'our PreToolUse group is stripped with our other entries; another tool\'s entry is untouched');
  const own = { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'my-own-guard --strict' }] }] } }, ownWas = JSON.stringify(own.hooks.PreToolUse[0]);
  HC.registerMatchedHookEntries(own, E, hookCmd);
  ok(own.hooks.PreToolUse.length === 2 && JSON.stringify(own.hooks.PreToolUse[0]) === ownWas && own.hooks.PreToolUse[1].matcher === E[0].matcher, 'a person\'s own PreToolUse group registered before ours keeps its place and its words; ours is added after it', own.hooks.PreToolUse);
  // U3a (主开发 r9458 (2)): THE GATE's LIST — the descriptor's own words, joined by «|»: path fragments and printing verbs, never a tool's bare name
  const shq = (x) => "'" + String(x).replace(/'/g, "'\\''") + "'";
  const today = '/bin/sh -c ' + shq('in=$(cat); case "$in" in *.ssh*) printf %s "$in" | ' + hookCmd + ';; esac; exit 0');
  ok(cmd === today, 'one word gives the command byte for byte as before (the release\'s gate)', { cmd });
  const CLD = require(path.join(REPO, 'src/harnesses/claude.js')), LH = CLD.inject.localHooks;
  const words = String(LH[0].prefilter).split('|');
  const BARE = ['aws', 'gcloud', 'az', 'kubectl', 'docker', 'podman', 'gh', 'ssh', 'git', 'curl', 'npm', 'gpg', 'scp', 'rsync'];
  ok(words.length >= 20 && words.includes('.ssh') && words.every((w) => !BARE.includes(w.toLowerCase()) && w.length >= 4), `the gate's ${words.length} words are path fragments and printing verbs — never a tool's bare name`, words);
  const rootL = {};
  HC.registerMatchedHookEntries(rootL, LH, hookCmd);
  const cmdL = rootL.hooks.PreToolUse[0].hooks[0].command;
  const runL = (input) => { try { fs.rmSync(path.join(d, 'ran'), { force: true }); } catch { } const r = spawnSync('/bin/sh', ['-c', cmdL], { input, encoding: 'utf8' }); return { code: r.status, ran: fs.existsSync(path.join(d, 'ran')) }; };
  const opens = [PRE('Read', { file_path: '/home/u/.aws/credentials' }), PRE('Bash', { command: 'gcloud auth print-access-token' }), PRE('Bash', { command: 'gh auth token' }), PRE('Bash', { command: 'cat ~/.kube/config' }), PRE('Read', { file_path: 'C:\\Users\\userW\\.ssh\\id_rsa' })].map((x) => runL(JSON.stringify(x)));
  const shut = [PRE('Bash', { command: 'ls -la' }), PRE('Bash', { command: 'npm test' }), PRE('Bash', { command: 'git status' }), PRE('Read', { file_path: '/repo/src/index.js' })].map((x) => runL(JSON.stringify(x)));
  ok(opens.every((r) => r.code === 0 && r.ran) && shut.every((r) => r.code === 0 && !r.ran), 'the listed gate starts node on a store\'s call (a cloud file, a printing verb, «auth token» with its blank, the cluster config, a Windows key path) and on no ordinary call; it exits 0 either way', { opens, shut });
  // a person's settings file: our group's command written IN PLACE, ONCE (from the release's one-word gate)
  const rootO = {}; HC.registerMatchedHookEntries(rootO, E, hookCmd);
  const once = HC.registerMatchedHookEntries(rootO, LH, hookCmd), twice = HC.registerMatchedHookEntries(rootO, LH, hookCmd);
  ok(once === true && twice === false && rootO.hooks.PreToolUse.length === 1 && rootO.hooks.PreToolUse[0].hooks[0].command === cmdL, 'a settings file holding the release\'s gate is written in place ONCE (one group, the new command), then nothing changes', rootO);
  const HSRC = read('src/harness-config.js');
  const ONEWORD = M.load('src/harness-config.js', anchored(HSRC, "String(e.prefilter).split('|').map((x) => x.replace(/[^A-Za-z0-9._ -]/g, '')).filter(Boolean).flatMap((x) => (x.includes(' ') ? [x.replace(/ /g, '?'), x.replace(/ /g, '??')] : [x]))", "[String(e.prefilter).replace(/[^A-Za-z0-9._-]/g, '')].filter(Boolean) /* the plant: the release's one word */", 'gate-one-word'), 'gate-one-word');
  const rootR = {}; ONEWORD.registerMatchedHookEntries(rootR, LH, hookCmd);
  const cmdR = rootR.hooks.PreToolUse[0].hooks[0].command;
  const rR = (() => { try { fs.rmSync(path.join(d, 'ran'), { force: true }); } catch { } spawnSync('/bin/sh', ['-c', cmdR], { input: JSON.stringify(PRE('Read', { file_path: '/home/u/.aws/credentials' })), encoding: 'utf8' }); return fs.existsSync(path.join(d, 'ran')); })();
  ok(rR === false, 'RED (the release\'s one-word gate read over the list): an AWS credential read never starts node');
  // B-1bdf (主开发 r12253 item 22 (2) / r12259): A BLANK MATCHES BOTH FORMS — the word «git credentials» starts node on a POSIX path
  // («/» one character) AND on a Windows one (its backslash escaped in the hook's JSON input: two characters). RED: the blank as «?» alone
  const gitWin = PRE('Read', { file_path: 'C:\\Users\\userW\\.config\\git\\credentials' }), gitPosix = PRE('Read', { file_path: '/home/u/.config/git/credentials' });
  const winIn = JSON.stringify(gitWin);
  const both = { win: runL(winIn), posix: runL(JSON.stringify(gitPosix)), escaped: winIn.includes('git\\\\credentials') };
  ok(both.escaped && both.win.code === 0 && both.win.ran && both.posix.code === 0 && both.posix.ran, 'B-1bdf (r12253 22 (2)): «git credentials» starts node on a Windows path (its backslash escaped, two characters, in the hook\'s input) and on a POSIX one; the gate exits 0', both);
  const ONEQ = M.load('src/harness-config.js', anchored(HSRC, ".flatMap((x) => (x.includes(' ') ? [x.replace(/ /g, '?'), x.replace(/ /g, '??')] : [x]))", ".map((x) => x.replace(/ /g, '?'))", 'gate-one-char-blank'), 'gate-one-char-blank');
  const rootQ = {}; ONEQ.registerMatchedHookEntries(rootQ, LH, hookCmd);
  const cmdQ = rootQ.hooks.PreToolUse[0].hooks[0].command;
  const rQ = (() => { try { fs.rmSync(path.join(d, 'ran'), { force: true }); } catch { } spawnSync('/bin/sh', ['-c', cmdQ], { input: winIn, encoding: 'utf8' }); return fs.existsSync(path.join(d, 'ran')); })();
  ok(rQ === false, 'RED (B-1bdf 22 (2)): the blank as «?» alone (the tip\'s form, in a copy) — a git credentials read through a Windows path never starts node');
}

console.log('§4 the plan (unit 2a): EVERY machine\'s plan carries the PreToolUse entry — this one\'s and the one a paired machine is sent; the register\'s embedded default none');
{
  const SYNCM = require(path.join(REPO, 'src/server/harness-config-sync.js'));
  const { buildConfigPlan } = require(path.join(REPO, 'src/harness-settings.js'));
  const HCm = require(path.join(REPO, 'src/harness-config.js'));
  const harnesses = require(path.join(REPO, 'src/harnesses'));
  const SIN = require(path.join(REPO, ENGINE_REL));
  const localOf = (plan) => ((plan && plan.files) || []).flatMap((f) => (f.hooks && f.hooks.local) || []);
  const hasEntry = (plan) => localOf(plan).some((e) => e.event === 'PreToolUse' && String(e.prefilter || '').split('|').includes('.ssh'));   // U3a: the gate's list holds «.ssh»
  const plansOf = (mod) => { const sync = mod.create({ serverSetting: () => undefined, harnesses, log: () => { }, warn: () => { } }); return { mine: sync.cliConfigPlan(), paired: HCm.decodePlan(sync.cliConfigPlanB64()), b64: sync.cliConfigPlanB64() }; };
  const P = plansOf(SYNCM), helperDefault = buildConfigPlan(SYNCM.configPlanSpecs(harnesses.list(), { hooksOnly: true }));
  ok(hasEntry(P.mine) && hasEntry(P.paired) && localOf(helperDefault).length === 0,
    'THIS machine\'s plan AND the plan a paired machine is sent at each start (cliConfigPlanB64: the dial road\'s run-cmd, the ssh road\'s ship, the host\'s Install) carry the PreToolUse entry; the register\'s embedded default carries none', { mine: localOf(P.mine), paired: localOf(P.paired) });
  const SYNC = read('src/server/harness-config-sync.js');
  ok(!/thisMachine/.test(SYNC) && /function planFor\([^)]*\) \{\n {4}const plan = cliConfigPlan\(\{ here: true \}\);/.test(SYNC) && /function cliConfigPlan\(\{ hooksOnly = false, localHooks = true, here = false \} = \{\}\) \{/.test(SYNC), 'one plan for every machine: planFor and cliConfigPlanB64 both read cliConfigPlan, whose default carries the local hooks (`here`: the hub\'s own, with the one entry whose other end runs on it alone)');
  // the paired plan run THROUGH THE REAL REGISTER (data/bin/vibespace-hook-register.mjs, its plan in VIBESPACE_CLI_CONFIG as both roads
  // hand it, a stand-in home): our group lands, and its stdout — the CFG| rows AND the LOCALHOOKS line (r9243 (2)) — reads «on»
  const REG = path.join(REPO, 'data/bin/vibespace-hook-register.mjs');
  const register = (name, b64) => {
    const h = scratchDir(name); roots.push(h);
    fs.mkdirSync(path.join(h, '.claude'), { recursive: true }); fs.writeFileSync(path.join(h, '.claude', 'settings.json'), '{}');
    const r = spawnSync(process.execPath, [REG], { env: { PATH: process.env.PATH || '/usr/bin:/bin', HOME: h, ...(b64 ? { VIBESPACE_CLI_CONFIG: b64 } : {}) }, encoding: 'utf8', timeout: 20000 });
    let w = {}; try { w = JSON.parse(fs.readFileSync(path.join(h, '.claude', 'settings.json'), 'utf8')); } catch { w = {}; }
    const g = ((w.hooks || {}).PreToolUse || []).find((x) => x && Array.isArray(x.hooks) && x.hooks.some((y) => String((y && y.command) || '').includes('vibespace-hook.mjs')));
    return { out: String(r.stdout || ''), code: r.status, group: g };
  };
  const shipped = register('sin-paired-home', P.b64), group = shipped.group;
  ok(shipped.code === 0 && !!group && /Bash/.test(group.matcher || '') && /^LOCALHOOKS\|claude\|(applied|unchanged)\|PreToolUse$/m.test(shipped.out) && SIN.thereOf(shipped.out).on === true,
    'the paired plan through the REAL register (its plan in VIBESPACE_CLI_CONFIG, as both roads hand it): our PreToolUse group stands in that home, and its stdout — the hooks row AND the LOCALHOOKS line naming PreToolUse — reads «on»', { code: shipped.code, out: shipped.out.slice(0, 400) });
  // r9243 (2): A PLAN THE MACHINE COULD NOT READ — the register applies its embedded DEFAULT_PLAN, still prints hooks=applied and lands
  // NO PreToolUse entry: «Not on there», never «on»
  const fallback = register('sin-paired-default', null), there0 = SIN.thereOf(fallback.out);
  const fbRows = HCm.parseReceiptLines(fallback.out).filter((r) => r.harness === 'claude' && r.key === 'hooks');
  ok(fallback.code === 0 && !fallback.group && fbRows.length === 1 && /^(applied|unchanged)$/.test(fbRows[0].state) && !/LOCALHOOKS/.test(fallback.out) && there0.on === false && /without the notice's hook/.test(there0.why),
    'r9243 (2): a register that ran its own DEFAULT_PLAN prints hooks=applied with NO LOCALHOOKS line, and no PreToolUse group lands — read «Not on there» with its words, never «on»', { rows: fbRows, there: there0 });
  const ESRC = read(ENGINE_REL);
  const ROWWORD = M.load(ENGINE_REL, anchored(ESRC, '    return named ? { on: true, why: null } :', '    return true ? { on: true, why: null } : /* the plant: the row\'s word alone */', 'row-word-alone'), 'row-word-alone');
  ok(ROWWORD.thereOf(fallback.out).on === true, 'RED (a copy that reads the hooks row\'s word alone, unit 2a\'s first form): the default-plan receipt reads «on» — the leg above fails on it');
  // a file the register refuses (not JSON), no receipt at all, the helper's own crash: «off», each by its words — never «on»
  const bad = scratchDir('sin-paired-bad'); roots.push(bad);
  fs.mkdirSync(path.join(bad, '.claude'), { recursive: true }); fs.writeFileSync(path.join(bad, '.claude', 'settings.json'), '{ not json');
  const refused = HCm.applyConfigPlan(P.paired, { home: bad, hookCmd: 'x' });
  const r1 = SIN.landedOf(refused.receipts), r2 = SIN.thereOf(''), r3 = SIN.thereOf('CFG|*|*|error|' + encodeURIComponent(JSON.stringify('boom')) + '\n');
  ok(r1.on === false && /not valid JSON|not touching/.test(r1.why) && r2.on === false && /no receipt/.test(r2.why) && r3.on === false && r3.why === 'boom',
    'a settings file the register refuses, a run that printed no receipt, the helper\'s own crash: each «off» with its words — never «on» without the receipt', { r1, r2, r3 });
  // r9243 (1): THE REGISTER's OWN BOUND — one that never answers is «off» by its bound's words, within it; one that fails by its failure's
  // the bound's timer is unref'd (in the hub the loop lives on): this suite holds its own loop alive while it waits on one
  const keepAlive = setInterval(() => { }, 1000);
  const never = await SIN.registerBounded(() => new Promise(() => { }), 80);
  const thrown = await SIN.registerBounded(() => Promise.reject(Object.assign(new Error('x'), { code: 'ETIMEDOUT' })), 5000);
  const answered = await SIN.registerBounded(() => Promise.resolve({ stdout: shipped.out }), 5000);
  ok(never.on === false && /did not answer within 0\.1 s/.test(never.why) && thrown.on === false && /ETIMEDOUT/.test(thrown.why) && answered.on === true,
    'r9243 (1): a register that NEVER answers is «Not on there» by its own bound\'s words (0.1 s here); one that fails by its failure; one that answers by its receipt', { never, thrown, answered });
  const UNBOUND = M.load(ENGINE_REL, anchored(ESRC, '  return Promise.race([done, late]).finally(() => clearTimeout(timer));', '  return done.finally(() => clearTimeout(timer)); /* the plant: no bound */', 'no-bound'), 'no-bound');
  const settled = await Promise.race([UNBOUND.registerBounded(() => new Promise(() => { }), 80).then(() => 'settled'), new Promise((r) => setTimeout(() => r('still waiting'), 600))]);
  clearInterval(keepAlive);
  ok(settled === 'still waiting', 'RED (a copy with no bound): a register that never answers holds the start for ever — the leg above fails on it', settled);
  // r9243 (6) + (1) + (4): THE TWO ROADS' WIRING — each keeps the register's receipt on the session through the BOUNDED run; the ssh ship
  // carries no register and the token's assign follows the register's own call (it waits on nothing the register does); Integration OFF
  // is «Not on there» on both, at the spawn
  const DIAL = read('src/spawn/dial.js'), SSHR = read('src/spawn/ssh.js');
  const dialWired = (x) => /session\._noticeThere = await require\('\.\.\/server\/sign-in-notice\.js'\)\.registerBounded\(\(\) => dm\.runCmd\('sh', \['-c',/.test(x);
  const shipLine = (x) => x.split('\n').find((l) => l.includes('tar -x -C "$HOME/.vibespace/bin"; chmod')) || '';
  const sshWired = (x) => !!shipLine(x) && !shipLine(x).includes('hook-register') && /session\._noticeThere = registerHere\n\s*\? await require\('\.\.\/server\/sign-in-notice\.js'\)\.registerBounded\(\(\) => execFileAsync\('ssh', \[\.\.\.hosts\.sshArgs\(h2, \{ multiplex: true \}\), '--', REMOTE_PRELUDE \+ nodeFinder\(\) \+ `\[ -n "\$VS_NODE" \] && VIBESPACE_CLI_CONFIG=/.test(x)
    && x.indexOf('registerBounded(() => execFileAsync') > -1 && x.indexOf('registerBounded(() => execFileAsync') < x.indexOf('tokenAssign = tokenAssignOf(tokName);');   // the chain's (ii-c) helper spells the landed assignment
  const offSaid = (x) => x.includes("if (!integrationOn) session._noticeThere = { on: false, why: require('../server/sign-in-notice.js').INTEGRATION_OFF_WHY };");
  ok(dialWired(DIAL) && sshWired(SSHR) && offSaid(DIAL) && offSaid(SSHR), 'the two roads\' wiring: the dial road\'s run-cmd and the ssh road\'s own call keep the register\'s receipt through registerBounded; the ssh ship carries no register and the token\'s assign follows the register\'s call; Integration OFF is «Not on there» on both roads, at the spawn');
  const cutOut = (x, w) => x.split(w).join('/* cut */');
  ok(!dialWired(cutOut(DIAL, 'session._noticeThere = await require(')) && !sshWired(cutOut(SSHR, "? await require('../server/sign-in-notice.js').registerBounded(")) && !offSaid(cutOut(DIAL, 'if (!integrationOn) session._noticeThere')) && !offSaid(cutOut(SSHR, 'if (!integrationOn) session._noticeThere')) && !sshWired(SSHR.split("|| true'],").join("|| true; vibespace-hook-register.mjs'],")),
    'RED (each road\'s receipt line cut, the Integration OFF line cut, or the register back in the ship): the leg above names each');
  // r9243 (6): THE MACHINE's NAME — never its address. An ssh row with no name of its own takes its host (src/hosts.js add: `name || host`),
  // a dial row its device id: no name, and the card says «a paired machine»
  ok(SIN.machineNameOf({ name: 'build-box', host: '10.0.0.5' }) === 'build-box' && SIN.machineNameOf({ name: '10.0.0.5', host: '10.0.0.5' }) === null && SIN.machineNameOf({ name: 'gpu.lab.example', host: 'gpu.lab.example' }) === null && SIN.machineNameOf({ name: 'dev7f3a', transport: 'dial', deviceId: 'dev7f3a' }) === null && SIN.machineNameOf({ name: '  ' }) === null && SIN.machineNameOf(null) === null,
    'r9243 (6): a hosts row with no name of its own — an ssh row named by its address (the store\'s `name || host`), a dial row by its device id — gives NO name: the card says «a paired machine», never the address');
  const WIRE = read('src/server/mounts-plugins-wiring.js');
  ok(/machineOf: \(s\) => require\('\.\/sign-in-notice\.js'\)\.machineNameOf\(vaultHostOf\(s && s\.host\)/.test(WIRE), 'the wiring\'s machineOf is the hosts row read through machineNameOf — never the raw name');
  const NAMEALL = M.load(ENGINE_REL, anchored(ESRC, "  if (!n || n === String(h.host == null ? '' : h.host).trim()", "  if (!n || false && n === String(h.host == null ? '' : h.host).trim()", 'name-is-address'), 'name-is-address');
  ok(NAMEALL.machineNameOf({ name: '10.0.0.5', host: '10.0.0.5' }) === '10.0.0.5', 'RED (a copy that says the row\'s name as it stands): the address is said — the leg above fails on it');
  // the hook's SIGN-IN rides only the road it rides today: its env (VIBESPACE_SESSION_TOKEN) into a Bearer header — never the
  // registered command, never the plan (主开发 r9179 (5))
  const cmd = group ? group.hooks.find((h) => String(h.command || '').includes('vibespace-hook.mjs')).command : '';
  const HOOK = read('data/bin/vibespace-hook.mjs'), GEN = read('src/server/agent-tool-generators.js');
  const carries = (x) => /vsst_|SESSION_TOKEN|Bearer/.test(x);
  ok(!carries(cmd) && !carries(Buffer.from(P.b64, 'base64').toString('utf8')) && HOOK.includes("const token = process.env.VIBESPACE_SESSION_TOKEN;") && HOOK.includes("headers: { ...(await whose(input)), Authorization: 'Bearer ' + token, 'content-type': 'application/json' }") && GEN.includes("headers: { ...(await whose(input)), Authorization: 'Bearer ' + token, 'content-type': 'application/json' }"),
    'the hook\'s sign-in rides its env into the Authorization header only — the registered command and the plan a machine is sent carry no token', { cmd });
  ok(carries('"/usr/bin/node" hook.mjs vsst_' + 'b'.repeat(8)), 'RED (a planted command carrying the token): the leg names it');
  // RED: unit 1's paired plan (the machine plan without the local hooks) — the paired machine is sent no PreToolUse entry
  const OLD = M.load('src/server/harness-config-sync.js', anchored(SYNC, '  function cliConfigPlan({ hooksOnly = false, localHooks = true, here = false } = {}) {', '  function cliConfigPlan({ hooksOnly = false, localHooks = false, here = false } = {}) {', 'paired-none'), 'paired-none');
  ok(!hasEntry(plansOf(OLD).paired), 'RED (unit 1\'s paired plan — no local hooks in the plan a paired machine is sent): the leg above fails on it');
}

console.log('§5 the engine: one card a conversation × kind; once (its card\'s time) / always (the one spelling; taken back) / deny; a restart\'s lost card settled');
const todos = () => { const items = new Map(); let n = 0; return { items, add(key, it) { const id = 't' + (++n); items.set(id, { id, key, sessionKey: key, status: 'open', ...it }); return { id }; }, get(id) { return items.get(id) || null; }, setStatus(id, st, by) { const it = items.get(id); if (it) { it.status = st; it.resolvedBy = by; } }, openItems() { return [...items.values()].filter((i) => i.status === 'open'); } }; };
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
// callers in the grant model's ONE spelling (the bare conversation id + its webui key), the For-you item's own key beside it
const who = (c, w, name) => ({ conversationKey: c, conversationKeys: [c, `webui:${w}`], sessionKey: `claude:${c}`, name });
const A = who('conv-a', 'w1', 'agent A'), B = who('conv-b', 'w2', 'agent B'), CALL = { tool: 'Read', kind: 'ssh', file: '~/.ssh/id_rsa', act: 'read' };
{
  const EN = require(path.join(REPO, ENGINE_REL));
  let t = 1000; const lines = [];
  const T = todos(), G = GS.create({ memory: true });
  const e = EN.create({ userTodos: T, grants: () => G, now: () => t, log: (l) => lines.push(String(l)) });
  const v1 = e.verdict(A, CALL), v2 = e.verdict(A, { ...CALL, tool: 'Bash', act: 'name' });
  const items = [...T.items.values()], it = items[0] || {};
  ok(v1.decision === 'deny' && /notice ssh-/.test(v1.reason) && /it reads ~\/\.ssh\/id_rsa/.test(v1.reason) && v2.decision === 'deny' && /it names ~\/\.ssh\/id_rsa/.test(v2.reason) && /cannot tell whether/.test(v2.reason) && items.length === 1 && it.key === A.sessionKey && it.action && it.action.type === 'sign-in-ask' && it.i18n && it.i18n.text.key === '{who} tried to read an SSH key — {file}' && e._open()[0].count === 2,
    'the first try is DENIED and files ONE card in the conversation; a second try joins it (counted, no second card); the words say «reads» for a Read, «names» for a command (the hub cannot know)', { v1, v2, items: items.length, open: e._open() });
  const askA = it.action.askId;
  ok(e.answer(askA, 'once').ok && T.items.get(it.id).resolvedBy === 'allowed' && e.verdict(B, CALL).decision === 'deny' && e.verdict(A, CALL).decision === 'pass' && e.verdict(A, CALL).decision === 'deny', 'ALLOW ONCE: the NEXT try passes, once (another conversation cannot spend it); the one after asks again');
  // (b) an Allow once never spent ends with its card's own time
  const askA1 = [...T.items.values()].filter((x) => x.status === 'open' && x.key === A.sessionKey)[0].action.askId;
  e.answer(askA1, 'once'); t += EN.CARD_TTL_MS + 1;
  ok(e.verdict(A, CALL).decision === 'deny', 'an Allow once never spent ENDS with its card\'s own time — a try a day later is asked again');
  const askA2 = [...T.items.values()].filter((x) => x.status === 'open' && x.key === A.sessionKey)[0].action.askId;
  const askB0 = [...T.items.values()].filter((x) => x.status === 'open' && x.key === B.sessionKey)[0].action.askId;
  ok(e.answer(askA2, 'always').ok && e.verdict(A, CALL).decision === 'pass' && e.verdict(B, CALL).decision === 'deny', 'ALWAYS: a grants row — this conversation passes; another conversation is still asked');
  const row = G.whoMayUse(EN.DOOR, 'ssh');
  ok(JSON.stringify(row.to) === JSON.stringify([{ kind: 'conversation', key: 'conv-a' }]), 'ALWAYS is written in the grant model\'s ONE spelling of a conversation (the bare id — never «claude:<id>»)', row);
  ok(e.verdict({ ...A, conversationKey: 'webui:w1' }, CALL).decision === 'pass', '…and judged with every key the conversation answers to (its webui key reaches the same row)');
  ok(e.answer(askB0, 'always').ok && e.verdict(A, CALL).decision === 'pass' && e.verdict(B, CALL).decision === 'pass', 'a second conversation\'s Always JOINS the row — the first one\'s stays');
  // TAKE BACK (MUST 2): the removal ends the pass at the next call; the other conversation's Always stays
  const rv = e.revoke('ssh', A.conversationKeys, { by: 'owner' });
  ok(rv.ok && rv.removed === 1 && e.verdict(A, CALL).decision === 'deny' && e.verdict(B, CALL).decision === 'pass' && JSON.stringify(G.whoMayUse(EN.DOOR, 'ssh').to) === JSON.stringify([{ kind: 'conversation', key: 'conv-b' }]), 'TAKE BACK: the conversation leaves the row through the store\'s one writer — its NEXT key read is asked again; the other conversation\'s Always stays', rv);
  ok(e.revoke('nope', A.conversationKeys).code === 'kind_unknown' && e.revoke('ssh', []).code === 'conversation_unknown' && e.revoke('ssh', ['conv-zzz']).removed === 0, 'a take back of an unknown kind or no conversation is refused by name; one that names no row removes nothing');
  const C = who('conv-c', 'w3', 'agent C');
  e.verdict(C, CALL); const askC = [...T.items.values()].filter((x) => x.status === 'open' && x.key === C.sessionKey)[0].action.askId;
  const n0 = T.items.size;
  ok(e.answer(askC, 'deny').ok && /your user said no/.test(e.verdict(C, CALL).reason) && T.items.size === n0, 'DENY: the next try is refused with «your user said no», no new card');
  t += EN.SAID_NO_MS + 1;
  ok(e.verdict(C, CALL).decision === 'deny' && T.items.size === n0 + 1, 'past the hour the conversation is asked again (a new card)');
  const nl = lines.length;
  ok(e.verdict(A, { ...CALL, kind: 'aws\u001b[2J' }).decision === 'pass' && e.verdict(null, CALL).decision === 'pass', 'an unknown kind, no caller ⇒ PASS (a paired machine\'s conversation is judged: §5b)');
  ok(lines.slice(nl).some((l) => /an unknown kind was asked/.test(l)) && !lines.slice(nl).some((l) => l.includes('\u001b')), '(e) an unknown kind is LOGGED — without its word (a control character never reaches the journal)', lines.slice(nl));
  ok(e.answer('nope', 'once').code === 'ask_unknown' && e.answer(askC, 'maybe').code === 'ask_unknown', 'an unknown or settled ask is refused by name');
  // (c) after a restart: an open card of a lost ask is SETTLED with its own words — at create, at its press, before a new card
  const T3 = todos(), G3 = GS.create({ memory: true });
  EN.create({ userTodos: T3, grants: () => G3, now: () => 1 }).verdict(A, CALL);
  const lost = [...T3.items.values()][0];
  EN.create({ userTodos: T3, grants: () => G3, now: () => 2 });   // the hub restarts
  ok(lost.status === 'done' && lost.resolvedBy === 'restarted', '(c) a restart: the open card of the ask the old hub held is settled at create, end «restarted» (its own words), never left to say «that request is gone»', lost);
  const e4 = EN.create({ userTodos: T3, grants: () => G3, now: () => 3 });
  T3.add(A.sessionKey, { action: { type: 'sign-in-ask', askId: 'lost-1', kind: 'ssh' } });
  const pressed = e4.answer('lost-1', 'once');
  T3.add(A.sessionKey, { action: { type: 'sign-in-ask', askId: 'lost-2', kind: 'ssh' } });
  e4.verdict(A, CALL);
  const openA = [...T3.items.values()].filter((x) => x.status === 'open' && x.key === A.sessionKey);
  ok(pressed.code === 'ask_restarted' && [...T3.items.values()].find((x) => x.action && x.action.askId === 'lost-1').resolvedBy === 'restarted' && openA.length === 1 && openA[0].action.askId !== 'lost-2', '…a press of such a card is answered «restarted» and settles it; a new try settles the lost card of its conversation × kind before filing — never a second card beside it', { pressed, openA });
  // r7031 (3): an «Always» is written under the conversation's LASTING id — at the answer (the wiring's keyNow), or re-keyed at its
  // next call when it was stored under a webui key before the conversation had its id: so it is drawn and taken back after it ends
  const G7 = GS.create({ memory: true }), T7 = todos(), e7 = EN.create({ userTodos: T7, grants: () => G7, now: () => 5, keyNow: (k) => (k === 'webui:w8' ? 'conv-x' : null) });
  const W8 = { conversationKey: 'webui:w8', conversationKeys: ['webui:w8'], sessionKey: 'claude:pending', name: 'agent W' };
  e7.verdict(W8, CALL); e7.answer([...T7.items.values()][0].action.askId, 'always');
  const atAnswer = JSON.stringify(G7.whoMayUse(EN.DOOR, 'ssh').to);
  const G8 = GS.create({ memory: true }), T8 = todos(), e8 = EN.create({ userTodos: T8, grants: () => G8, now: () => 6 });
  const W9 = { conversationKey: 'webui:w9', conversationKeys: ['webui:w9'], sessionKey: 'claude:pending', name: 'agent W' };
  e8.verdict(W9, CALL); e8.answer([...T8.items.values()][0].action.askId, 'always');
  const before = JSON.stringify(G8.whoMayUse(EN.DOOR, 'ssh').to);
  const later = e8.verdict({ conversationKey: 'conv-w', conversationKeys: ['conv-w', 'webui:w9'], sessionKey: 'claude:conv-w', name: 'agent W' }, CALL);
  const after = JSON.stringify(G8.whoMayUse(EN.DOOR, 'ssh').to), gone = e8.revoke('ssh', ['conv-w']);
  ok(atAnswer === '[{"kind":"conversation","key":"conv-x"}]' && before === '[{"kind":"conversation","key":"webui:w9"}]' && later.decision === 'pass' && after === '[{"kind":"conversation","key":"conv-w"}]' && gone.ok && gone.removed === 1,
    '(3) an «Always» follows the conversation\'s LASTING id: written under it at the answer (keyNow), and a row stored under a webui key is RE-KEYED at the next call — then taken back by that id alone', { atAnswer, before, after, gone });
  // row B-f7b2: so do the other two answers, and a card that is still open: a conversation that gets its id is not asked again for what was answered before it had one
  const goesOn = (Eng, choice) => { const T9 = todos(), e9 = Eng.create({ userTodos: T9, grants: () => GS.create({ memory: true }), now: () => 7 }), own = { conversationKey: 'conv-w', conversationKeys: ['conv-w', 'webui:w9'], sessionKey: 'claude:conv-w', name: 'agent W' }; e9.verdict(W9, CALL); if (choice) e9.answer([...T9.items.values()][0].action.askId, choice);
    return [e9.verdict(own, CALL).decision, T9.items.size, e9.verdict(own, CALL).decision, T9.items.size, e9.verdict(B, CALL).decision, T9.items.size].join(); };
  const NOW9 = M.load(ENGINE_REL, anchored(read(ENGINE_REL), "keysOf(caller).map((k) => pairOf(k, kind)).find((p) => open.has(p) || once.has(p) || saidNo.has(p)) || pairOf(ck, kind)", 'pairOf(ck, kind)', 'by-the-name-of-now'), 'by-the-name-of-now'), [g3, g3red] = [EN, NOW9].map((Eng) => ['once', 'deny', null].map((c) => goesOn(Eng, c)));
  ok(g3.join(' | ') === 'pass,1,deny,2,deny,3 | deny,1,deny,1,deny,2 | deny,1,deny,1,deny,2' && g3red.join(' | ') === 'deny,2,deny,2,deny,3 | deny,2,deny,2,deny,3 | deny,2,deny,2,deny,3',
    'an «Allow once», a «Deny» and an open card follow the conversation to its id: the pass is spent once, then it is asked anew; a no holds and files no second card; one card stays one; another conversation is asked for itself. RED, by the name it has now alone: each is asked again', { g3, g3red });
  // a card that cannot be filed: the step PASSES (the notice never holds a step it cannot ask about)
  const e5 = EN.create({ userTodos: { add() { throw new Error('todos-unread'); }, get() { return null; }, openItems() { return []; }, setStatus() { } }, grants: () => GS.create({ memory: true }), log: (l) => lines.push(String(l)) });
  ok(e5.verdict(A, CALL).decision === 'pass' && lines.some((l) => /could not be filed in For you \(todos-unread\) — the step passes/.test(l)), 'a card the For-you store refuses ⇒ the step PASSES, said in the log');
  ok(EN.denyWords({ file: '~/.ssh/k', noticeId: 'n', act: 'name' }).includes('it names ~/.ssh/k') && EN.cardText('name') === '{who} ran a command that names an SSH key — {file}' && EN.cardText('read') === '{who} tried to read an SSH key — {file}', 'the card and the deny say «names» for a command, «reads» for a tool that reads');
  // RED: a copy whose «Always» WRITES THE ROW OVER — the first conversation's row is lost
  const SRC = read(ENGINE_REL);
  const OVER = M.load(ENGINE_REL, anchored(SRC, "        const to = [...(was.to || []).filter((p) => GM.principalKey(p) !== mine), me];", "        const to = [me]; /* the plant: the row written over */", 'row-over'), 'row-over');
  const T2 = todos(), G2 = GS.create({ memory: true }), e2 = OVER.create({ userTodos: T2, grants: () => G2, now: () => 1 });
  e2.verdict(A, CALL); e2.answer([...T2.items.values()][0].action.askId, 'always');
  e2.verdict(B, CALL); e2.answer([...T2.items.values()].filter((x) => x.status === 'open')[0].action.askId, 'always');
  ok(e2.verdict(A, CALL).decision === 'deny', 'RED (a copy that writes the row over): the first conversation\'s «Always» is lost — the leg above fails on it');
  // RED: a take back that never writes — the pass outlives the owner's removal
  const NOWRITE = M.load(ENGINE_REL, anchored(SRC, "      r = g.set(DOOR, kind, { to, except: was.except || [] }, by, { taking: true });\n    } catch (e) { r = { ok: false, code: (e && e.code) || 'grant_not_written', error: (e && e.message) || String(e) }; }\n    if (!r || r.ok !== true) return { ok: false, code: (r && r.code) || 'grant_not_written', error: (r && r.error) || 'the grant could not be saved' };\n    log(`[sign-in] the owner took back", "      r = { ok: true }; /* the plant: nothing written */\n    } catch (e) { r = { ok: false, code: (e && e.code) || 'grant_not_written', error: (e && e.message) || String(e) }; }\n    if (!r || r.ok !== true) return { ok: false, code: (r && r.code) || 'grant_not_written', error: (r && r.error) || 'the grant could not be saved' };\n    log(`[sign-in] the owner took back", 'no-write'), 'no-write');
  const T6 = todos(), G6 = GS.create({ memory: true }), e6 = NOWRITE.create({ userTodos: T6, grants: () => G6, now: () => 1 });
  e6.verdict(A, CALL); e6.answer([...T6.items.values()][0].action.askId, 'always'); e6.revoke('ssh', A.conversationKeys);
  ok(e6.verdict(A, CALL).decision === 'pass', 'RED (a take back that writes nothing): the pass outlives the removal — the TAKE BACK leg above fails on it');
}

console.log('§5b a paired machine\'s conversation (unit 2a): the same law; the card and the words name the machine; no vault verb, wait for the reply');
{
  const EN = require(path.join(REPO, ENGINE_REL));
  let t = 1000; const lines = [];
  const T = todos(), G = GS.create({ memory: true });
  const e = EN.create({ userTodos: T, grants: () => G, now: () => t, log: (l) => lines.push(String(l)) });
  const R = { ...who('conv-r', 'w9', 'agent R'), remote: true, machine: 'build-box', hostId: 'h-build' };
  const v1 = e.verdict(R, CALL), v2 = e.verdict(R, { ...CALL, tool: 'Bash', act: 'name' });
  const it = [...T.items.values()][0] || {};
  ok(v1.decision === 'deny' && /it reads ~\/\.ssh\/id_rsa, a key in your user's ~\/\.ssh on build-box/.test(v1.reason) && /Your user has been asked\./.test(v1.reason) && /Do not read the key\./.test(v1.reason) && /does not reach build-box yet: wait for your user's reply/.test(v1.reason) && !/vibespace-vault/.test(v1.reason) && v2.decision === 'deny' && /it names ~\/\.ssh\/id_rsa/.test(v2.reason) && !/vibespace-vault/.test(v2.reason),
    'HELD, with its own words: it reads / names the key on build-box, your user is asked, do not read the key, the vault does not reach build-box yet — wait for the reply; no vault verb', { v1: v1.reason });
  ok(T.items.size === 1 && it.text === 'agent R on build-box tried to read an SSH key — ~/.ssh/id_rsa' && it.i18n.text.key === '{who} on {machine} tried to read an SSH key — {file}' && JSON.stringify(it.i18n.text.params) === '{"who":"agent R","machine":"build-box","file":"~/.ssh/id_rsa"}' && it.i18n.detail[0].key === EN.SEEN_PAIRED && /does not reach that machine yet/.test(it.detail) && e._open()[0].count === 2,
    'ONE card names the machine («agent R on build-box tried to read an SSH key»), its «Seen» sentence says the agent waits; the second try joins it', { text: it.text, detail: it.detail, open: e._open() });
  const ask1 = it.action.askId;
  ok(e.answer(ask1, 'once').ok && e.verdict(R, CALL).decision === 'pass' && e.verdict(R, CALL).decision === 'deny', 'ALLOW ONCE passes the paired step once, as on this machine');
  const ask2 = [...T.items.values()].filter((x) => x.status === 'open')[0].action.askId;
  ok(e.answer(ask2, 'always').ok && e.verdict(R, CALL).decision === 'pass' && JSON.stringify(G.whoMayUse(EN.DOOR, 'ssh').to) === JSON.stringify([{ kind: 'conversation', key: 'conv-r' }]),
    'ALWAYS is the SAME grants row (door sign-in-place, resource ssh, the conversation\'s one spelling) — a machine is a word on the card, never a new kind', G.whoMayUse(EN.DOOR, 'ssh'));
  const N = { ...who('conv-n', 'w10', 'agent N'), remote: true, machine: 'build-box' };
  e.verdict(N, CALL); const askN = [...T.items.values()].filter((x) => x.status === 'open' && x.key === N.sessionKey)[0].action.askId;
  const n0 = T.items.size;
  e.answer(askN, 'deny'); const no = e.verdict(N, CALL);
  ok(no.decision === 'deny' && /your user said no\./.test(no.reason) && /does not reach build-box yet\./.test(no.reason) && !/vibespace-vault/.test(no.reason) && !/wait for/.test(no.reason) && T.items.size === n0, 'SAID NO: refused with «your user said no», no vault verb, no new card');
  const X = { ...who('conv-x', 'w11', 'agent X'), remote: true, machine: null };
  const vx = e.verdict(X, CALL);
  ok(vx.decision === 'deny' && /on a paired machine \(notice/.test(vx.reason) && [...T.items.values()].some((i) => i.text === 'agent X on a paired machine tried to read an SSH key — ~/.ssh/id_rsa'), 'a paired machine with no name this hub can say: «a paired machine» — never its address', vx.reason);
  ok(lines.some((l) => /conv-r on h-build: an ssh key was named by Read — held/.test(l)) && !lines.some((l) => /\[sign-in\].*(?:agent [RNX]\b|build-box)/.test(l)), 'the journal names the machine too (the path word and the tool, never the command) — B-ae8c (r12279): the conversation by its key and the machine by its id, never the names a person gave (the card keeps them)', lines);
  // RED: unit 1's remote pass put back — the paired step runs unheld and nothing is filed
  const SRC = read(ENGINE_REL);
  const PASS = M.load(ENGINE_REL, anchored(SRC, "    if (!caller || !caller.conversationKey) return { decision: 'pass' };", "    if (!caller || !caller.conversationKey || caller.remote) return { decision: 'pass' }; /* the plant: unit 1's remote pass */", 'remote-pass'), 'remote-pass');
  const T2 = todos(), e2 = PASS.create({ userTodos: T2, grants: () => GS.create({ memory: true }), now: () => 1 });
  ok(e2.verdict(R, CALL).decision === 'pass' && T2.items.size === 0, 'RED (unit 1\'s remote pass put back): the paired step passes unheld, no card — the legs above fail on it');
}

console.log('§5d THE OTHER STORES at the hub (U3a, r9458): one card, the same words, the store named; each store\'s recipe in the agent\'s words; ONE store, ONE «Always» — the ssh one keeps its meaning');
{
  const EN = require(path.join(REPO, ENGINE_REL));
  let t = 1000;
  const T = todos(), G = GS.create({ memory: true });
  const e = EN.create({ userTodos: T, grants: () => G, now: () => t, log: () => { } });
  const AWS = { tool: 'Bash', kind: 'aws', file: '~/.aws/credentials', act: 'name' };
  const KUBE = { tool: 'Read', kind: 'kube', file: '~/.kube/config', act: 'read' };
  const PRINT = { tool: 'Bash', kind: 'gcloud', file: 'gcloud auth print-access-token', act: 'print' };
  const va = e.verdict(A, AWS), vk = e.verdict(B, KUBE), vp = e.verdict(who('conv-p', 'w7', 'agent P'), PRINT);
  const card = (k) => [...T.items.values()].find((x) => x.status === 'open' && x.action.kind === k) || {};
  const ca = card('aws'), ck = card('kube'), cp = card('gcloud');
  ok(va.decision === 'deny' && /it names ~\/\.aws\/credentials, an AWS credential/.test(va.reason) && /vibespace-vault request/.test(va.reason) && va.reason.includes("AWS_SHARED_CREDENTIALS_FILE='$VAULT_FILE{CRED}' aws") && ca.text === 'agent A ran a command that names a credential of AWS — ~/.aws/credentials' && ca.i18n.text.key === EN.STORE_CARD.name && ca.i18n.text.params.store === 'AWS' && ca.i18n.detail[0].key === EN.SEEN_STORE,
    'an AWS credential named: DENIED, ONE card «… names a credential of AWS — ~/.aws/credentials» (the store named, a name never translated); the words teach the vault through the store\'s own variable', { va, ca });
  ok(vk.decision === 'deny' && /run kubectl config view \(without --raw\)/.test(vk.reason) && !/vibespace-vault/.test(vk.reason) && ck.i18n.text.key === EN.STORE_CARD.read && ck.i18n.detail[0].key === EN.SEEN_KUBE,
    'the cluster config read: the words and the card teach the RECIPE (kubectl config view, without --raw), not the refusal (r9458 (4))', { vk, ck });
  ok(vp.decision === 'deny' && /it prints a Google Cloud credential into the conversation \(gcloud auth print-access-token\)/.test(vp.reason) && vp.reason.includes('X=$(gcloud auth print-access-token)') && cp.text === 'agent P ran a command that prints a credential of Google Cloud — gcloud auth print-access-token' && cp.i18n.detail[0].key === EN.SEEN_PRINT,
    'a printing command whose output lands: its card says «prints», and the words teach capturing it in the same line', { vp, cp });
  // the file word must fit its kind (the hook\'s own table words): otherwise the step passes, nothing filed
  const n0 = T.items.size;
  ok(e.verdict(A, { ...PRINT, file: 'cat ~/.bashrc' }).decision === 'pass' && e.verdict(A, { ...AWS, file: 'credentials' }).decision === 'pass' && e.verdict(A, { ...CALL, file: '~/.aws/credentials' }).decision === 'pass' && T.items.size === n0,
    'a file word that does not fit its kind (a print not of its store\'s program, a bare word, an ssh word outside ~/.ssh) passes and files nothing');
  // ONE store, ONE «Always»; the ssh «Always» a person already gave keeps its meaning exactly
  const D = who('conv-d', 'w8', 'agent D');
  e.verdict(D, CALL); const askSsh = [...T.items.values()].find((x) => x.status === 'open' && x.key === D.sessionKey && x.action.kind === 'ssh').action.askId;
  ok(e.answer(askSsh, 'always').ok && e.verdict(D, CALL).decision === 'pass' && e.verdict(D, AWS).decision === 'deny' && e.verdict(D, KUBE).decision === 'deny',
    'the ssh «Always» keeps its meaning exactly: ssh passes; it never covers AWS or Kubernetes');
  const askAws = card('aws') && [...T.items.values()].find((x) => x.status === 'open' && x.key === D.sessionKey && x.action.kind === 'aws').action.askId;
  ok(e.answer(askAws, 'always').ok && e.verdict(D, AWS).decision === 'pass' && e.verdict(D, KUBE).decision === 'deny' && JSON.stringify(G.whoMayUse(EN.DOOR, 'aws').to) === JSON.stringify([{ kind: 'conversation', key: 'conv-d' }]) && e.revoke('aws', D.conversationKeys).ok && e.verdict(D, AWS).decision === 'deny' && e.verdict(D, CALL).decision === 'pass',
    'an «Always» for AWS is its own row (the same door, the resource aws): it never covers Kubernetes; taken back, AWS is asked again and ssh still passes');
  // the store words' vault verbs and flags are the vault CLI's own; the recipe words name no vault verb
  const VAULT = read('data/bin/vibespace-vault'), u0 = VAULT.indexOf('\nconst USAGE = ['), u1 = VAULT.indexOf("\n].join('\\n');", u0), USAGE = VAULT.slice(u0, u1);
  const missing = (w) => [...[...w.matchAll(/vibespace-vault (\w+)/g)].map((m) => m[1]).filter((v) => !USAGE.includes(`vibespace-vault ${v} `)), ...[...w.matchAll(/(--[a-z][a-z-]*)/g)].map((m) => m[1]).filter((f) => !USAGE.includes(f))];
  ok(['read', 'name'].every((act) => missing(EN.denyWords({ kind: 'aws', file: '~/.aws/credentials', noticeId: 'n', act })).length === 0) && !/vibespace-vault/.test(EN.denyWords({ kind: 'gcloud', file: 'gcloud auth print-access-token', noticeId: 'n', act: 'print' })) && !/vibespace-vault/.test(EN.denyWords({ kind: 'aws', file: '~/.aws/credentials', noticeId: 'n', act: 'read', machine: 'build-box' })),
    'the store words\' vault verbs and flags are in data/bin/vibespace-vault\'s USAGE; a print\'s and a paired machine\'s words name no vault verb');
  const GMOD = require(path.join(REPO, 'src/grant-model.js'));
  ok(Object.keys(EN.KINDS).every((k) => GMOD.RESOURCE_SHAPES['sign-in-place'].test(k)) && !GMOD.RESOURCE_SHAPES['sign-in-place'].test('nope'), 'every kind the engine knows is a resource the grant model lets the sign-in door write (an «Always» for each store can be saved); no other');
  // U3b: the rest of the table at the hub — each store named on its card; a file store's words teach the vault through its tool's own
  // option or variable (its page); GnuPG, Cargo and Terraform teach running their own program; git's and GnuPG's printers fit their store
  const U3B = [['netrc', '~/.netrc', "curl --netrc-file '$VAULT_FILE{CRED}'"], ['git', '~/.git-credentials', "git -c credential.helper='store --file=$VAULT_FILE{CRED}'"], ['npm', '~/.npmrc', "npm --userconfig '$VAULT_FILE{CRED}'"],
    ['pypi', '~/.pypirc', "twine upload --config-file '$VAULT_FILE{CRED}'"], ['gpg', '~/.gnupg/secring.gpg', 'gpg uses it itself'], ['cargo', '~/.cargo/credentials.toml', 'cargo uses it itself'], ['terraform', '~/.terraformrc', 'terraform uses it itself']];
  const u3b = U3B.map(([kind, file, teach], i) => {
    const c = who(`conv-u3b-${i}`, `w-u3b-${i}`, `agent ${kind}`), v = e.verdict(c, { tool: 'Bash', kind, file, act: 'name' });
    const it = [...T.items.values()].find((x) => x.status === 'open' && x.key === c.sessionKey && x.action.kind === kind) || {};
    const seen = it.i18n && it.i18n.detail && it.i18n.detail[0] ? it.i18n.detail[0].key : null;
    return { kind, v, text: it.text, seen, ok: v.decision === 'deny' && v.reason.includes(teach) && it.text === `agent ${kind} ran a command that names a credential of ${EN.KINDS[kind].store} — ${file}` && seen === (EN.KINDS[kind].self ? EN.SEEN_SELF : EN.SEEN_STORE) };
  });
  ok(u3b.length === 7 && u3b.every((x) => x.ok), 'U3b\'s seven stores at the hub: one card each with its store named (.netrc, Git, npm, PyPI, GnuPG, Cargo, Terraform); a file store\'s words teach the vault through its tool\'s own option (curl --netrc-file, git\'s store --file, npm --userconfig, twine --config-file); GnuPG, Cargo and Terraform teach running their own program, and their Seen line says so', u3b.filter((x) => !x.ok));
  ok(EN.fileFits('git', 'git credential fill', 'print') && EN.fileFits('gpg', 'gpg --export-secret-keys', 'print') && !EN.fileFits('gpg', 'git credential fill', 'print') && !EN.fileFits('gpg', 'cat ~/.bashrc', 'print'), 'git credential fill and gpg --export-secret-keys fit their own store\'s print card; another store\'s program does not');
  const NOSELF = M.load(ENGINE_REL, anchored(read(ENGINE_REL), '  if (!K.use && K.self) return', '  if (false) return /* the plant: no own-program recipe */', 'no-self'), 'no-self');
  ok(!NOSELF.denyWords({ kind: 'gpg', file: '~/.gnupg/secring.gpg', noticeId: 'n', act: 'name' }).includes('uses it itself'), 'RED (the own-program recipe cut): GnuPG\'s words refuse and teach nothing');
  // r9522 (1): the recipe is said in the shell that ran; Azure and GitHub CLI teach capturing their own token; a kind is an OWN property
  const wPS = EN.denyWords({ kind: 'gcloud', file: 'gcloud auth print-access-token', noticeId: 'n', act: 'print', tool: 'PowerShell' }), wB = EN.denyWords({ kind: 'gcloud', file: 'gcloud auth print-access-token', noticeId: 'n', act: 'print', tool: 'Bash' });
  const wAz = EN.denyWords({ kind: 'azure', file: '~/.azure/msal_token_cache.json', noticeId: 'n', act: 'name', tool: 'Bash' });
  ok(wPS.includes('$x = (gcloud auth print-access-token)') && !wPS.includes('X=$(') && wB.includes('X=$(gcloud auth print-access-token)') && wAz.includes('X=$(az account get-access-token)'), 'the capture recipe is said in the shell that ran ($x = (…) in PowerShell, X=$(…) in Bash); Azure\'s and GitHub CLI\'s words teach capturing their own token', { wPS, wB, wAz });
  const n1 = T.items.size;
  ok(EN.kindOf('constructor') === null && EN.kindOf('__proto__') === null && e.verdict(A, { tool: 'Bash', kind: 'constructor', file: '~/.x', act: 'name' }).decision === 'pass' && T.items.size === n1 && /aws-/.test(va.reason), 'a kind is an OWN property (constructor, __proto__ are none: the step passes, nothing filed); the notice names its kind (aws-…)');
  // REDS
  const ESRC = read(ENGINE_REL);
  const ONEDOOR = M.load(ENGINE_REL, anchored(ESRC, "  if (kind === 'ssh') return file.startsWith('~/.ssh/');", "  return file.startsWith('~/.ssh/'); /* the plant: the release's ssh-only file word */", 'ssh-only-file'), 'ssh-only-file');
  const e2 = ONEDOOR.create({ userTodos: todos(), grants: () => GS.create({ memory: true }), now: () => 1, log: () => { } });
  ok(e2.verdict(A, AWS).decision === 'pass' && e2.verdict(B, KUBE).decision === 'pass', 'RED (the release\'s ssh-only file word): every other store\'s call passes at the hub, no card');
  const NORECIPE = M.load(ENGINE_REL, anchored(ESRC, "  if (K.recipe) return `${head} Do not read the whole file: to read the cluster settings without the credential, run ${K.recipe} (without --raw).${wait}`;\n", "  /* the plant: no recipe */\n", 'no-recipe'), 'no-recipe');
  ok(!/kubectl config view/.test(NORECIPE.denyWords({ kind: 'kube', file: '~/.kube/config', noticeId: 'n', act: 'read' })), 'RED (no recipe): the cluster config\'s words only refuse');
}

console.log('§5c the card\'s STORED words (r9243 (3)): a dash, not a colon, after the kind\'s name — the For-you store\'s belt masks nothing of the file word');
{
  const EN = require(path.join(REPO, ENGINE_REL));
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const FILE5 = '~/.ssh/id_ed25519';
  const stored = (mod, tag) => {
    const dir = scratchDir('sin-stored-' + tag); roots.push(dir);
    const store = new UserTodoManager({ dataDir: dir, onChange: () => { } });
    try {
      const e = mod.create({ userTodos: store, grants: () => GS.create({ memory: true }), now: () => 1 });
      e.verdict(A, { ...CALL, file: FILE5 });
      e.verdict({ ...who('conv-r', 'w9', 'agent R'), remote: true, machine: 'build-box' }, { ...CALL, tool: 'Bash', act: 'name', file: FILE5 });
      return (store.openItems() || []).map((i) => String(i.text || ''));
    } finally { try { store.stop(); } catch { } }
  };
  const texts = stored(EN, 'dash');
  ok(texts.length === 2 && texts.includes('agent A tried to read an SSH key — ' + FILE5) && texts.includes('agent R on build-box ran a command that names an SSH key — ' + FILE5),
    'both units\' cards filed into the REAL For-you store (src/user-todos.js, its belt in message mode): the STORED English text keeps the file word whole', texts);
  const COLON = M.load(ENGINE_REL, anchored(read(ENGINE_REL), "  : (act === 'read' ? '{who} tried to read an SSH key — {file}'", "  : (act === 'read' ? '{who} tried to read an SSH key: {file}'", 'colon-words'), 'colon-words');
  const was = stored(COLON, 'colon');
  ok(was.some((x) => x.startsWith('agent A tried to read an SSH key:')) && !was.some((x) => x.startsWith('agent A tried to read an SSH key:') && x.includes(FILE5)),
    'RED (the colon form, the release\'s words): the store\'s belt masks the file word in the stored text — the leg above fails on it', was);
  // U3a: another store's card, filed the same way, keeps its file word whole in the stored English text
  const dirS = scratchDir('sin-stored-store'); roots.push(dirS);
  const storeS = new UserTodoManager({ dataDir: dirS, onChange: () => { } });
  let textsS = [];
  try { const eS = EN.create({ userTodos: storeS, grants: () => GS.create({ memory: true }), now: () => 1 }); eS.verdict(A, { tool: 'Bash', kind: 'aws', file: '~/.aws/credentials', act: 'name' }); eS.verdict(B, { tool: 'Bash', kind: 'kube', file: '~/.kube/config', act: 'name' }); textsS = (storeS.openItems() || []).map((i) => String(i.text || '')); } finally { try { storeS.stop(); } catch { } }
  ok(textsS.includes('agent A ran a command that names a credential of AWS — ~/.aws/credentials') && textsS.includes('agent B ran a command that names a credential of Kubernetes — ~/.kube/config'), 'U3a: another store\'s card filed into the REAL For-you store keeps its file word whole in the stored text', textsS);
}

console.log('§6 the doors: the hook\'s door passes what it cannot judge and refuses a stranger by name; the owner\'s doors (the answer, the take back) are the person\'s; the «Always» is drawn in What it may use');
{
  const express = require(path.join(REPO, 'node_modules/express'));
  const EN = require(path.join(REPO, ENGINE_REL));
  const G = GS.create({ memory: true }), T = todos(), routeLines = [];
  const e = EN.create({ userTodos: T, grants: () => G });
  const sessions = new Map([['w1', { agentToken: 'vsst_' + 'a'.repeat(40), backend: 'claude', claudeSessionId: 'conv-a', name: 'agent A' }],
    ['w2', { agentToken: 'vsst_' + 'r'.repeat(40), backend: 'claude', claudeSessionId: 'conv-r', name: 'agent R', host: 'h-2', _dialDeviceId: 'dev-2' }]]);   // unit 2a: a paired machine's conversation
  const app = express(); app.use(express.json());
  const ROUTES_REL = 'src/routes/sign-in-notice.js';
  const machineOf = (s) => (s.host === 'h-2' ? 'build-box' : null);
  require(path.join(REPO, ROUTES_REL)).register(app, { engine: e, activeSessions: sessions, machineOf, log: (l) => routeLines.push(String(l)) });
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const send = async (method, p, body, headers = {}) => { const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json', ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  const post = (p, body, headers) => send('POST', p, body, headers);
  const AUTH = { authorization: 'Bearer ' + 'vsst_' + 'a'.repeat(40) }, PAGE = { origin: base, 'sec-fetch-site': 'same-origin' };
  const mine = await post('/api/agent/sign-in-notice', CALL, AUTH);
  const stranger = await post('/api/agent/sign-in-notice', CALL, { authorization: 'Bearer vsst_unknown' });
  const bare = await post('/api/agent/sign-in-notice', CALL);
  const odd = await post('/api/agent/sign-in-notice', { tool: 'Read', kind: 'ssh', file: '/etc/passwd' }, AUTH);
  ok(mine.body && mine.body.decision === 'deny' && odd.status === 200 && odd.body && odd.body.decision === 'pass', 'the hook\'s door: its own conversation is held; a path word outside ~/.ssh PASSES', { mine: mine.body && mine.body.decision, odd: odd.body });
  ok(stranger.status === 401 && stranger.body && stranger.body.code === 'unauthorized' && /unknown session token/.test(stranger.body.error) && bare.status === 401 && bare.body && bare.body.code === 'unauthorized' && /missing session token/.test(bare.body.error) && JSON.stringify(Object.keys(stranger.body).sort()) === '["code","error"]', 'the hook\'s door: an unknown token and no token are refused 401 unauthorized by name, only its own words (the hook passes on it: §2\'s 401 leg)', { stranger, bare });
  // (a) a word holding a control character: the call passes, nothing is filed, the log says so without the word
  // r9522: the door carries the act «print» to the engine (a printing command's card) — RED: the door's coercion changed back
  const np = T.items.size;
  const pd = await post('/api/agent/sign-in-notice', { tool: 'Bash', kind: 'gh', file: 'gh auth token', act: 'print' }, AUTH);
  const pcard = [...T.items.values()].find((x) => x.action && x.action.kind === 'gh');
  const RSRC0 = read(ROUTES_REL);
  const OLDDOOR = M.load(ROUTES_REL, anchored(RSRC0, "act: act === 'read' || act === 'print' ? act : 'name' });", "act: act === 'read' ? 'read' : 'name' }); /* the plant */", 'door-act'), 'door-act');
  const TP = todos(), eP = EN.create({ userTodos: TP, grants: () => GS.create({ memory: true }) }), appP = express(); appP.use(express.json());
  OLDDOOR.register(appP, { engine: eP, activeSessions: sessions, machineOf, log: () => { } });
  const srvP = await new Promise((r) => { const x = appP.listen(0, '127.0.0.1', () => r(x)); });
  const rP = await fetch(`http://127.0.0.1:${srvP.address().port}/api/agent/sign-in-notice`, { method: 'POST', headers: { 'content-type': 'application/json', ...AUTH }, body: JSON.stringify({ tool: 'Bash', kind: 'gh', file: 'gh auth token', act: 'print' }) }).then((x) => x.json());
  await new Promise((r) => srvP.close(r));
  ok(pd.body && pd.body.decision === 'deny' && T.items.size === np + 1 && pcard && pcard.i18n.text.key === EN.STORE_CARD.print && rP.decision === 'pass' && TP.items.size === 0, 'the door carries «print»: a printing command\'s card is filed (RED: the door\'s coercion changed back — the step passes, no card)', { pd: pd.body, rP });
  const n0 = T.items.size, nl = routeLines.length;
  const ctl = await post('/api/agent/sign-in-notice', { tool: 'Read', kind: 'ssh', file: '~/.ssh/id_x\u001b[2J\nfake line', act: 'read' }, AUTH);
  ok(ctl.status === 200 && ctl.body && ctl.body.decision === 'pass' && T.items.size === n0 && routeLines.slice(nl).some((l) => /control character/.test(l)) && !routeLines.slice(nl).some((l) => l.includes('\u001b') || l.includes('fake line')), '(a) a file word holding a control character: the step PASSES, no card is filed, the log says so without the word', { ctl, lines: routeLines.slice(nl) });
  // r7031 (1): the direction marks, the second control range and the two line separators — the same pass, nothing filed
  const n1 = T.items.size, wide = [];
  for (const ch of ['\u202e', '\u2066', '\u200f', '\u0085', '\u009b', '\u2028', '\u2029']) wide.push((await post('/api/agent/sign-in-notice', { tool: 'Read', kind: 'ssh', file: `~/.ssh/${ch}yek_di`, act: 'read' }, AUTH)).body);
  ok(wide.every((b) => b && b.decision === 'pass') && T.items.size === n1, '(1) a file word holding a direction mark (U+202E, U+2066, U+200F), a C1 control (U+0085, U+009B) or a line separator (U+2028, U+2029) PASSES, nothing filed', wide);
  // (e) the door's own body bound
  const big = await post('/api/agent/sign-in-notice', { ...CALL, pad: 'x'.repeat(5000) }, AUTH);
  ok(big.status === 413 && big.body && big.body.code === 'body_too_large' && T.items.size === n0, '(e) a body over the door\'s own bound (4 KB) is refused 413 by name, nothing filed (the hook passes on it)', big);
  const askId = [...T.items.values()][0].action.askId;
  const bearer = await post(`/api/sign-in-notices/asks/${askId}`, { answer: 'always' }, AUTH);
  const page = await post(`/api/sign-in-notices/asks/${askId}`, { answer: 'once' }, PAGE);
  ok(bearer.status === 403 && bearer.body && bearer.body.code === 'credential_person_only' && page.status === 200 && page.body && page.body.outcome === 'once', 'the owner\'s door: a bearer is refused 403 credential_person_only by name; the person on the page answers', { bearer, page });
  // MUST 2: «Always» through the doors — the one spelling, DRAWN in What it may use, TAKEN BACK there, ended at the next call
  const spent = await post('/api/agent/sign-in-notice', CALL, AUTH);   // the Allow once, spent
  const again = await post('/api/agent/sign-in-notice', CALL, AUTH);   // asked again: a new card
  const ask2 = [...T.items.values()].filter((x) => x.status === 'open' && x.action && x.action.kind === 'ssh')[0].action.askId;   // the ssh card (§6's print leg leaves its gh card open)
  const always = await post(`/api/sign-in-notices/asks/${ask2}`, { answer: 'always' }, PAGE);
  const passes = await post('/api/agent/sign-in-notice', CALL, AUTH);
  ok(spent.body.decision === 'pass' && again.body.decision === 'deny' && always.status === 200 && passes.body.decision === 'pass' && JSON.stringify(G.whoMayUse(EN.DOOR, 'ssh').to) === JSON.stringify([{ kind: 'conversation', key: 'conv-a' }]), 'ALWAYS through the doors: the row names the conversation in the grant model\'s one spelling (conv-a — the bare id, never «claude:conv-a»); its next call passes', G.whoMayUse(EN.DOOR, 'ssh'));
  const MU = require(path.join(REPO, 'src/server/may-use.js')).create({ activeSessions: sessions, sessionKeyOf: (s) => `claude:${s.claudeSessionId}`, addressableId: (s) => s.claudeSessionId, grants: () => G });
  const signinRows = async () => { const v = await MU.viewFor('claude:conv-a', { webuiId: 'w1' }); const k = v.ok && v.view.kinds.find((x) => x.kind === 'signin'); return k ? k.rows : null; };
  const drawn = await signinRows();
  ok(Array.isArray(drawn) && drawn.length === 1 && drawn[0].door === 'sign-in-place' && drawn[0].resource === 'ssh' && drawn[0].state === 'ok' && drawn[0].via === 'self', 'the «Always» is DRAWN in the conversation\'s What it may use (kind signin, its own row — the row its Take back acts on)', drawn);
  const tbBearer = await send('DELETE', '/api/sign-in-notices/always/ssh?conversation=conv-a', undefined, AUTH);
  const tb = await send('DELETE', '/api/sign-in-notices/always/ssh?conversation=conv-a', undefined, PAGE);
  const after = await post('/api/agent/sign-in-notice', CALL, AUTH);
  const gone = await signinRows();
  ok(tbBearer.status === 403 && tbBearer.body.code === 'credential_person_only' && tb.status === 200 && tb.body.ok && tb.body.removed === 1 && after.body.decision === 'deny' && Array.isArray(gone) && gone.length === 0 && G.whoMayUse(EN.DOOR, 'ssh').to.length === 0,
    'TAKE BACK through its door (the person\'s alone: a bearer refused 403): the row leaves What it may use and the NEXT call is asked again', { tbBearer, tb, after: after.body, gone });
  // r7031 (2): the view judges the row by the ENGINE's own facts (the conversation's keys): a row naming a GROUP this conversation is in
  // is drawn nowhere — and the engine asks, as before (a view reading groups would draw it «allowed» while every call is still asked)
  const gw = G.set(EN.DOOR, 'ssh', { to: [{ kind: 'group', id: 'tg-1' }], except: [] }, 'test');
  const MU2 = require(path.join(REPO, 'src/server/may-use.js')).create({ activeSessions: sessions, sessionKeyOf: (s) => `claude:${s.claudeSessionId}`, addressableId: (s) => s.claudeSessionId, grants: () => G, groupsOf: () => [{ id: 'tg-1', name: 'g' }] });
  const gv = await MU2.viewFor('claude:conv-a', { webuiId: 'w1' }), gk = gv.ok && gv.view.kinds.find((x) => x.kind === 'signin');
  const gAsk = await post('/api/agent/sign-in-notice', CALL, AUTH);
  ok(gw && gw.ok && gk && gk.rows.length === 0 && gAsk.body.decision === 'deny', '(2) a row naming a group the conversation is in: the engine still asks, and the view draws NOTHING — both judge by the conversation\'s keys alone', { gw, rows: gk && gk.rows, ask: gAsk.body });
  const RAUTH = { authorization: 'Bearer ' + 'vsst_' + 'r'.repeat(40) };
  // unit 2a: THE DOOR JUDGES WHAT THE SIGN-IN PROVES — a body naming another conversation or another machine: refused, nothing filed
  const c0 = T.items.size, l0 = routeLines.length;
  const otherConv = await post('/api/agent/sign-in-notice', { ...CALL, conversation: 'conv-a' }, RAUTH);
  const otherBox = await post('/api/agent/sign-in-notice', { ...CALL, machine: 'other-box' }, RAUTH);
  const otherHost = await post('/api/agent/sign-in-notice', { ...CALL, hostId: 'h-9' }, RAUTH);
  const localNamesBox = await post('/api/agent/sign-in-notice', { ...CALL, machine: 'build-box' }, AUTH);
  ok([otherConv, otherBox, otherHost, localNamesBox].every((r) => r.status === 403 && r.body && r.body.code === 'caller_not_proven') && T.items.size === c0 && routeLines.slice(l0).filter((l) => /names another (conversation|machine|hostId) than its session token proves/.test(l)).length === 4,
    'THE DOOR JUDGES WHAT THE SIGN-IN PROVES: a body naming another conversation, another machine (its name or its id), or a machine for this machine\'s own conversation is refused 403 caller_not_proven, nothing filed (the hook passes on it)', { otherConv, otherBox, otherHost, localNamesBox });
  const markBefore = sessions.get('w2')._noticeThere;   // r9243 (8): the refused posts above leave no mark
  const ownWords = await post('/api/agent/sign-in-notice', { ...CALL, conversation: 'conv-r', machine: 'build-box' }, RAUTH);
  const paired = [...T.items.values()].find((x) => x.key === 'claude:conv-r');
  ok(ownWords.status === 200 && ownWords.body.decision === 'deny' && /on build-box/.test(ownWords.body.reason) && !/vibespace-vault/.test(ownWords.body.reason) && !!paired && paired.text === 'agent R on build-box tried to read an SSH key — ~/.ssh/id_rsa',
    'a paired conversation\'s call (its body naming only itself) is JUDGED: held, the card and the words name its machine by the hosts store\'s name', { ownWords: ownWords.body, card: paired && paired.text });
  // RED: the check cut — a body naming another machine is answered as if it were this conversation\'s own word
  const RSRC = read(ROUTES_REL);
  const NOCHECK = M.load(ROUTES_REL, anchored(RSRC, "      if (other) { log(", "      if (false) { log(", 'no-caller-check'), 'no-caller-check');
  const app2 = express(); app2.use(express.json());
  NOCHECK.register(app2, { engine: EN.create({ userTodos: todos(), grants: () => GS.create({ memory: true }) }), activeSessions: sessions, machineOf, log: () => { } });
  const srv2 = await new Promise((r) => { const s2 = app2.listen(0, '127.0.0.1', () => r(s2)); });
  const r2 = await fetch(`http://127.0.0.1:${srv2.address().port}/api/agent/sign-in-notice`, { method: 'POST', headers: { 'content-type': 'application/json', ...RAUTH }, body: JSON.stringify({ ...CALL, machine: 'other-box' }) });
  const b2 = await r2.json().catch(() => null);
  await new Promise((r) => srv2.close(r));
  ok(r2.status === 200 && b2 && b2.decision === 'deny', 'RED (the check cut): a body naming another machine is answered and a card filed as if the token proved it — the refusal leg above fails on it', { status: r2.status, b2 });
  // r9243 (8): A POST OF THE PAIRED CONVERSATION's OWN HOOK, its sign-in proven, turns its «What it may use» row «on» — proof at least as
  // good as the register's receipt (a conversation started before this hub held one read «Not known there» while its card stood in For you)
  const markAfter = sessions.get('w2')._noticeThere;
  const MU8 = require(path.join(REPO, 'src/server/may-use.js')).create({ activeSessions: sessions, sessionKeyOf: (x) => `claude:${x.claudeSessionId}`, addressableId: (x) => x.claudeSessionId, grants: () => G });
  const f8 = (await MU8.factsOf('claude:conv-r', { webuiId: 'w2' })).facts;
  ok(markBefore === undefined && markAfter && markAfter.on === true && markAfter.by === 'hook' && f8 && f8.signInNoticeThere === 'on' && f8.signInNotice === true,
    'r9243 (8): the paired conversation\'s own hook post, its sign-in proven, turns its row «on» (a body refused for naming another caller leaves no mark)', { markBefore, markAfter, there: f8 && f8.signInNoticeThere });
  const NOMARK = M.load(ROUTES_REL, anchored(RSRC, "      if (c.remote && c.session && typeof c.session === 'object') c.session._noticeThere = { on: true, why: null, by: 'hook' };", "      /* the plant: no mark */", 'no-hook-mark'), 'no-hook-mark');
  const s3 = new Map([['w3', { agentToken: 'vsst_' + 'q'.repeat(40), backend: 'claude', claudeSessionId: 'conv-q', name: 'agent Q', host: 'h-2' }]]);
  const app3 = express(); app3.use(express.json());
  NOMARK.register(app3, { engine: EN.create({ userTodos: todos(), grants: () => GS.create({ memory: true }) }), activeSessions: s3, machineOf, log: () => { } });
  const srv3 = await new Promise((r) => { const x = app3.listen(0, '127.0.0.1', () => r(x)); });
  await fetch(`http://127.0.0.1:${srv3.address().port}/api/agent/sign-in-notice`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer vsst_' + 'q'.repeat(40) }, body: JSON.stringify(CALL) });
  await new Promise((r) => srv3.close(r));
  ok(s3.get('w3')._noticeThere === undefined, 'RED (the mark cut): the hook\'s post leaves the row «Not known there» — the leg above fails on it');
  await new Promise((r) => srv.close(r));
}

console.log('§7 the words: every vault verb and flag the deny words name is in the vault CLI\'s own usage text');
{
  const { denyWords } = require(path.join(REPO, ENGINE_REL));
  const VAULT = read('data/bin/vibespace-vault'), u0 = VAULT.indexOf('\nconst USAGE = ['), u1 = VAULT.indexOf("\n].join('\\n');", u0);
  const USAGE = u0 >= 0 && u1 > u0 ? VAULT.slice(u0, u1) : '';   // its USAGE block alone — never a comment elsewhere in the file
  const judge = (w) => { const verbs = [...w.matchAll(/vibespace-vault (\w+)/g)].map((m) => m[1]), flags = [...w.matchAll(/(--[a-z][a-z-]*)/g)].map((m) => m[1]); return { verbs, flags, missing: [...verbs.filter((v) => !USAGE.includes(`vibespace-vault ${v} `)), ...flags.filter((f) => !USAGE.includes(f))] }; };
  const real = judge(denyWords({ file: '~/.ssh/id_rsa', noticeId: 'ssh-1', act: 'read' })), named = judge(denyWords({ file: '~/.ssh/id_rsa', noticeId: 'ssh-1', act: 'name' })), no = judge(denyWords({ file: '~/.ssh/id_rsa', noticeId: 'ssh-1', saidNo: true }));
  ok(USAGE.length > 2000 && real.verbs.length >= 2 && real.flags.length >= 3 && !real.missing.length && !named.missing.length && !no.missing.length, `the deny words name ${real.verbs.join(', ')} with ${real.flags.join(' ')} — each in data/bin/vibespace-vault's USAGE block (its words for a read, a named file and a said no)`, { real, named, no, usage: USAGE.length });
  ok(judge(denyWords({ file: 'x', noticeId: 'y' }) + ' vibespace-vault zz-no-verb --zz-no-flag').missing.length === 2, 'RED (a planted verb and flag the CLI does not have): the leg names them');
  // unit 2a: a PAIRED conversation's words teach no vault verb WHILE the vault's doors refuse a paired machine (device_road_later) —
  // read from the tree each run: the day that road opens this leg goes red, and the words are asked to teach it there
  const VRUN = read('src/vault-run.js'), VDOOR = read('src/server/vault-run-door.js');
  const roadShut = /device_road_later: 'a run on a paired machine \(a remote conversation, --on\) is not here yet/.test(VRUN) && (VDOOR.match(/if \(caller\.remote(?: \|\| req\.on)?\) \{?\s*(?:note\('device_road_later'\); )?return named\('device_road_later'\)/g) || []).length === 2;
  const pw = [denyWords({ file: '~/.ssh/id_rsa', noticeId: 'n', act: 'read', machine: 'build-box' }), denyWords({ file: '~/.ssh/id_rsa', noticeId: 'n', act: 'name', machine: 'build-box' }), denyWords({ file: '~/.ssh/id_rsa', noticeId: 'n', saidNo: true, machine: 'build-box' })];
  ok(roadShut && pw.every((w) => judge(w).verbs.length === 0 && /does not reach build-box yet/.test(w)), 'a paired conversation\'s words name no vault verb and say the vault does not reach that machine — while the vault\'s request and run doors refuse a paired machine by name (device_road_later, read from the tree)', { roadShut, pw });
  ok(judge(pw[0] + ' vibespace-vault run').verbs.length === 1, 'RED (a vault verb planted in the paired words): the leg sees it');
}

console.log('§8 no content, nothing billed');
{
  const files = [MATCH_REL, ENGINE_REL, 'src/routes/sign-in-notice.js'].map((f) => [f, read(f).split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).join('\n')]);
  const bad = files.filter(([, s]) => /deliverToConversation|spendReason|\.wake\(|setInterval|readFileSync|readFile\(|createReadStream/.test(s)).map(([f]) => f);
  ok(bad.length === 0, 'the matcher, the engine and the doors deliver nothing, wake nothing, name no spend reason, read no file and run no timer', bad);
  const EN = require(path.join(REPO, ENGINE_REL)), T = todos(), lines = [];
  const e = EN.create({ userTodos: T, grants: () => GS.create({ memory: true }), log: (l) => lines.push(l) });
  e.verdict(A, { tool: 'Bash', kind: 'ssh', file: '~/.ssh/id_rsa' });
  const said = JSON.stringify([...T.items.values()]) + lines.join('\n');
  ok(!said.includes(SECRET) && /~\/\.ssh\/id_rsa/.test(said), 'the card and the journal say the path word and the tool — no command text reaches them (the hub never had it)');
}

console.log('§9 the look (r7117): the file word is PLAIN on every surface; «Always» has its own end words; the «Seen» sentence does not repeat the file');
{
  // the row renderer (src/lib/user-todos-row.js renderRow — the tray, the chat card, its band, the resolved rows) drawn with a stand-in document
  const noop = () => { };
  const mkEl = () => ({ dataset: {}, className: '', innerHTML: '', querySelector: () => null, querySelectorAll: () => [], appendChild: noop, addEventListener: noop, setAttribute: noop, classList: { add: noop, remove: noop, toggle: noop }, style: {} });
  globalThis.window = globalThis; globalThis.addEventListener = globalThis.addEventListener || noop; globalThis.removeEventListener = globalThis.removeEventListener || noop;
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem: noop, removeItem: noop };
  globalThis.document = globalThis.document || { createElement: mkEl, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: noop, removeEventListener: noop, documentElement: { style: {}, lang: 'en' }, body: mkEl(), head: mkEl() };
  const R = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-row.js')).href);
  const ctx = { t: (x, p) => (p ? x.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : x), wordsOf: (i) => i.text, detailOf: (i) => i.detail, nameFor: () => 'Lane Q', replyState: () => ({ show: false }) };
  const TEXT = 'Lane Q tried to read an SSH key: ~/.ssh/id_picture', DETAIL = 'Seen: Read. The step did not run. See ~/.ssh/id_picture.';
  const row = (type, extra = {}) => R.renderRow({ item: { id: 'ut-s', text: TEXT, detail: DETAIL, urgency: 'urgent', ...(type ? { action: { type, askId: 'a1', kind: 'ssh', noticeId: 'ssh-1' } } : {}), createdAt: Date.now(), ...extra }, ...(extra.status === 'done' ? { resolved: true } : {}) }, ctx).innerHTML;
  const open = row('sign-in-ask'), done = row('sign-in-ask', { status: 'done', resolvedBy: 'always', resolvedAt: Date.now() });
  ok(!/fy-link/.test(open) && !/fy-link/.test(done) && /~\/\.ssh\/id_picture/.test(open) && /~\/\.ssh\/id_picture/.test(done), '(1) the card\'s file word is PLAIN TEXT — open and resolved — never a pressable path (no press opens a key file)', { open: open.slice(0, 400) });
  const linked = row(null);
  ok(/fy-link/.test(linked) && /~\/\.ssh\/id_picture/.test(linked), 'RED (today\'s link — the same words on an item whose row does not declare plainWords): the file word is drawn as a pressable path', { linked: linked.slice(0, 400) });
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  ok(FA.plainWordsOf('sign-in-ask') === true && FA.plainWordsOf('hub-act-ask') === false && R.plainOf({ action: { type: 'sign-in-ask' } }) === true, 'the registry row DECLARES it (plainWords) and the renderer reads the declaration — no branch on the type');
  const IW = read('src/lib/inbox-window.js');
  ok(IW.includes("wordsInto(c.title, v.title, fieldWhole(it, 'text', v.title), plainOf(it));") && IW.includes("else wordsInto(c.detail, v.detail, fieldWhole(it, 'detail', v.detail), plainOf(it));") && /function wordsInto\(el, src, whole = false, plain = false\) \{\n  if \(plain\) \{ el\.textContent = String\(src \|\| ''\); return; \}/.test(IW), 'the For-you window draws the same item\'s title and detail as plain text too (textContent — never the link renderer)');
  // (2) «Always» has its own end words in both dictionaries — never the raw code on a Chinese page
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  ok(R.resolvedByText('always', ctx.t, { id: 'ut-s', status: 'done', resolvedBy: 'always', resolvedAt: Date.now(), action: { type: 'sign-in-ask', askId: 'a1', kind: 'ssh' } }) === 'allowed for this conversation' && new RegExp(String.raw`\n  "allowed for this conversation": "${zhLike('allowed for this conversation').source}"`).test(zh) && /\n  "allowed for this conversation": "/.test(ja), '(2) a resolved card\'s «Always» reads «allowed for this conversation» (zh 已对这个会话允许) — never «always»');
  ok(R.resolvedByText('always', ctx.t, { action: { type: 'nothing-declared' } }) === 'always', 'RED (a row with no end words): the raw code «always» is what the page would draw');
  // (3) the «Seen» sentence: the title names the file, the sentence names the tool
  const EN = require(path.join(REPO, ENGINE_REL)), T9 = todos();
  EN.create({ userTodos: T9, grants: () => GS.create({ memory: true }), now: () => 1 }).verdict(A, CALL);
  const it9 = [...T9.items.values()][0];
  ok(/~\/\.ssh\/id_rsa/.test(it9.text) && !it9.detail.includes('~/.ssh') && it9.i18n.detail[0].key === 'Seen: {tool}. The step did not run. The agent was told to use the vault instead (a key stored there is used for a command without being read).' && !('file' in it9.i18n.detail[0].params), '(3) the title names the file once; the «Seen» sentence names the tool alone (one long word, not three, on a phone)', { text: it9.text, detail: it9.detail });
}

for (const d of roots) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
report();
