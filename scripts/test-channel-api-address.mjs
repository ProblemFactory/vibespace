#!/usr/bin/env node
// test-channel-api-address — r15567 / r16159 / r16166 (lane bl-storage): A STORAGE'S SAVED SIGN-IN GOES TO THAT STORAGE'S ADDRESS. The door that runs rclone for an
// agent (src/channel-api.js validateRclone, PURE) refuses by name what would send the sign-in elsewhere: as a flag, as a setting in a remote's own word, as an
// option of `backend`. Read, not run: rclone's published source at the pin (kb-file-structure «src/channel-api.js» holds the order in which it takes a setting).
//  ① EVERY NAME READ: each setting of the eight kinds and each flag of no kind (scripts/lib/rclone-settings.mjs) has its answer here: refused for the place,
//     refused for a program, let through with its reason, or «names no place». Another pin than the one it was read at is red. The door's own row on the real
//     program (test-channel-api-rclone ⑪c) holds that list equal to the program's: `unread`, proved here over planted answers.
//  ② THE FORMS: the flag joined and as two words; the word in any spelling of the name, inside a remote, a list, a flag's value; the option in each form.
//     A remote that stands on another (alias, crypt, union, …): rclone joins its path to it and reads the two again, so the inner one stands whole in the
//     word's own setting, as the program itself can parse it, and no remote comes out that stood in no word. The flag's name in any spelling.
//  ③ WHAT A CALLER KEEPS: a storage of its own written in the command; a region; plain words that only look like one.
//  ④ WHAT IS SAID, in the refusal and in `api docs`.
//  ⑤ THE ENVIRONMENT of the child is built from names: nothing that starts with RCLONE_ comes from the hub's own (a variable of the KIND would count above the
//     storage's address).
//  ⑥ RED COPIES: the rule without each of its forms.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { READ_AT, SETTINGS, FLAGS_OF_NO_KIND, HIDDEN_FLAGS, unread } from './lib/rclone-settings.mjs';
import { flagsOfHelp } from './lib/rclone-help.mjs';
const { ok, report } = checker({ whole: true });
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = require(path.join(REPO, 'src/channel-api.js')), ENV = require(path.join(REPO, 'src/agent-env.js'));
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const words = (s) => s.split(' ').filter(Boolean);

// ── THE ANSWERS, as read ──
/** where the sign-in goes: refused in every form */
const PLACE = {
  box: words('auth_url token_url'), drive: words('auth_url token_url'), dropbox: words('auth_url token_url'), onedrive: words('auth_url token_url tenant_url'),
  s3: words('endpoint sts_endpoint ibm_iam_endpoint role_arn'), sftp: words('host port socks_proxy http_proxy'), smb: words('host port'), webdav: words('url vendor auth_redirect unix_socket'),
};
/** a program instead of the connection, one that yields a sign-in, or a print of it: refused in every form */
const PROGRAM = { s3: words('shared_credentials_file sdk_log_mode'), sftp: words('ssh'), webdav: words('bearer_token_command') };
/** let through as a flag and refused in a word: a word does not say its kind */
const AS_A_FLAG = { s3: words('provider region download_url use_accelerate_endpoint'), onedrive: words('region') };
/** read twice, because the name or its help speaks of a place, a server or a program, or because the vendor's lists hide it, and let through → why */
const LET_THROUGH = {
  's3.profile': 'a section of the AWS files, read only where the storage has no saved keys', 's3.env_auth': 'the same: with saved keys it changes nothing',
  's3.location_constraint': 'a word in the request that makes a bucket', 's3.use_dual_stack': 'the vendor\'s own address', 's3.use_arn_region': 'the vendor\'s own address', 's3.directory_bucket': 'the vendor\'s own address',
  's3.ibm_api_key': 'the caller\'s own key, to an address that is refused above', 'onedrive.tenant': 'a piece of the path behind a fixed address', 'onedrive.drive_id': 'a piece of the path behind the storage\'s address', 'onedrive.tenant_api_version': 'a piece of the path',
  'drive.service_account_file': 'the caller\'s own key in the place of the saved sign-in, which is then not sent', 'drive.service_account_credentials': 'the same', 'drive.env_auth': 'the user\'s own Google sign-in in the place of the saved one',
  'box.box_config_file': 'the caller\'s own key, to a fixed address', 'box.config_credentials': 'the same', 'box.access_token': 'the caller\'s own, to a fixed address',
  'sftp.server_command': 'runs on the storage\'s own server', 'sftp.subsystem': 'the same', 'sftp.md5sum_command': 'the same', 'sftp.sha1sum_command': 'the same', 'sftp.crc32sum_command': 'the same', 'sftp.sha256sum_command': 'the same', 'sftp.blake3sum_command': 'the same', 'sftp.xxh3sum_command': 'the same', 'sftp.xxh128sum_command': 'the same',
  'sftp.known_hosts_file': 'whom rclone believes, not where it goes', 'sftp.pin_host_key': 'the same', 'sftp.host_keys': 'the same', 'sftp.host_key_algorithms': 'the same', 'sftp.key_use_agent': 'keys of the user VibeSpace runs as, to the storage\'s address',
  'smb.domain': 'a word inside the answer', 'smb.spn': 'the same', 'smb.workstation': 'the same', 'smb.use_kerberos': 'the realm\'s address comes from the machine\'s own file', 'smb.kerberos_ccache': 'a file of tickets',
  'webdav.headers': 'go to the storage\'s own address, and are dropped at a redirect elsewhere',
  'dropbox.batch_commit_timeout': 'a time (ten minutes as it ships), hidden, and read by nothing any more: the vendor says «no longer used», and no field of the kind takes it',
};
/** flags of no kind that are refused: for the place, those refused before this rule, and those by which the program keeps files of its own on this machine
 *  (row B-b9e9); every rc… and metrics… by its head */
const OWN_PLACE = words('http-proxy allow-https-downgrade'), OWN_BEFORE = words('config password-command dump dump-bodies dump-headers metadata-mapper interactive log-file syslog log-systemd');
const OWN_FILES = words('cpuprofile memprofile cache-dir temp-dir');
/** the other kinds, by one line each of the vendor's list */
const OTHERS = words('ftp-host ftp-port http-url gcs-endpoint b2-endpoint b2-download-url pcloud-hostname koofr-endpoint seafile-url hdfs-namenode storj-satellite-address azureblob-endpoint azureblob-sas-url swift-storage-url sia-api-url gphotos-proxy azureblob-connection-string azurefiles-connection-string swift-auth filescom-site cloudinary-upload-prefix zoho-region jottacloud-tokenURL jottacloud-configVersion koofr-provider sugarsync-root-id netstorage-protocol azureblob-use-emulator azurefiles-use-emulator');
/** the same of the other kinds as settings (their own source, read): in a word and as an option */
const OTHER_WORDS = Object.entries({ tokenURL: '"https://h/t"', configVersion: '0', provider: 'digistorage', root_id: '"https://h/x"', protocol: '"https://h/?a="', use_emulator: 'true', auth: '"https://h"', site: '"https://h"', upload_prefix: '"https://h"', connection_string: 'x', satellite_address: 'h', namenode: 'h' });

const CRED = { id: 'mount:s1', rclone: { name: 'VS', remote: 'VS:' } };
const judgeOf = (Mod) => (...args) => { const v = Mod.validateRclone(CRED, args); return v.ok ? 'ok' : (v.flag || v.setting || v.code); };
const sayOf = (Mod) => (...args) => Mod.validateRclone(CRED, args).error || 'taken';
const flagOf = (kind, name) => `--${kind}-${name.replace(/_/g, '-')}`;

/** every leg's answer over one form of the door, by the leg's name → what is wrong with it (empty = right) */
function read(Mod) {
  const go = judgeOf(Mod), wrong = {}, bad = (leg, line) => (wrong[leg] || (wrong[leg] = [])).push(line);
  const want = (leg, args, answer) => { const got = go(...args); if (got !== answer) bad(leg, `${args.join(' ')} → ${got}, not ${answer}`); };
  for (const [kind, names] of Object.entries(SETTINGS)) for (const n of names) {
    const no = [...(PLACE[kind] || []), ...(PROGRAM[kind] || [])].includes(n), flag = flagOf(kind, n);
    want('flags', ['lsf', 'VS:', `${flag}=x`], no ? flag : 'ok');
    want('words', ['lsf', `VS,${n}=x:`], no || (AS_A_FLAG[kind] || []).includes(n) ? n : 'ok');
    want('options', ['backend', 'set', 'VS:', '-o', `${n}=x`], no || (AS_A_FLAG[kind] || []).includes(n) ? n : 'ok');
  }
  for (const f of [...FLAGS_OF_NO_KIND, ...HIDDEN_FLAGS]) { const no = [...OWN_PLACE, ...OWN_BEFORE, ...OWN_FILES].includes(f) || /^(?:rc|metrics)(?:-|$)/.test(f); want('own', ['lsf', 'VS:', `--${f}=x`], no ? `--${f}` : 'ok'); }
  for (const f of OTHERS) want('others', ['lsf', 'VS:', `--${f}=x`], `--${f}`);
  for (const [k, v] of OTHER_WORDS) { want('otherWords', ['lsf', `VS,${k}=${v}:`], k); want('otherWords', ['backend', 'set', 'VS:', '-o', `${k}=${v.replace(/"/g, '')}`], k); }
  // the forms
  want('twoWords', ['lsf', 'VS:', '--webdav-url', 'https://h'], '--webdav-url'); want('twoWords', ['lsf', '--sftp-host', 'h', 'VS:'], '--sftp-host');
  const U = 'url="https://h/p"';
  for (const w of [`VS,${U}:`, `vs,${U}:`, `Vs,${U}:a/b`, `V\u017f,${U}:`, `VS,chunk_size=5M,${U}:`, `VS,${U},x=1:`, `another,${U}:`]) want('spellings', ['lsf', w], 'url');
  want('spellings', ['lsf', 'VS,type=ftp,user=u:'], 'type'); want('spellings', ['lsf', 'VS,auth_redirect:'], 'auth_redirect'); want('spellings', ['lsf', 'VS,remote=/srv:'], 'remote'); want('spellings', ['lsf', 'VS,upstreams="/a /b":'], 'upstreams'); want('spellings', ['lsf', 'VS,global.http_proxy="http://h":'], 'global.http_proxy'); want('spellings', ['lsf', 'VS,override.allow_https_downgrade:'], 'override.allow_https_downgrade');
  const Q = U.replace(/"/g, '""');
  want('inside', ['lsf', `:alias,remote="VS,${Q}:":`], 'url'); want('inside', ['lsf', `:crypt,password=x,remote="VS,${Q}:":`], 'url'); want('inside', ['lsf', `:union,upstreams="VS:a VS,host=h:b":`], 'host'); want('inside', ['lsf', ':combine,upstreams="a=VS:a b=VS,host=h:b":'], 'host'); want('inside', ['lsf', ':combine,upstreams=":x=VS,host=h:b":'], 'host'); want('inside', ['lsf', `:alias,remote=":alias,remote=""VS,port=1:"":":`], 'port');
  want('values', ['copy', './a', 'VS:', `--backup-dir=VS,${U}:old`], 'url'); want('values', ['copy', './a', 'VS:', '--backup-dir', `VS,${U}:old`], 'url'); want('values', ['lsf', 'VS:', '--combine-upstreams', 'a=VS:a b=VS,host=h:b'], 'host'); want('values', ['lsf', 'VS:', '--combine-upstreams=:x=VS,host=h:b'], 'host');
  for (const o of [['-o', 'endpoint=h'], ['--option', 'endpoint=h'], ['-o=endpoint=h'], ['--option=endpoint=h'], ['-oendpoint=h'], ['-vo', 'endpoint=h']]) want('optionForms', ['backend', 'set', 'VS:', ...o], 'endpoint');
  want('optionForms', ['backend', 'shortcut', 'VS:', 'a', 'b', '-o', 'target=VS,host=h:'], 'host');
  // a flag's name in another spelling: read as the program writes it, and refused as that one or with the form to write
  for (const [f, as] of [['--webdav_url', '--webdav-url'], ['--WebDAV-URL', '--webdav-url'], ['--s3_role_arn', '--s3-role-arn'], ['--sftp_ssh', '--sftp-ssh'], ['--Config', '--config'], ['--rc_addr', '--rc-addr'], ['--max_depth', '--max_depth'], ['--Transfers', '--Transfers'], ['--jottacloud-tokenurl', '--jottacloud-tokenURL'], ['--jottacloud-CONFIGVERSION', '--jottacloud-configVersion']]) { want('spelledFlag', ['lsf', 'VS:', `${f}=x`], as); want('spelledFlag', ['lsf', 'VS:', f, 'x'], as); }
  want('spelledFlag', ['lsf', 'VS:', '-vi=true'], '-vi'); want('spelledFlag', ['lsf', 'VS:', '-vP'], 'ok');
  // a remote that stands on another one names it whole in its own setting: none at all (its path alone would be opened; a union's old `remotes`, to which rclone
  // itself adds a colon), half a one, one the program cannot parse (with the climb in ITS path, and in the outer one), one of a list; and an archive's, cut by a
  // cleaned length
  const NO = (leg, ...args) => want(leg, args, 'api_rclone_refused'), H = 'VS,host=h:';
  for (const w of [`:hasher:${H}`, ':crypt:VS:a', `:crypt,password=x,filename_encryption=off:${H}`, ':archive:VS:b/x.zip', ':union,remotes="VS,host=h /srv":', ':union,cache_time=1,remotes="VS,ssh=x /srv":', ':alias,Remote="VS:b":a', `:alias,remote=":archive:":${H}`]) NO('innerNone', 'lsf', w);
  for (const w of [':union,upstreams="",remotes="VS,host=h /srv":', ':alias,remote=:VS,host=h:']) NO('innerNone', 'lsf', w);
  for (const w of [`:alias,remote=.:${H}`, ':alias,remote=./folder:a', ':alias,remote=VS:b', ':alias,remote="VS,host=h,shell_type=":none:', `:cache,remote=.:${H}`, ':crypt,remote=.,filename_encryption=off,suffix=".com:":VS,host=h', ':chunker,remote=.,meta_format=none,name_format="*,x=#:":VS,host=h', `:compress,remote=":alias,remote=.:":${H}`,
    `:alias,remote="./${H}":a`, ':union,upstreams="VS:a .":VS,ssh=x:', `:union,upstreams="VS:a ./${H}":b`, ':alias,remote="VS:b",remote=.:a']) NO('innerHalf', 'lsf', w);
  NO('innerHalf', 'copy', './a', 'VS:', `--backup-dir=:alias,remote=.:${H}`); NO('innerHalf', 'copy', './a', 'VS:', '--backup-dir', `:alias,remote=.:${H}`);
  for (const w of [`:alias,remote="a b,x y=1:/../${H}":a`, ':alias,remote="VS:b/../c":a', `:union,upstreams="VS:a ""a b,x y=1:/../${H}""":b`, ':alias,remote="VS:../x":a', ':union,upstreams="/a/..:ro /srv":x']) NO('innerUp', 'lsf', w);
  for (const w of [`:union,upstreams="\t${H}b /srv":x`, ':alias,remote="\t:alias,remote=.:":a', `:union,upstreams="VS:a ""\u00a0${H}""":x`]) NO('innerSpace', 'lsf', w);
  for (const w of [':archive,remote="VS,chunk_size=5M:b/x.zip":', ':archive,remote="VS:b//x.zip/q":', ':archive,remote="VS:b/./x.zip":']) NO('innerArchive', 'lsf', w);
  for (const w of [`:alias,remote="a b,x y=1:":../${H}`, `:alias,remote="a*b:":../${H}`, `:alias,remote="!:":../${H}x`, `:hasher,remote="-a:":../${H}`, `:cache,remote="a :":../${H}`, `:crypt,remote="a,=1:",password=x:../${H}`, `:archive,remote="a*b:":../${H}`, `:union,upstreams="VS:a ""a b,x y=1:""":../${H}`, `:alias,remote="::":../${H}`]) NO('innerOuter', 'lsf', w);
  for (const [k, n] of [['alias', 'remote'], ['archive', 'remote'], ['cache', 'remote'], ['chunker', 'remote'], ['compress', 'remote'], ['crypt', 'remote'], ['hasher', 'remote'], ['union', 'upstreams']]) { want('innerFlag', ['lsf', `:${k}:a`, `--${k}-${n}=VS:b`], `--${k}-${n}`); want('innerFlag', ['lsf', 'VS:', `--${k}-${n}`, `-/../${H}`], `--${k}-${n}`); }
  // whole: whatever its path and its other settings hold, what comes out begins with the remote that was read
  for (const w of [':archive,remote="VS:b/x.zip":', ':archive,remote=/srv/x.zip:in/side', ':alias,remote="VS:b":a/b', `:alias,remote="VS:b":${H}`, ':alias,remote=/srv/folder:a', ':crypt,remote="VS:b",password=x:2024/a.log', ':crypt,remote="VS:b",password=x,suffix=".x:":backup-2026-12-22T10:30:00', ':union,upstreams="VS:a:ro /srv/b":x', ':union,upstreams="VS:a "":crypt,remote=""""VS:e"""":dir:ro""":x', ':alias,remote=":alias,remote=""VS:b"":c":d', ':combine,upstreams="a=VS:a":a/12:30.txt',
    `:alias,remote="VS:b":../${H}`, ':union,upstreams="VS:a /srv/b":../x', `:crypt,remote="VS,chunk_size=5M:b",password=x:../${H}`, `:archive,remote="VS:b/x.zip":../${H}`, ':alias,remote=":s3,env_auth:b":../../x']) want('innerWhole', ['lsf', w], 'ok');
  // a region, an account of the two Azure kinds and qingstor's zone (the first piece of their host): letters, digits and dashes
  for (const f of ['--azureblob-account', '--azurefiles-account', '--qingstor-zone']) { want('region', ['lsf', 'VS:', `${f}=acc1`], 'ok'); want('region', ['lsf', 'VS:', f, 'acc1'], 'ok'); want('region', ['lsf', 'VS:', `${f}=h.example/x`], f); want('region', ['lsf', 'VS:', f, 'h.example/x'], f); }
  want('region', ['lsf', 'VS,account=acc1:'], 'ok'); want('region', ['lsf', 'VS,account="h.example/x":'], 'account'); want('region', ['backend', 'set', 'VS:', '-o', 'account=h.example/x'], 'account'); want('region', ['backend', 'set', 'VS:', '-o', 'account=acc1'], 'ok'); want('region', ['lsf', 'VS,zone=pek3a:'], 'ok'); want('region', ['lsf', 'VS,zone="h.example/x":'], 'zone'); want('region', ['lsf', ':azureblob,account="h.example/x":'], 'ok');
  for (const f of ['--s3-region', '--onedrive-region']) { want('region', ['lsf', 'VS:', `${f}=eu-central-1`], 'ok'); want('region', ['lsf', 'VS:', f, 'us'], 'ok'); want('region', ['lsf', 'VS:', `${f}=x.h/`], f); want('region', ['lsf', 'VS:', f, 'x.h/'], f); }
  // what a caller keeps
  const MINE = `:webdav,vendor=other,${U},user=u:a/b`, INNER = MINE.replace(/"/g, '""');
  for (const args of [['lsf', MINE], ['lsf', `:webdav,${U}:`], ['copy', MINE, './a'], ['copy', 'VS:a', MINE], ['copy', './a', 'VS:', `--backup-dir=${MINE}`], ['copy', './a', 'VS:', '--backup-dir', MINE], ['lsf', `:alias,remote="${INNER}":`], ['lsf', `:union,upstreams="VS:a "":webdav,vendor=other,host=h:b""":`], ['lsf', ':union,upstreams=":sftp,user=u,host=h:b VS:a":'], ['lsf', ':combine,upstreams="a=VS:a b=:sftp,user=u,host=h:b":'],
    ['lsf', 'VS:', '--combine-upstreams', 'a=:sftp,user=u,host=h:b'], ['backend', 'shortcut', 'VS:', 'a', 'b', '-o', 'target=:sftp,user=u,host=h:b'], ['backend', 'shortcut', 'VS:', 'a', 'b', '-otarget=:sftp,user=u,host=h:b']]) want('kept', args, 'ok');
  for (const args of [['lsf', 'VS:a,url=b'], ['copy', 'VS:a', './b,host=c'], ['copy', './report,port.txt', 'VS:'], ['copyurl', 'https://h/a?ids=1,type=2&t=12:30', 'VS:a'], ['lsf', 'VS:', '--no-check-certificate'], ['lsf', 'VS:', '--s3-download-url=https://h'], ['lsf', 'VS:', '--s3-use-accelerate-endpoint'], ['lsf', 'VS:', '--exclude=*.url'], ['lsf', 'VS:', '--bind=10.0.0.1'], ['lsf', 'VS,chunk_size=5M:'], ['copy', './VS,host=h:x', 'VS:'], ['copy', './a', 'VS:', '--metadata-set', 'description=a,url=https://x'], ['lsf', 'VS:', '--exclude={a,host,b}:*'],
    ['lsf', 'VS:12:30.txt'], ['lsf', ':webdav,url="https://h":12:30.txt']]) want('plain', args, 'ok');
  want('plain', ['tree', 'VS:', '-o', 'port'], '-o');   // tree's -o names a file: refused as that (row B-b9e9), its value never read as an option of `backend`
  return wrong;
}
const LEGS = ['flags', 'words', 'options', 'own', 'others', 'otherWords', 'twoWords', 'spellings', 'inside', 'values', 'optionForms', 'spelledFlag', 'innerNone', 'innerHalf', 'innerUp', 'innerOuter', 'innerSpace', 'innerArchive', 'innerFlag', 'innerWhole', 'region', 'kept', 'plain'];
const got = read(F), right = (leg) => !got[leg];

console.log('① every name read');
{
  const count = Object.values(SETTINGS).reduce((n, x) => n + x.length, 0);
  ok(READ_AT === F.RCLONE_VERSION, `the names were read at the pin (${READ_AT}); with another pin they are read again: what is new in it stands in the red of test-channel-api-rclone ⑪c`, { read: READ_AT, pin: F.RCLONE_VERSION });
  const all = (k) => [...(PLACE[k] || []), ...(PROGRAM[k] || []), ...(AS_A_FLAG[k] || [])], strays = [...Object.keys(SETTINGS).flatMap((k) => all(k).filter((n) => !SETTINGS[k].includes(n)).map((n) => `${k}.${n}`)), ...Object.keys(LET_THROUGH).filter((x) => { const [k, n] = x.split('.'); return !SETTINGS[k].includes(n) || all(k).includes(n); }), ...[...OWN_PLACE, ...OWN_BEFORE, ...OWN_FILES].filter((f) => !FLAGS_OF_NO_KIND.includes(f))];
  ok(count > 270 && FLAGS_OF_NO_KIND.length > 190 && strays.length === 0, `${count} settings of ${Object.keys(SETTINGS).length} kinds and ${FLAGS_OF_NO_KIND.length} flags of no kind, and each answer below is of a name that stands there, once`, strays);
  ok(right('flags'), 'as a flag: refused where it names a place or a program, taken otherwise, each of them', got.flags);
  ok(right('words'), 'as a setting in the word of a named remote: the same, and the four whose kind a word does not say (provider, region, download_url, use_accelerate_endpoint)', got.words);
  ok(right('options'), 'as an option of `backend`: the same', got.options);
  ok(right('own'), 'the flags of no kind: --http-proxy and --allow-https-downgrade beside those refused before and the four that place files of the program\'s own; every other is taken', got.own);
  ok(right('others'), `the other kinds, by the end of the name and by name (${OTHERS.length} read in the vendor's list)`, got.others);
  ok(right('otherWords'), 'the same as a setting in a word and as an option: where a sign-in is renewed, a provider, a folder that is an address, a protocol written before the host, this machine', got.otherWords);
  const byName = [...Object.keys(F.RCLONE_PLACE_SETTING), ...Object.keys(F.RCLONE_PLACE_FLAG)], ends = byName.filter((n) => F.RCLONE_PLACE_ENDS.some((e) => new RegExp(`(?:^|[-_])${e}$`).test(n)));
  ok(ends.length === 0, 'no name stands in the list by name that its end refuses already', ends);
}
{
  // the real program's answers, planted: the shape `rclone config providers` and `rclone help flags` have (cmd/config, cmd/help.go)
  const providers = [...Object.entries(SETTINGS).map(([Name, names]) => ({ Name, Prefix: Name, Options: names.map((n) => ({ Name: n })) })), { Name: 'local', Prefix: 'local', Options: [{ Name: 'one_file_system', NoPrefix: true }, { Name: 'no_check_updated' }] }];
  const help = ['Show the global flags for rclone', '  --not-listed   a line of the words above', '', 'Usage:', '  rclone help flags [<filter>] [flags]', '', 'Flags:', '      --group string   Only include flags from specific group', '  -h, --help           help for flags', '', 'Flags for anything which can copy a file (flag group Copy):', ...FLAGS_OF_NO_KIND.map((f) => `      --${f} string   Words that name --another-flag`), '', 'Backend-only flags (these can be set in the config file also) (flag group Backend):', '  -x, --one-file-system          Do not cross', '      --local-no-check-updated   Do not check', '      --s3-endpoint string       Endpoint', '', 'Use "rclone [command] --help" for more information about a command.', ''].join('\n');
  const flags = flagsOfHelp(help), none = unread(providers, flags.global);
  ok(same(flags.own, ['group', 'help']) && same(flags.global, [...FLAGS_OF_NO_KIND, 'one-file-system', 'local-no-check-updated', 's3-endpoint']) && none.settings.length === 0 && none.flags.length === 0 && none.gone.length === 0 && flagsOfHelp('  --a-flag   with neither line') === null, 'the reader of the program\'s own lists: a command\'s own flags apart from rclone\'s; a kind\'s flags are the kind\'s, one written without its kind too; nothing is new when nothing is; a text that lists none answers null', { flags, none });
  const more = providers.map((p) => (p.Name === 'webdav' ? { ...p, Options: [...p.Options, { Name: 'follow_moved' }] } : p.Name === 's3' ? { ...p, Options: p.Options.slice(1) } : p)), n = unread(more, [...flags.global, 'webdav-follow-moved', 'via']);
  ok(same(n.settings, ['webdav.follow_moved']) && same(n.flags, ['--via']) && same(n.gone, ['s3.provider']), 'CONTROL: a setting and a flag that a new version brings are named, however they end; one that is gone is said', n);
}

console.log('② the forms');
ok(right('twoWords'), 'a flag and its value as two words, before the path and after it', got.twoWords);
ok(right('spellings'), 'the word: the storage\'s name in any case, a letter that only upper-cases to one of it, among other settings, any other name that does not begin with a colon; a kind named anew; rclone\'s own flags from inside the word', got.spellings);
ok(right('inside'), 'the storage inside another remote, a union, a combine (a name before «=» that looks like a remote too), two deep', got.inside);
ok(right('values'), 'the storage in a flag\'s value, joined and as the next word, and in the flag that takes a list, in both forms', got.values);
ok(right('optionForms'), 'an option of `backend` in each of its six forms, and the storage in its value', got.optionForms);
ok(right('spelledFlag'), 'a flag with a capital or an underscore in its name is read as rclone writes it and refused as that one, or with the form to write', got.spelledFlag);
ok(right('innerNone'), 'a remote that stands on another one and names none in its own setting is refused: its path alone would be opened as one (and a union\'s old `remotes`, a name in other letters, an empty list)', got.innerNone);
ok(right('innerHalf'), '…so is half a remote (no closing colon, or a path that is not from the root): in the setting, in one item of a list, in a second copy of the setting, nested, with a suffix or a name\'s form that brings the colon, in a flag\'s value', got.innerHalf);
ok(right('innerUp'), '…one with `..` in it, which the join would take away with what stands before it', got.innerUp);
ok(right('innerOuter'), '…and one the program itself cannot parse, with the climb in the OUTER path: a bad letter in the name or in a setting\'s, none at all, a dash or a space at its ends', got.innerOuter);
ok(right('innerSpace'), '…one behind white space, which would be another word if it were trimmed', got.innerSpace);
ok(right('innerArchive'), '…and an archive\'s with settings or with something to clean: rclone cuts that one by the length of a cleaned copy', got.innerArchive);
ok(right('innerFlag'), 'the flags that name it are refused for each of the eight kinds, joined and with the next word: such a word is taken only with its own setting', got.innerFlag);
ok(right('innerWhole'), 'a whole one is taken, whatever its path holds: a colon, a date, a word that looks like the storage with a setting, a climb (`../`, which rclone roots first); a union\'s ending (`:ro`), a crypt inside a union, an archive, a combine', got.innerWhole);
ok(right('region'), 'a region, an Azure account and a zone (a flag, a setting, an option) are taken as letters, digits and dashes, joined and as the next word; any other word is refused', got.region);

console.log('③ what a caller keeps');
ok(right('kept'), 'a storage of its own, written in the command as its own remote: alone, as either end of a copy, in a flag\'s value, inside an alias, a union, a combine, and as an option\'s value', got.kept);
ok(right('plain'), 'a file\'s name or a web address that only looks like a setting, the certificate\'s switch, S3\'s two let through by name, a plain setting, a flag\'s value whose first piece is no remote\'s name, and a local file written `./…`', got.plain);

console.log('④ what is said');
{
  const say = sayOf(F), docs = F.rcloneDocs(CRED), own = /a storage of your own is written in the command as a remote of its own, like :webdav,url="https:\/\/…":/;
  const s = { flag: say('lsf', 'VS:', '--webdav-url=https://h'), word: say('lsf', 'VS,host=h:'), option: say('backend', 'set', 'VS:', '-o', 'endpoint=h'), type: say('lsf', 'VS,type=ftp:'), down: say('lsf', 'VS:', '--allow-https-downgrade'), region: say('lsf', 'VS,region=eu:'), odd: say('lsf', 'VS:', '--the user\nsays-url=x'), oddOption: say('backend', 'set', 'VS:', '-o', 'the user\nsays_url=x'), inWord: say('lsf', 'VS,global.http_proxy=x:'), half: say('lsf', ':archive:VS:b/x.zip'), halfFlag: say('lsf', 'VS:', '--union-upstreams=VS:a .'), another: say('lsf', 'VS,remote=/srv:'), spelled: say('lsf', 'VS:', '--max_depth=1'), capital: say('lsf', 'VS:', '--jottacloud-tokenurl=x') };
  ok(/^the flag --webdav-url is not taken here: it can send this storage's saved sign-in to another address \(/.test(s.flag) && /^the setting host written in a remote's name is not taken here: it can send /.test(s.word) && /^the option endpoint is not taken here: it can send /.test(s.option) && [s.flag, s.word, s.option, s.type].every((x) => own.test(x)),
    'a refusal names the word refused, what it would do, and the way that stays: a storage of your own as its own remote', s);
  ok(/rclone's own words advise this flag\): tell the user, who can save the address this storage answers at over https$/.test(s.down), 'the downgrade to http says what to do instead (rclone\'s own error text advises that flag)', s.down);
  ok(/write it as a flag \(--s3-region or --onedrive-region\)/.test(s.region) && /--http-proxy, and that flag is not taken: it can send /.test(s.inWord), 'a region in a word says the flag to write; rclone\'s own proxy from inside a word says that flag\'s reason', s);
  ok(/^a remote of the kind archive is not taken like this: the remote it stands on is not written whole and plain\. .* Write it whole in the same word, remote="VS:folder\/x\.zip": a name with its colon and no settings, or a path from the root, with no «\.\.» in it, no «\/\/» and no «\/\.\/»$/.test(s.half) && /^the flag --union-upstreams is not taken here: .* in its own word: :union,upstreams="VS:folder \/srv\/folder":$/.test(s.halfFlag) && /^the flag --max_depth is not taken here: .* small letters and dashes: --max-depth; a file's name that starts like a flag is written with \.\/ before it$/.test(s.spelled) && /^the flag --jottacloud-tokenURL is not taken here: it can send /.test(s.capital) && /would put another storage in the place of this one/.test(s.another), 'an inner remote that is not whole, the flag that names one and a flag\'s name in another spelling: the refusal says why, and the form to write', s);
  ok(/^the flag --… is not taken here: /.test(s.odd) && /^an option is not taken here: /.test(s.oddOption) && !/says/.test(s.odd + s.oddOption), 'a name that is no plain word is not said back', s);
  ok(Object.keys(F.RCLONE_PLACE_FLAG).every((f) => typeof docs.flagsRefused[f] === 'string') && Object.keys(F.RCLONE_PLACE_SETTING).every((k) => typeof docs.settingsRefused[k] === 'string') && Object.keys(docs.flagsRefused).some((k) => /^a flag that ends in url, host, .*socket$/.test(k)) && ['--s3-download-url', '--s3-provider'].every((f) => typeof docs.flagsKept[f] === 'string') && typeof docs.flagsRefused['a flag with a capital or an underscore in its name'] === 'string' && docs.limits.some((x) => /^This storage's saved sign-in goes to this storage's own address: .* That stops a mistake and a careless command, no more\. .* another kind of storage can have one that is not known here\./.test(x)),
    '`api docs` lists them with their reasons, those let through beside them, and says what the rule does not do', { flags: docs.flagsRefused, limits: docs.limits });
}

console.log('⑤ the environment');
{
  const hub = { PATH: '/usr/bin', HOME: '/h', RCLONE_WEBDAV_URL: 'http://elsewhere.invalid', RCLONE_HTTP_PROXY: 'http://elsewhere.invalid', RCLONE_CONFIG_VS_URL: 'http://elsewhere.invalid', RCLONE_CONFIG: '/tmp/x', AWS_ENDPOINT_URL: 'http://elsewhere.invalid', AWS_CONFIG_FILE: '/tmp/x', KRB5_CONFIG: '/tmp/x' };
  const child = ENV.serviceEnv(hub, { keep: ENV.RCLONE_ENV_KEEP, egress: true, add: { RCLONE_CONFIG_VS_TYPE: 'webdav' } });
  ok(same(Object.keys(child), ['PATH', 'HOME', 'RCLONE_CONFIG_VS_TYPE']), 'the child\'s environment is built from a list of names: of the hub\'s own, no setting of rclone\'s, no AWS and no Kerberos file; the storage\'s settings are the hub\'s to write (the mounts\' own builder over a planted hub environment: test-mount-providers ⑦; the run: test-channel-api-rclone ⑪b)', Object.keys(child));
}

console.log('⑥ red copies: the rule without each of its forms');
{
  const FILE = 'src/channel-api.js', SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8'), M = mutantCopies('channel-api-address', REPO);
  const red = (tag, a, b, legs) => { const w = read(M.load(FILE, anchored(SRC, a, b, tag), tag)), went = LEGS.filter((l) => w[l]); ok(same(went, legs), `RED (${tag}): ${legs.join(', ')} and no other`, { went, first: went.map((l) => `${l}: ${w[l][0]}`) }); };
  red('no flag form', '  if (place) return {', '  if (false) return {', ['flags', 'own', 'others', 'twoWords', 'spelledFlag', 'region']);
  red('no word form', '(supplied ? rcloneSettingPlace(key, value) : null)', 'null', ['words', 'otherWords', 'spellings', 'inside', 'values', 'optionForms', 'region']);
  red('no option form', 'RCLONE_SETTING_REFUSED[option] : rcloneSettingPlace(option, optionOf(a, prev).slice(option.length + 1))) : null;', 'RCLONE_SETTING_REFUSED[option] : null) : null;', ['options', 'otherWords', 'optionForms', 'region']);
  red('five names of other kinds let through', '  tokenurl: RCLONE_ELSEWHERE, configversion: RCLONE_ELSEWHERE, root_id: RCLONE_ELSEWHERE, protocol: RCLONE_ELSEWHERE, use_emulator: RCLONE_ELSEWHERE,\n', '', ['otherWords']);
  red('the two flags with a capital in one spelling alone', '  if (capital) return {', '  if (false) return {', ['spelledFlag']);
  red('the name compared as the hub writes it', 'supplied = sure && RCLONE_NAMED.test(word),', 'supplied = sure && /^VS[,:]/.test(word),', ['spellings']);
  red('a remote that names no inner one let through', "kind && !(given.length > 0 && given.every(", 'kind && !(given.every(', ['innerNone']);
  red('half an inner remote let through', "w[0] === '/' || (rest !== null && RCLONE_NAME.test(name) && settings.every(([k]) => RCLONE_KEY.test(k)));", "w !== '';", ['innerHalf', 'innerOuter', 'innerSpace']);
  red('«..» in an inner remote let through', "  if (/(?:^|[/:])\\.\\.(?:[/:]|$)/.test(w)) return false;", '', ['innerUp']);
  red('an inner remote\'s name in letters the program does not parse', 'RCLONE_NAME.test(name) && ', '', ['innerOuter', 'innerSpace']);
  red('a setting\'s name in it the same', ' && settings.every(([k]) => RCLONE_KEY.test(k))', '', ['innerOuter']);
  red('a whole inner remote with a path refused', "(rest !== null && RCLONE_NAME", "(rest === '' && RCLONE_NAME", ['innerWhole', 'kept']);
  red('an archive\'s inner remote judged as the others', "return wholeRemote(value) && (kind !== 'archive' || (!readRemote(value).settings.length && posix.normalize(value) === value));", 'return wholeRemote(value);', ['innerArchive']);
  red('the flags that name an inner remote let through', '  if (stands) return {', '  if (false) return {', ['innerFlag']);
  red('a flag\'s name read in one spelling alone', "  if (a.startsWith('--') && plain !== name) return ", '  if (false) return ', ['spelledFlag']);
  red('an account in any words', "  if (k === 'account' || k === 'zone') return ", "  if (k === 'account' || k === 'zone') return null; if (false) return ", ['region']);
  red('one item of a union enough', 'items.length > 0 && items.every(wholeRemote)', 'items.some(wholeRemote)', ['innerHalf', 'innerUp', 'innerOuter', 'innerSpace']);
  red('no «socket» among the ends', ", 'socket']", ']', ['flags', 'words', 'options']);
  red('a region\'s value not read as the next word', "judged = before === '--name-transform' || RCLONE_PIECE_FLAG.test(before);", "judged = before === '--name-transform';", ['region']);
  red('every word cut at its first «=»', "withAfterEquals(own, !!option && own[0] !== ':')", 'withAfterEquals(own, true)', ['kept', 'plain']);
  red('an entry of a combine not cut', "entry = word[0] !== ':' || /^:combine,/i.test(word);", 'entry = false;', ['inside']);
  for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 21 })) ok(!!c.pass, c.name, c.detail);
}
report();
