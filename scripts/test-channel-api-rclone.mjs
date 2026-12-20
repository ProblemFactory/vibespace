#!/usr/bin/env node
// test-channel-api-rclone — B-1e09 (主开发 r14128 / r14129 / r14130 / r14146 / r14162, lane lg-providers): A STORAGE USED DIRECTLY,
// rclone over the storage's own remote, on the API access tiers (docs/design-channel-raw-api.md §9). FAST. Split out of
// test-channel-api by 主开发 r14146's ten-second rule (the whole suite read 24 s alone with this section in it).
//  ⑪  PURE src/channel-api.js: every command of the pinned rclone in ONE class, the refused flags, the download and the move judged
//      fail-closed, no shape for a command, the docs' join — each with its red.
//  ⑪a PURE src/api-call-words.js + src/channel-api-card.js: the card SHOWS the command, a command that started has its OWN fate.
//  ⑪b THE DOOR over a stand-in rclone (a node script): the remote in the child's environment, the sealed config, the folder, the mark,
//      the tiers, the card, the pace, the bounds, the ends, the masker, the bounded scan, the Approve in the background, the re-asks,
//      the next start's sweep over a stand-in process table, the CLI's cut and exit status, the wiring's pins — each with its red.
//  ⑪c the real-binary section: only on the box's own row (VS_RCLONE_REAL_ROW=1), at the pinned path; a named skip elsewhere.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const F = require(path.join(REPO, 'src/channel-api.js'));
const ACL = require(path.join(REPO, 'src/channel-acl.js'));
const ORCH = require(path.join(REPO, 'src/server/channel-api.js'));
const CARD = require(path.join(REPO, 'src/channel-api-card.js'));
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''}`); } };
// a red control's product edit, its anchor judged BY NAME (one, exactly) — as test-channel-api judges its own
const mutate = (src, a, b) => { const n = String(src).split(String(a)).length - 1; if (n !== 1) throw new Error(`mutant anchor ${n ? 'not unique' : 'missing'}: ${String(a).slice(0, 80)}`); return String(src).replace(a, b); };
const TEXTS = new Map();
const textOf = (rel) => { let t = TEXTS.get(rel); if (t === undefined) TEXTS.set(rel, t = fs.readFileSync(path.join(REPO, rel), 'utf8')); return t; };
const SRC = textOf('src/channel-api.js');
const OSRC = textOf('src/server/channel-api.js');
const MUT = mutantCopies('channel-api-rclone', REPO);
// the store writer a world is handed: writes in place, at once (a suite's own; the hub's is off the loop)
const LW = () => ({ dirty(file, o = {}) { const b = o.produce ? o.produce() : null; if (b == null) return; if (o.makeDir) fs.mkdirSync(path.dirname(file), { recursive: true }); if (b && typeof b === 'object' && typeof b.append === 'string') { if (o.rotateAt > 0) { let sz = 0; try { sz = fs.statSync(file).size; } catch { } if (sz > 0 && sz + Buffer.byteLength(b.append) > o.rotateAt) fs.renameSync(file, o.rotateTo || file + '.1'); } fs.appendFileSync(file, b.append); if (o.onWritten) o.onWritten(true); return; } const tmp = `${file}.${process.pid}.tmp`; fs.writeFileSync(tmp, b); fs.renameSync(tmp, file); }, flushSync: () => ({ written: [], left: [] }), durable: () => Promise.resolve(true), pending: () => false, owed: () => null, forget() { } });
// the engine as the door reads it: the tier rows in memory (no vendor account here — the storage's road sends nothing to a vendor)
function fakeEngine() {
  const e = { rows: [] };
  e.apiAccounts = () => [];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.apiCredential = () => null;
  return e;
}
// no vendor is ever called on this road: a fetch here is a fault, said
const fetchFn = async (url) => { throw new Error(`no vendor fetch on the storage's road (${String(url).slice(0, 80)})`); };
// THE COMMANDS AS THE BINARY LISTS THEM (主开发 r14189): the block between the line «Available commands:» and the next empty line, alone —
// the usage block above it holds two lines that begin with «rclone» (the 2.369.450 pre-read box row read them as commands). No such
// head, or an empty block, answers null: the census is then a RED, never a skip. The old pattern stays here as the red control's own.
const commandsOfHelp = (help) => {
  const lines = String(help || '').split('\n'), at = lines.findIndex((l) => /^Available commands:\s*$/i.test(l));
  if (at < 0) return null;
  const out = [];
  for (const l of lines.slice(at + 1)) { if (!l.trim()) break; const m = /^\s{2}([a-z0-9]+)\s/.exec(l); if (m) out.push(m[1]); }
  return out.length ? out : null;
};
const commandsOfHelpOld = (help) => (String(help || '').match(/^\s{2}([a-z0-9]+)\s/gm) || []).map((x) => x.trim());
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-chapi-rclone-'));
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] };

console.log('⑪ B-1e09: the PURE lists — every command of the pinned rclone in ONE class; the flags refused by name; the download and the move judged fail-closed (r14130 M1); no shape for a command (M2); the docs\' join (M9)');
{
  const RC = { id: 'mount:s1', rclone: { name: 'VS', remote: 'VS:bucket' } };
  const judge = (Mod, args, paced = []) => Mod.validateRclone(RC, args, { paced });
  const pure = (Mod) => {
    const r = {};
    const all = [...Mod.RCLONE_READ, ...Mod.RCLONE_CHANGE, ...Mod.RCLONE_SENSITIVE, ...Object.keys(Mod.RCLONE_REFUSED)];
    r.oneClass = all.length === 53 && new Set(all).size === 53 && Mod.RCLONE_COMMANDS.length === 53;
    const cs = (a) => { const v = judge(Mod, a); return v.ok ? `${v.cls}${v.sensitive ? `:${v.sensitive}` : ''}` : v.code; };
    r.classes = { lsf: cs(['lsf', 'VS:bucket']), download: cs(['copy', 'VS:bucket/a', './a']), upload: cs(['copy', './a', 'VS:bucket/a']), flagFirst: cs(['copy', '--transfers=2', 'VS:bucket/a', './a']), within: cs(['moveto', 'VS:bucket/a', 'VS:bucket/b']), leaves: cs(['move', 'VS:bucket/a', './a']), moveFlagFirst: cs(['move', '-v', 'VS:bucket/a', 'VS:bucket/b']), settier: cs(['settier', 'STANDARD_IA', 'VS:bucket']), del: cs(['delete', 'VS:bucket/a']), mount: cs(['mount', 'VS:bucket', '/mnt/x']), other: cs(['frobnicate']) };
    // r14130 M1 (MEASURED by the coordinator): the storage answers to its name in ANY case, as a named remote with settings, and through a
    // wrapper written in the command — a copy to each of those is a CHANGE (its destination holds a colon), a move to each is SENSITIVE
    r.spellings = { lower: cs(['copy', 'VS:bucket/a', 'vs:bucket/b']), mixed: cs(['copy', 'VS:bucket/a', 'Vs:bucket/b']), settings: cs(['copy', 'VS:bucket/a', 'VS,x=1:bucket/b']), alias: cs(['copy', 'VS:bucket/a', "':alias,remote=VS:bucket:'"]), moveLower: cs(['moveto', 'VS:bucket/a', 'vs:bucket/b']), moveAlias: cs(['move', 'VS:bucket/a', "':alias,remote=VS:bucket:'"]), dotSlash: cs(['copy', 'VS:bucket/a', './a:b']) };
    const flag = (a, p) => { const v = judge(Mod, ['lsf', 'VS:bucket', ...a], p); return v.ok ? 'ok' : (v.flag || v.code); };
    r.flags = { config: flag(['--config=/tmp/x']), configSpaced: flag(['--config', '/tmp/x']), rc: flag(['--rc-addr=:5572']), dump: flag(['--dump-bodies']), i: flag(['-i']), vi: flag(['-vi']), v: flag(['-v']), vv: flag(['-vv']), F: flag(['-Ftsp']), tps: flag(['--tpslimit=9']), tpsPaced: flag(['--tpslimit=9'], ['--tpslimit', '--tpslimit-burst']), logFile: flag(['--log-file=/tmp/x.log']), logFileSpaced: flag(['--log-file', 'x.log']), syslog: flag(['--syslog']), systemd: flag(['--log-systemd']) };
    r.depth = { ls: !!judge(Mod, ['ls', 'VS:bucket']).depthAdded, lsDeep: !!judge(Mod, ['ls', 'VS:bucket', '--max-depth', '3']).depthAdded, treeLevel: !!judge(Mod, ['tree', 'VS:bucket', '--level=2']).depthAdded, lsf: !!judge(Mod, ['lsf', 'VS:bucket']).depthAdded };
    const words = ['copy', 'my file.txt', "it's", '', 'x\'y"z', '--exclude=a b', 'VS:bucket/中文'];
    r.roundTrip = JSON.stringify(Mod.parseCommandLine(Mod.commandLine(words))) === JSON.stringify(words);
    r.argv = JSON.stringify(Mod.rcloneArgv(['ls', 'VS:bucket', '-v'], { pace: ['--tpslimit=2', '--tpslimit-burst=4'], depthAdded: true }));
    // r14130 M2: a command is offered no «always allow» (its shape would swallow words); the verdict is handed no shape
    r.always = { rclone: Mod.offersAlways({ cls: 'write', sensitive: null, method: 'RCLONE' }), http: Mod.offersAlways({ cls: 'write', sensitive: null, method: 'POST' }) };
    r.result = [...(Mod.RCLONE_RESULT_ON_STDOUT || [])].sort().join(' ');
    return r;
  };
  const p = pure(F);
  ok(p.oneClass, 'every one of rclone v1.69.3\'s 53 commands is in exactly ONE class (read, change, sensitive, refused by name)', p);
  ok(JSON.stringify(p.classes) === JSON.stringify({ lsf: 'read', download: 'read', upload: 'write', flagFirst: 'write', within: 'write', leaves: 'write:leaves', moveFlagFirst: 'write:leaves', settier: 'write:command', del: 'write:command', mount: 'api_rclone_refused', other: 'api_rclone_refused' }),
    'a copy from the storage to a local path is a download (read), into it a change; what cannot be read paths-first fails closed (a copy a change, a move sensitive); a move out of the storage and settier are sensitive; mount and an unknown command are refused by name', p.classes);
  ok(JSON.stringify(p.spellings) === JSON.stringify({ lower: 'write', mixed: 'write', settings: 'write', alias: 'write', moveLower: 'write:leaves', moveAlias: 'write:leaves', dotSlash: 'write' }),
    'r14130 M1: a copy from the storage to another spelling of it (any case, settings in the command, an alias wrapper) is a CHANGE, never a read; a move to one is SENSITIVE; a local name holding a colon is a change (said in the docs)', p.spellings);
  ok(JSON.stringify(p.flags) === JSON.stringify({ config: '--config', configSpaced: '--config', rc: '--rc-addr', dump: '--dump-bodies', i: '-i', vi: '-vi', v: 'ok', vv: 'ok', F: 'ok', tps: 'ok', tpsPaced: '--tpslimit', logFile: '--log-file', logFileSpaced: '--log-file', syslog: '--syslog', systemd: '--log-systemd' }),
    'every flag passes but --config (both forms), --rc…, --dump…, -i (also inside a cluster of switches), the three log flags (r14146 R6: at -vv rclone logs the sign-in; -v and -vv stay on the filtered stderr) — and on a paced row the agent\'s own copy of the pace flags', p.flags);
  ok(p.depth.ls && !p.depth.lsDeep && !p.depth.treeLevel && !p.depth.lsf, 'a listing that recurses by default gets a depth of one only when none is given (tree\'s own word --level counts)', p.depth);
  ok(p.roundTrip, 'the command line is reversible: spaces, quotes, an empty word and unicode come back word for word (the digest covers every word)');
  ok(p.argv === JSON.stringify(['ls', '--tpslimit=2', '--tpslimit-burst=4', '--max-depth=1', 'VS:bucket', '-v']), 'the hub\'s own flags are written FIRST, right after the command word, in the joined form (r14129 (2))', p.argv);
  ok(p.always.rclone === false && p.always.http === true, 'r14130 M2: a command is never offered «always allow» (a plain http change still is)', p.always);
  {
    const FIX = 'Usage:\n  rclone [flags]\n  rclone [command]\n\nAvailable commands:\n  about       Get quota information from the remote.\n  copy        Copy files from source to dest.\n  lsf         List directories and objects in remote:path formatted for parsing.\n\nUse "rclone [command] --help" for more information about a command.\n';
    const got = commandsOfHelp(FIX), old = commandsOfHelpOld(FIX);
    ok(JSON.stringify(got) === JSON.stringify(['about', 'copy', 'lsf']) && commandsOfHelp('Usage:\n  rclone [flags]\n') === null && commandsOfHelp('Available commands:\n\n  about  x\n') === null,
      'r14189: the census parse reads the «Available commands:» block ALONE (the usage block\'s two «rclone» lines are no commands); no head, or an empty block, answers null — a RED of the census, never a skip', { got });
    ok(old.filter((x) => x === 'rclone').length === 2, 'RED (the old pattern over the same fixture): it answers the doubled word «rclone» beside the commands', old);
  }
  ok(p.result === 'cat hashsum ls lsd lsf lsjson lsl md5sum sha1sum tree', 'r14146 R2 (b): the commands whose stdout IS their result — ended at the cut — are the PURE list', p.result);
  // r14130 M9: the docs' example joins the remote and a name as rclone reads them
  const dj = [F.joinRemote('VS:bucket/prefix', 'report.pdf'), F.joinRemote('VS:', 'report.pdf'), F.joinRemote('VS:bucket/', 'report.pdf')];
  const ex = F.rcloneDocs({ id: 'mount:s1', rclone: { remote: 'VS:bucket/prefix' } }).examples[1];
  ok(JSON.stringify(dj) === JSON.stringify(['VS:bucket/prefix/report.pdf', 'VS:report.pdf', 'VS:bucket/report.pdf']) && / VS:bucket\/prefix\/report\.pdf /.test(ex), 'r14130 M9: a remote with a root joins a name with a slash; one ending in its colon or a slash takes it as it is (the docs\' second example)', { dj, ex });
  // THE REDS, each a placed change of the tip's own fence
  const red = (a, b, tag) => pure(MUT.load('src/channel-api.js', mutate(SRC, a, b), tag));
  const r1 = red("'rmdir', 'rmdirs', 'settier', 'sync']", "'rmdir', 'rmdirs', 'sync']", 'rclone-settier-plain');
  ok(r1.classes.settier !== 'write:command', 'RED (settier taken out of the sensitive list, in a copy): settier no longer asks', r1.classes);
  const r2 = red("readable && onStorage(src, remoteName) && !dst.includes(':') ? { cls: 'read'", "readable && onStorage(src, remoteName) && !onStorage(dst, remoteName) ? { cls: 'read'", 'rclone-download-colon');
  ok(r2.spellings.lower === 'read' && r2.spellings.alias === 'read', 'RED (the download rule back to «not on the storage», in a copy): a copy to vs: or an alias of the storage reads as a download — a write at the Read tier', r2.spellings);
  const r2b = red("if (cmd === 'move' || cmd === 'moveto') return readable && onStorage(dst, remoteName) ? { cls: 'write', sensitive: null }", "if (cmd === 'move' || cmd === 'moveto') return readable && (onStorage(dst, remoteName) || dst.includes(':')) ? { cls: 'write', sensitive: null }", 'rclone-move-colon');
  ok(r2b.spellings.moveLower === 'write', 'RED (a move to any remote taken as plain, in a copy): a move to vs: leaves the storage without asking', r2b.spellings);
  const r3 = red("  if (/^-[A-Za-z]{2,}$/.test(a) && a.includes('i')", "  if (false && /^-[A-Za-z]{2,}$/.test(a) && a.includes('i')", 'rclone-cluster-i');
  ok(r3.flags.vi === 'ok', 'RED (the cluster rule removed, in a copy): -vi asks on a terminal that is not there', r3.flags);
  const r4 = red('  if (paced.includes(name)) return', '  if (false && paced.includes(name)) return', 'rclone-paced-copy');
  ok(r4.flags.tpsPaced === 'ok', 'RED (the paced copy let through, in a copy): the agent\'s --tpslimit would undo the storage\'s own pace (the last wins)', r4.flags);
  const r5 = red("  return [args[0], ...pace, ...(depthAdded ? ['--max-depth=1'] : []), ...args.slice(1)];", "  return [...args, ...pace, ...(depthAdded ? ['--max-depth=1'] : [])];", 'rclone-pace-last');
  ok(r5.argv !== p.argv, 'RED (the hub\'s flags written last, in a copy): a dangling flag of the agent\'s or a bare -- would take them', r5.argv);
  const r6 = red("  '--log-file': 'the log of a run comes back as its stderr", "  '--log-file-x': 'the log of a run comes back as its stderr", 'rclone-log-file');
  ok(r6.flags.logFile === 'ok', 'RED (--log-file let through, in a copy): the debug log would hold the sign-in in a file no filter reads', r6.flags);
  const r7 = red("const offersAlways = ({ cls, sensitive, method = null }) => method !== 'RCLONE' && cls === 'write' && !sensitive;", "const offersAlways = ({ cls, sensitive, method = null }) => cls === 'write' && !sensitive;", 'rclone-always');
  ok(r7.always.rclone === true, 'RED (always offered for a command, in a copy): one approved command line would stand for another', r7.always);
}

console.log('⑪a B-1e09: the card SHOWS the command (r14146 R1) and a command that started has its OWN fate (R4) — PURE words and card model');
{
  const W = require(path.join(REPO, 'src/api-call-words.js'));
  const rec = (pathLine, extra = {}) => ({ id: 'pp1', method: 'RCLONE', host: 'mount:s1', path: pathLine, query: [], headers: { 'x-rclone-cwd': '/work/here' }, principal: { kind: 'agent', id: 'conv-A', name: 'Agent A' }, status: 'pending', at: Date.now(), cred: 'mount:s1', credLabel: 'Bucket', ...extra });
  const title = (C, p) => C.titleWords(C.titleOf(p));
  const cases = { sync: rec('sync ./site VS:bucket/site', { sensitive: 'command' }), deletefile: rec('deletefile VS:docs/2024/report.pdf', { sensitive: 'command' }), purge: rec('purge VS:bucket/projects/2024', { sensitive: 'command' }) };
  const t = Object.fromEntries(Object.entries(cases).map(([k, p]) => [k, title(CARD, p)]));
  ok(t.sync === 'Agent A wants to run: rclone sync ./site VS:bucket/site' && t.deletefile === 'Agent A wants to run: rclone deletefile VS:docs/2024/report.pdf' && t.purge === 'Agent A wants to run: rclone purge VS:bucket/projects/2024',
    'r14146 R1: the card\'s title says the command whole — «… wants to run: rclone <the frozen command line>» (sync, deletefile, purge)', t);
  const cm = CARD.cardModel(cases.purge), fy = CARD.forYouOf(cases.purge), rm = CARD.rowModel(cases.purge);
  ok(JSON.stringify(cm.tech) === JSON.stringify(['rclone purge VS:bucket/projects/2024', 'in /work/here']) && JSON.stringify(fy.card.tech) === JSON.stringify(cm.tech) && !/https:\/\//.test(JSON.stringify(fy)) && cm.headers.length === 0,
    'the technical line is «rclone <command line>» and the folder it runs in — never an address (the card and the For-you item)', { tech: cm.tech, fy: fy.card.tech });
  ok(CARD.rowWords(rm) === 'Agent A · run: rclone purge VS:bucket/projects/2024' && cm.sensitive && cm.sensitive.key === 'Sensitive · rclone {command} · always asks' && cm.sensitive.params.command === 'purge' && CARD.cardModel(rec('move VS:bucket/a ./a', { sensitive: 'leaves' })).sensitive.key === 'Sensitive · a move not plainly into the storage · always asks',
    'the Outbox row says the command too, and the sensitive chip says why (the command, or a move not plainly into the storage)', { row: CARD.rowWords(rm), chip: cm.sensitive });
  const long = title(CARD, rec(`copy ./a VS:bucket/${'x'.repeat(300)}`));
  ok(/… \(cut; the whole command is in Technical details\)$/.test(long) && long.length < 300, 'a command line past the title\'s bound is cut, and the cut said', long.slice(-80));
  const ran = (result) => rec('copy ./x VS:bucket/x', { status: 'ran', result: { road: 'rclone', started: true, bytes: 12, ...result } });
  const fates = { exit1: CARD.outcomeOf(ran({ exitCode: 1 })), exit0: CARD.statusOf(ran({ exitCode: 0 })), bound: CARD.outcomeOf(ran({ exitCode: null, ended: 'bound' })), lock: CARD.outcomeOf(ran({ exitCode: null, ended: 'vault-locked' })), restart: CARD.outcomeOf(ran({ exitCode: null, ended: 'restart' })), access: CARD.outcomeOf(ran({ exitCode: 0, ended: 'access-ended' })), answer: CARD.answerOf(ran({ exitCode: 0 })) };
  const receipt = CARD.receiptText(ran({ exitCode: 1 }));
  ok(fates.exit1.key === 'Ran · exit {exit}' && fates.exit1.params.exit === 1 && fates.exit0.key === 'Ran · exit {exit}' && fates.exit0.params.exit === 0 && fates.bound.key === 'Ran · ended at its time bound' && fates.lock.key === 'Ran · ended by the vault\'s lock' && /restart of VibeSpace/.test(fates.restart.key) && fates.access.key === 'Ran · ended: the access was taken away' && fates.answer.key === 'Output: {size}',
    'r14146 R4: a command that started reads «Ran · exit N» (exit 0 too) or «Ran · ended: why» (its bound, a lock, a restart, the access taken away) — never «Not run», never an HTTP word', fates);
  ok(/RAN — exit 1/.test(receipt) && !/NOT run|HTTP/.test(receipt), 'the agent\'s receipt says it ran with its exit', receipt);
  const back = CARD.outcomeOf(rec('copy ./x VS:bucket/x', { status: 'pending', result: { notStarted: true, code: 'storage_busy', error: 'this storage already runs 1 direct command' } }));
  const described = title(CARD, rec('purge VS:bucket/projects/2024', { words: { row: W.DESCRIBED_ROW, key: 'do something else', params: {} } }));
  ok(back.key === 'Not started — {reason} · approve it again' && /already runs/.test(back.params.reason) && described === 'Agent A wants to run: rclone purge VS:bucket/projects/2024', 'r14162: a card back to pending after «it runs» says why; a credential\'s describer never replaces a command\'s own words', { back, described });
  // THE REDS: the words' branch, the fate's branch — each removed in a copy
  const W2 = MUT.load('src/api-call-words.js', mutate(textOf('src/api-call-words.js'), "  if (method === 'RCLONE') return rcloneWords(path);", '  // (no RCLONE branch)'), 'rclone-words-branch');
  const w2 = W2.wordsOf(cases.purge);
  ok(w2.key !== 'run: rclone {command}' && String(w2.params && w2.params.call) === 'RCLONE projects', 'RED (the RCLONE branch removed from the words, in a copy): a purge of VS:bucket/projects/2024 is titled «(RCLONE projects)» — no verb, a wider folder', w2);
  ok(W.wordsOf(cases.purge).key === 'run: rclone {command}', 'the tip\'s words take the branch (the red\'s control)');
  const C2 = MUT.load('src/channel-api-card.js', mutate(textOf('src/channel-api-card.js'), "  if (f === 'ran' && isRclone(p)) return rcloneOutcome(p);\n  if (f === 'ran') return { key: 'Ran · {status} · {size}'", "  if (f === 'ran') return { key: 'Ran · {status} · {size}'"), 'rclone-fate-branch');
  ok(C2.outcomeOf(ran({ exitCode: 1 })).key === 'Ran · {status} · {size}', 'RED (the command\'s fate removed, in a copy): an approved command that exited 1 reads as an HTTP answer');
}

console.log('⑪b B-1e09: THE DOOR over a stand-in rclone — the remote in the child\'s environment, no stored value on argv, the config sealed (M3), the folder (M4), the mark, the tiers, the card, the pace, the bounds, the ends, the masker (M5), the bounded scan (R2), the Approve in the background (R3), the fate (R4), the re-asks (R5)');
{
  const SECRET = 'S3CRET-standin-' + 'value-XYZ987';
  const PLAIN_ID = 'AKID-plain-' + '0123456789';
  const LOGF = path.join(tmpRoot, 'standin-rclone.log');
  const STANDIN = path.join(tmpRoot, 'standin-rclone');
  fs.writeFileSync(STANDIN, `#!${process.execPath}
const fs = require('fs'); const a = process.argv.slice(2); const flag = (n) => { const w = a.find((x) => x.startsWith(n + '=')); return w ? w.slice(n.length + 1) : null; };
const say = flag('--standin-say'); if (say) process.stdout.write(say + '\\n');
fs.appendFileSync(process.env.STANDIN_LOG, JSON.stringify({ argv: a, config: process.env.RCLONE_CONFIG || null, mark: process.env.VS_DIRECT_RUN || null, cwd: process.cwd(), secretOnArgv: a.some((x) => x.includes(process.env.RCLONE_CONFIG_VS_SECRET_ACCESS_KEY || '\\u0000')), configExists: process.env.RCLONE_CONFIG ? fs.existsSync(process.env.RCLONE_CONFIG) : null }) + '\\n');
process.stderr.write('2026/12/19 21:00:00 NOTICE: Config file "' + (process.env.RCLONE_CONFIG || '') + '" not found - using defaults\\nother words\\n');
if (flag('--standin-helper')) require('child_process').spawn(process.execPath, ['-e', "setTimeout(() => require('fs').writeFileSync(process.argv[1], 'x'), Number(process.argv[2]))", process.env.STANDIN_LOG + '.helper-done', String(Number(flag('--standin-helper')))], { stdio: ['ignore', 'inherit', 'inherit'] }).unref();
const big = Number(flag('--standin-big')) || 0; if (big) process.stdout.write('x'.repeat(big));
const bigErr = Number(flag('--standin-bigerr')) || 0; if (bigErr) process.stderr.write(('e'.repeat(99) + '\\n').repeat(Math.ceil(bigErr / 100)));
if (a[0] === 'lsf' || a[0] === 'ls') process.stdout.write('a.txt\\nb/\\nthe key is ' + process.env.RCLONE_CONFIG_VS_SECRET_ACCESS_KEY + ' and the id is ' + process.env.RCLONE_CONFIG_VS_ACCESS_KEY_ID + '\\n');
const ms = Number(flag('--standin-sleep')) || 0; setTimeout(() => { process.exitCode = Number(flag('--standin-exit')) || 0; }, ms);   // a NATURAL exit: its pipes drain first
`);
  fs.chmodSync(STANDIN, 0o755);
  const HELPER_MS = 3000;   // how long a stand-in's helper holds the pipes after rclone exits (the pipe grace answers well before it)
  const logs = () => { try { return fs.readFileSync(LOGF, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  // r14146 R5: a seam is a FACT waited for (the stand-in's own line, the live count), never a sleep a loaded machine reds or passes empty
  const waitFor = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = false; try { v = await fn(); } catch { v = false; } if (v) return true; await new Promise((z) => setTimeout(z, 10)); } return false; };
  const mkMgr = (MM, { type = 's3', limited = false, locked = false } = {}) => {
    const m = Object.create(MM.prototype);
    m._state = { mounts: [{ id: 's1', type, name: 'Bucket', secretKeyEnc: SECRET, accessKeyId: PLAIN_ID }, { id: 'g1', type: 'gmail', name: 'Mail' }] };
    m.dataDir = fs.mkdtempSync(path.join(tmpRoot, 'mm-'));
    m._liveness = new Map(limited ? [['s1', { verdict: 'limited' }]] : []);
    m._getSetting = () => undefined; m._rcloneHasFlag = () => false; m.rcloneBin = () => STANDIN; m._connOf = (x) => x; m._dec = (x) => x; m.unreadWords = () => null;
    m._rcloneFor = () => { if (m._locked) { const e = new Error('the vault is locked'); e.code = 'vault_locked'; throw e; } return { env: { PATH: process.env.PATH, STANDIN_LOG: LOGF, RCLONE_CONFIG_VS_TYPE: type, RCLONE_CONFIG_VS_SECRET_ACCESS_KEY: SECRET, RCLONE_CONFIG_VS_ACCESS_KEY_ID: PLAIN_ID }, remote: 'VS:bucket' }; };
    m._locked = locked;
    return m;
  };
  const P = { kind: 'agent', id: 'conv-A', name: 'Agent A' };
  const world = async (opts = {}, OM = ORCH, MM = MountManager) => {
    const mgr = mkMgr(MM, opts), eng = fakeEngine(), dataDir = fs.mkdtempSync(path.join(tmpRoot, 'd-')), hooks = new Set();
    const set0 = eng.setApiGrants; eng.setApiGrants = async (cred, rows, o) => { const r0 = await set0(cred, rows, o); for (const h of hooks) h({ door: 'channel-api', resource: cred }); return r0; };
    const api = OM.create({ dataDir, engine: eng, getMounts: () => mgr, fetchFn, broadcast: () => {}, writer: LW() });
    // r14162 «one road»: a grants write re-judges the live runs through the store's change, on the next turn — as channels-wiring writes it
    hooks.add((c) => { if (c && c.door === 'channel-api') setImmediate(() => { try { api.directAccessChanged(); } catch { } }); });
    const grant = (tier) => api.setTiers('mount:s1', tier ? [{ principal: P, tier }] : []);
    return { mgr, eng, api, grant, dataDir };
  };
  const call = (api, args, extra = {}) => api.call(A, { cred: 'mount:s1', rclone: args, cwd: tmpRoot, ...extra });
  const card = (w, id) => (w.api.ownerView().proposals || []).find((x) => x.id === id) || null;
  const approveOf = (w, pr) => w.api.approve(pr.id, { digest: pr.digest });
  const door = async (OM = ORCH, MM = MountManager, only = null) => {
    const r = {}, want = (k) => !only || only.includes(k);
    const w = await world({}, OM, MM);
    if (want('read')) {
    await w.grant('read');
    const cr = await w.api.creds(A);
    r.creds = (cr.creds || []).map((c) => `${c.id}|${(c.roads || []).join('+')}|${c.remote || ''}`).join(',');
    fs.rmSync(LOGF, { force: true });
    const rd = await call(w.api, ['lsf', 'VS:bucket']);
    const l0 = logs()[0] || {};
    r.read = { ok: rd.ok, exitCode: rd.exitCode, started: rd.started, listed: /a\.txt/.test(rd.stdout || ''), secretOut: (rd.stdout || '').includes(SECRET), plainKept: (rd.stdout || '').includes(PLAIN_ID), notice: /NOTICE: Config file/.test(rd.stderr || ''), other: /other words/.test(rd.stderr || ''), argv: l0.argv, config: l0.config, sealed: !!l0.config && l0.configExists === false, mark: /^\d+\.[^:]*:[0-9a-f]{12}$/.test(l0.mark || ''), secretOnArgv: l0.secretOnArgv, cwd: l0.cwd === tmpRoot };
    }
    if (want('calls')) {
    await w.grant('read');
    r.tierRead = (await call(w.api, ['copy', './x', 'VS:bucket/x'])).code;
    r.refused = [(await call(w.api, ['config', 'show'])).code, (await call(w.api, ['lsf', 'VS:bucket', '--config=/tmp/x'])).code, (await call(w.api, ['lsf', 'VS:bucket'], { remote: true })).code, (await call(w.api, ['lsf', 'VS:bucket'], { cwd: 'relative/dir' })).code, (await call(w.api, ['lsf', 'VS:bucket'], { cwd: null })).code];
    r.http = (await w.api.call(A, { cred: 'mount:s1', method: 'GET', path: '/x' }));
    // r14130 M8: a READ of a name holding a direction character still runs (no card is drawn)
    r.hiddenRead = (await call(w.api, ['lsf', 'VS:bucket/‮abc'])).started === true;
    await w.grant('write-ask');
    fs.rmSync(LOGF, { force: true });
    const pend = await call(w.api, ['copy', './x', 'VS:bucket/x']);
    r.ask = { code: pend.code, ran: logs().length, offersAlways: pend.proposal ? pend.proposal.offersAlways : null };
    r.hiddenCard = (await call(w.api, ['copy', './x', 'VS:bucket/‮x'])).code;
    const ap = pend.proposal ? await approveOf(w, pend.proposal) : null;
    await waitFor(() => logs().length > 0);
    const l1 = logs()[0] || {};
    await waitFor(() => (card(w, pend.proposal.id) || {}).status !== 'running');
    const c1 = card(w, pend.proposal.id) || {};
    r.approved = { ok: !!(ap && ap.ok), running: !!(ap && ap.running), argv: l1.argv, cwd: l1.cwd === tmpRoot, status: c1.status, exitCode: c1.result && c1.result.exitCode };
    await w.grant('write-auto');
    r.sensitive = [(await call(w.api, ['delete', 'VS:bucket/a'])).code, (await call(w.api, ['move', 'VS:bucket/a', './a'])).code, (await call(w.api, ['moveto', 'VS:bucket/a', 'vs:bucket/b'])).code, (await call(w.api, ['moveto', 'VS:bucket/a', 'VS:bucket/b'])).ok];
    await w.grant('write-all');
    r.fullTrust = (await call(w.api, ['delete', 'VS:bucket/a'])).ok;
    }
    // r14162 N3: an await (the folder's verdict) stands before the spawn — the access taken away there (by the engine's own rows: no hook
    // fires) and the caller gone there each start NOTHING
    if (want('n3')) {
    await w.grant('read');
    let release = null; w.mgr._cwdAsk = () => new Promise((z) => { release = () => z(null); });
    fs.rmSync(LOGF, { force: true });
    const p1 = call(w.api, ['lsf', 'VS:bucket']);
    await waitFor(() => !!release);
    w.eng.rows = w.eng.rows.filter((g) => !(g.scope && g.scope.id === 'mount:s1'));
    release(); const a1 = await p1;
    r.n3access = { code: a1.code, started: a1.started === true, ran: logs().length };
    await w.grant('read'); release = null;
    const stop = new AbortController();
    const p2 = call(w.api, ['lsf', 'VS:bucket'], { signal: stop.signal });
    await waitFor(() => !!release);
    stop.abort(); release(); const a2 = await p2;
    r.n3gone = { started: a2.started === true, ran: logs().length };
    w.mgr._cwdAsk = null;
    }
    // the tier asked AGAIN after the await, and the access ended ENDS the run: taken away during a run answers as no access (it ran)
    if (want('revoke')) {
    await w.grant('read');
    fs.rmSync(LOGF, { force: true });
    const slow = call(w.api, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
    await waitFor(() => logs().length > 0); await w.grant(null);
    const sl = await slow; r.revoked = sl.code; r.revokedEnded = sl.ended || null;
    }
    // the lock's kill: a run in flight ends by its handle, answered vault_locked by name (M7)
    if (want('lock')) {
    await w.grant('read');
    fs.rmSync(LOGF, { force: true });
    const held = call(w.api, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
    await waitFor(() => logs().length > 0); w.mgr.endDirectRuns('vault-locked');
    const hk = await held; r.lockKill = { ok: hk.ok, code: hk.code || null, started: hk.started, ended: hk.ended || null };
    }
    // r14146 R3 / R4 / R5 on the APPROVE road: the press answers at its mark; the run ends in the background and lands its OWN fate
    if (want('press')) {
    await w.grant('write-ask');
    fs.rmSync(LOGF, { force: true });
    const slowCard = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-sleep=1200', '--standin-exit=1']);
    const apS = slowCard.proposal ? await approveOf(w, slowCard.proposal) : null;
    const runningSeen = (card(w, slowCard.proposal.id) || {}).status;
    await waitFor(() => (card(w, slowCard.proposal.id) || {}).status !== 'running');
    const cS = card(w, slowCard.proposal.id) || {};
    const lineS = ((w.api.logFor(A, 'mount:s1') || {}).lines || []).filter((l) => l && l.proposal === slowCard.proposal.id && l.verdict !== 'proposed').pop() || {};
    r.press = { running: !!(apS && apS.running), runningSeen, status: cS.status, exitCode: cS.result && cS.result.exitCode, outcome: CARD.outcomeOf(cS).key, verdict: lineS.verdict, code: lineS.code };
    }
    // the access taken away while an approved command runs: it is ENDED, and its output never reaches the conversation (R5's road)
    if (want('access')) {
    await w.grant('write-ask');
    fs.rmSync(LOGF, { force: true });
    const accCard = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-say=OUTPUT-MARK-77', '--standin-sleep=4000']);
    if (accCard.proposal) await approveOf(w, accCard.proposal);
    await waitFor(() => logs().length > 0);   // the stand-in said its line BEFORE it logged: the bytes are in the pipe
    await w.grant(null);
    await waitFor(() => (card(w, accCard.proposal.id) || {}).status !== 'running');
    const cA = card(w, accCard.proposal.id) || {};
    r.accessCard = { status: cA.status, ended: cA.result && cA.result.ended, withheld: !!(cA.result && cA.result.withheld), leaked: JSON.stringify(cA.result || {}).includes('OUTPUT-MARK-77') };
    }
    // a lock while an approved command runs: «Ran · ended by the vault's lock»; the exit road: ended, never left running
    if (want('ends')) {
    await w.grant('write-ask');
    const ends = {};
    for (const [why, end] of [['lock', () => w.mgr.endDirectRuns('vault-locked')], ['exit', () => w.mgr.endDirectRuns('hub-exit')]]) {
      fs.rmSync(LOGF, { force: true });
      const pc = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-sleep=4000']);
      if (pc.proposal) await approveOf(w, pc.proposal);
      await waitFor(() => logs().length > 0); end();
      await waitFor(() => (card(w, pc.proposal.id) || {}).status !== 'running');
      const cc = card(w, pc.proposal.id) || {};
      ends[why] = { status: cc.status, ended: cc.result && cc.result.ended, outcome: CARD.outcomeOf(cc).key };
    }
    r.ends = ends;
    }
    return r;
  };
  const d = await door();
  ok(d.creds === 'mount:s1|rclone|VS:bucket', `api creds lists the storage with its road and ITS REMOTE AS RCLONE NAMES IT; Gmail (no rclone remote) is not a credential (${d.creds})`, d.creds);
  ok(d.read.ok && d.read.exitCode === 0 && d.read.started === true && d.read.listed && JSON.stringify(d.read.argv) === JSON.stringify(['lsf', 'VS:bucket']) && d.read.sealed && d.read.mark && d.read.secretOnArgv === false && d.read.cwd,
    'a read under Read runs ONE child: the agent\'s words as given (no stored value on argv), RCLONE_CONFIG sealed, THIS door\'s mark (the hub\'s identity and the run), in the caller\'s directory', d.read);
  // r14130 M3: the seal is a path the hub's user cannot create — the vault run door's own kind, under the same root (the twin's pin)
  const seal = MountManager.DIRECT_SEAL, nowhere = (/const SEAL_NOWHERE = '([^']+)'/.exec(textOf('src/server/vault-run-door.js')) || [])[1] || '';
  ok(d.read.config === seal && seal.startsWith('/nonexistent/') && nowhere.startsWith('/nonexistent/') && seal.split('/')[1] === nowhere.split('/')[1], 'r14130 M3: RCLONE_CONFIG is DIRECT_SEAL, under /nonexistent like the vault run door\'s SEAL_NOWHERE (root-owned: never made by the hub\'s user)', { seal, nowhere, config: d.read.config });
  ok(!d.read.secretOut && d.read.plainKept && !d.read.notice && d.read.other, 'r14130 M5: the run masker is seeded with what the vault SEALED — the secret never reaches the answer, a plain field of the record (an access key\'s id) comes back whole; the sealed config\'s notice is dropped, the rest kept', d.read);
  ok(d.tierRead === 'api_tier_read' && JSON.stringify(d.refused) === JSON.stringify(['api_rclone_refused', 'api_rclone_refused', 'device_road_later', 'cwd_refused', 'cwd_refused']), 'a change under Read is refused; config and --config are refused by name; another machine is not served yet; a run with no ABSOLUTE folder is refused by name (r14130 M4 (a))', { tierRead: d.tierRead, refused: d.refused });
  ok(d.http.code === 'api_cred_unsupported' && /one road is rclone/.test(d.http.error || ''), 'r14146: an http call on a storage whose one road is rclone names that road', d.http);
  ok(d.hiddenRead && d.hiddenCard === 'hidden_chars', 'r14130 M8: where a card would be drawn a command holding a direction character is refused hidden_chars; a read of such a name still runs', { hiddenRead: d.hiddenRead, hiddenCard: d.hiddenCard });
  ok(d.ask.code === 'api_pending' && d.ask.ran === 0 && d.ask.offersAlways === false && d.approved.ok && d.approved.running && JSON.stringify(d.approved.argv) === JSON.stringify(['copy', './x', 'VS:bucket/x']) && d.approved.cwd && d.approved.status === 'ran' && d.approved.exitCode === 0,
    'a change under «ask each» waits for its card (nothing ran, no «always» offered — M2); Approve answers at its mark and runs the frozen command word for word in the folder it was asked from; the card lands «ran»', { ask: d.ask, approved: d.approved });
  ok(JSON.stringify(d.sensitive) === JSON.stringify(['api_pending', 'api_pending', 'api_pending', true]) && d.fullTrust === true, 'under «auto» a delete, a move out of the storage and a move to another spelling of it still ask, a move within runs; Full trust runs a delete', { sensitive: d.sensitive, fullTrust: d.fullTrust });
  ok(d.revoked === 'api_not_granted' && d.revokedEnded === 'access-ended', 'the access taken away during a run ENDS it (as a lock does) and the tier asked again answers as no access, saying it was ended', { revoked: d.revoked, ended: d.revokedEnded });
  ok(d.n3access.code === 'api_not_granted' && !d.n3access.started && d.n3access.ran === 0 && !d.n3gone.started && d.n3gone.ran === 0, 'r14162 N3: the access taken away while the folder is judged, and the caller gone then — no child starts (the tier asked again and the stop read after that await, before the spawn)', { access: d.n3access, gone: d.n3gone });
  ok(d.lockKill.ok === false && d.lockKill.code === 'vault_locked' && d.lockKill.started === true && d.lockKill.ended === 'vault-locked', 'r14130 M7: a lock ends a run in flight by its handle and answers vault_locked BY NAME, saying it had started', d.lockKill);
  ok(d.press.running && d.press.runningSeen === 'running' && d.press.status === 'ran' && d.press.exitCode === 1 && d.press.outcome === 'Ran · exit {exit}' && d.press.verdict === 'approved' && d.press.code === 'exit-1',
    'r14146 R3 / R4: the press answers at its LANDED mark while the command runs on; a command that ran and exited 1 is «ran», «Ran · exit N», its line approved with exit-1 — never «Not run», never «refused»', d.press);
  ok(d.accessCard.status === 'ran' && d.accessCard.ended === 'access-ended' && d.accessCard.withheld && !d.accessCard.leaked, 'r14146 R5: an approved command whose access is taken away while it runs is ended, and its output is WITHHELD from the card the conversation reads', d.accessCard);
  ok(d.ends.lock.status === 'ran' && d.ends.lock.outcome === 'Ran · ended by the vault\'s lock' && d.ends.exit.status === 'ran' && d.ends.exit.ended === 'hub-exit', 'R4: a lock during an approved run reads «Ran · ended by the vault\'s lock»; the exit road ends one and leaves no card running', d.ends);
  // R3: AN APPROVE MET BY A LOCKED VAULT is refused before the mark — the card stays pending; A RUNNING COMMAND CARD MET AT A START ends in true words
  {
    const w = await world();
    await w.grant('write-ask');
    const pc = await call(w.api, ['copy', './x', 'VS:bucket/x']);
    w.mgr._locked = true;
    const ap = pc.proposal ? await approveOf(w, pc.proposal) : null;
    const kept = (card(w, pc.proposal.id) || {}).status;
    w.mgr._locked = false;
    ok(ap && ap.code === 'vault_locked' && kept === 'pending', 'R3: an Approve under a locked vault is refused BEFORE its mark — the card stays pending and can be approved again', { code: ap && ap.code, kept });
    fs.rmSync(LOGF, { force: true });
    const pr = await call(w.api, ['copy', './x', 'VS:bucket/x', '--standin-sleep=6000']);
    if (pr.proposal) await approveOf(w, pr.proposal);
    await waitFor(() => logs().length > 0);
    const api2 = ORCH.create({ dataDir: w.dataDir, engine: w.eng, getMounts: () => w.mgr, fetchFn, broadcast: () => {}, writer: LW() });
    await waitFor(() => ((api2.ownerView().proposals || []).find((x) => x.id === pr.proposal.id) || {}).status === 'ran', 3000);
    const c2 = (api2.ownerView().proposals || []).find((x) => x.id === pr.proposal.id) || {};
    w.mgr.endDirectRuns('hub-exit');
    ok(c2.status === 'ran' && c2.result && c2.result.ended === 'restart' && /restart of VibeSpace/.test(CARD.outcomeOf(c2).key), 'R3: a running command card met at a START is ended «by a restart of VibeSpace — what it had done by then stays done» (never «Not run», never left running)', { status: c2.status, result: c2.result });
  }
  // THE ROW's OWN PACE, the busy door, «limited», the vault locked, the bounds — over the stand-in mounts directly where the door adds nothing
  const od = await world({ type: 'onedrive' });
  await od.grant('write-all');
  fs.rmSync(LOGF, { force: true });
  const paced = await call(od.api, ['ls', 'VS:bucket']);
  const pl = logs()[0] || {};
  fs.rmSync(LOGF, { force: true });
  const busy1 = call(od.api, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
  await waitFor(() => od.mgr.directBusy('s1') === 1 && logs().length > 0);
  const busy2 = await call(od.api, ['lsf', 'VS:bucket']);
  od.mgr.endDirectRuns('hub-exit'); await busy1;
  const own = await call(od.api, ['lsf', 'VS:bucket', '--tpslimit=9']);
  ok(JSON.stringify(pl.argv) === JSON.stringify(['ls', '--tpslimit=2', '--tpslimit-burst=4', '--max-depth=1', 'VS:bucket']) && /depth of one was added/.test(paced.depthSays || ''),
    'a paced row\'s rate is written FIRST in the joined form, and a bare listing gets its depth of one — said in the answer', { argv: pl.argv, depthSays: paced.depthSays });
  ok(busy2.code === 'storage_busy' && own.code === 'api_rclone_refused', 'on a paced row one direct run at a time (storage_busy says so); the agent\'s own --tpslimit there is refused by name', { busy: busy2.code, own: own.code });
  ok((await call((await (async () => { const x = await world({ limited: true }); await x.grant('read'); return x; })()).api, ['lsf', 'VS:bucket'])).code === 'storage_limited', 'refused while the folder reads «limited» (storage_limited)');
  ok((await call((await (async () => { const x = await world({ locked: true }); await x.grant('read'); return x; })()).api, ['lsf', 'VS:bucket'])).code === 'vault_locked', 'the vault locked: vault_locked by name, never swallowed');
  // r14162: ONE revoke made through the GRANTS STORE itself (not setTiers) ends the running command — a memory store, the engine reading it,
  // and the store's change wired as src/server/channels-wiring.js wires it (the re-judge on the next turn: every listener has run by then)
  {
    const GS = require(path.join(REPO, 'src/server/grants-store.js')), GM = require(path.join(REPO, 'src/grant-model.js'));
    const st = GS.create({ memory: true }), smgr = mkMgr(MountManager), seng = fakeEngine();
    const rowsOf = () => st.rowsOfDoor('channel-api').flatMap((row) => (row.to || []).map((en) => { const pr = GM.toChannelPrincipal(en); return pr && en.tier ? { principal: { kind: pr.kind, id: pr.id, name: pr.name || null }, scope: { kind: 'adapter', id: String(row.resource) }, level: 'hidden', origin: 'api', api: en.tier, at: en.at || null, by: en.by || null, except: [] } : null; }).filter(Boolean));
    seng.apiGrants = () => rowsOf(); seng.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, rowsOf());
    seng.setApiGrants = async (cred, rows) => { const w0 = st.set('channel-api', cred, { to: GM.fromChannelApiRows(rows).to }, 'user'); return w0 && w0.ok === false ? w0 : { ok: true, rows }; };
    const sapi = ORCH.create({ dataDir: fs.mkdtempSync(path.join(tmpRoot, 'gs-')), engine: seng, getMounts: () => smgr, fetchFn, broadcast: () => {}, writer: LW() });
    st.onChange((c) => { if (c && c.door === 'channel-api') setImmediate(() => { try { sapi.directAccessChanged(); } catch { } }); });
    const g0 = await sapi.setTiers('mount:s1', [{ principal: P, tier: 'read' }]);
    ok(g0 && g0.ok === true && seng.apiTierFor(A, 'mount:s1').tier === 'read', 'the store-backed world grants Read through the store (its setup)', g0);
    fs.rmSync(LOGF, { force: true });
    const run = call(sapi, ['lsf', 'VS:bucket', '--standin-sleep=4000']);
    await waitFor(() => logs().length > 0);
    const w1 = st.set('channel-api', 'mount:s1', { to: [] }, 'user');
    const rr = await run;
    ok(!(w1 && w1.ok === false) && rr.code === 'api_not_granted' && rr.ended === 'access-ended', 'r14162: a revoke written to the grants store itself (no setTiers) ENDS the running command, and its answer is no access', { w1, code: rr.code, ended: rr.ended });
  }
  // THE MOUNTS' OWN DOOR: bounds, ends, the folder's verdict, the scan's bound, the pipe grace, the spawn's slot
  const runs = async (MM = MountManager, only = null) => {
    const bm = mkMgr(MM), o = {};
    // r14162 N2: the leader exits, a helper holds the pipes, a lock and the exit road come inside the grace — no signal is sent
    const n2 = async () => { let kills = 0, exited = false; const pr = bm.runDirect('s1', ['size', 'VS:bucket', `--standin-helper=${HELPER_MS}`], { cwd: tmpRoot, pipeGraceMs: 800, killImpl: () => { kills++; }, onExit: () => { exited = true; } }); await waitFor(() => exited); bm.endDirectRuns('vault-locked'); bm.endDirectRuns('hub-exit'); const x = await pr; return { kills, ended: x.ended || null, exitCode: x.exitCode }; };
    if (only && only.includes('n2')) { o.n2 = await n2(); return o; }
    o.n2 = await n2();
    if (only && only.includes('flood')) { const fl = await bm.runDirect('s1', ['size', 'VS:bucket', '--standin-big=2000000', '--standin-bigerr=2000000'], { cwd: tmpRoot, outMax: 1000, errTail: 500 }); o.flood = { scanned: fl.scanned, bytes: fl.bytes, errLen: fl.stderr.length }; return o; }
    const bound = await bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=3000'], { cwd: tmpRoot, totalMs: 200 });
    o.bound = { ok: bound.ok, ended: bound.ended };
    const cut = await bm.runDirect('s1', ['size', 'VS:bucket', '--standin-big=5000'], { cwd: tmpRoot, outMax: 100 });
    o.cut = { truncated: cut.truncated, len: cut.stdout.length, bytes: cut.bytes, ended: cut.ended || null };
    const catCut = await bm.runDirect('s1', ['cat', 'VS:bucket/big', '--standin-big=200000', '--standin-sleep=4000'], { cwd: tmpRoot, outMax: 100, endAtCut: true });   // the orchestrator hands endAtCut for cat (PURE RCLONE_RESULT_ON_STDOUT, ⑪)
    o.catCut = { ended: catCut.ended };
    const flood = await bm.runDirect('s1', ['size', 'VS:bucket', '--standin-big=2000000', '--standin-bigerr=2000000'], { cwd: tmpRoot, outMax: 1000, errTail: 500 });
    o.flood = { scanned: flood.scanned, bytes: flood.bytes, errLen: flood.stderr.length };
    fs.rmSync(LOGF + '.helper-done', { force: true });
    const helper = await bm.runDirect('s1', ['size', 'VS:bucket', `--standin-helper=${HELPER_MS}`], { cwd: tmpRoot, pipeGraceMs: 200 });
    o.helper = { fast: !fs.existsSync(LOGF + '.helper-done'), exitCode: helper.exitCode, busy: bm.directBusy('s1') };
    const ac = new AbortController();
    const gone = bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=4000'], { cwd: tmpRoot, signal: ac.signal });
    await waitFor(() => bm.directBusy('s1') === 1); ac.abort();
    o.callerGone = (await gone).ended;
    const ex = bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=4000'], { cwd: tmpRoot });
    await waitFor(() => bm.directBusy('s1') === 1); bm.endDirectRuns('hub-exit');
    const exr = await ex; o.exitRoad = { ended: exr.ended, signal: exr.signal };
    const rm = bm.runDirect('s1', ['lsf', 'VS:bucket', '--standin-sleep=4000'], { cwd: tmpRoot });
    await waitFor(() => bm.directBusy('s1') === 1); bm.endDirectRunsOf('s1', 'storage-removed');
    o.removed = (await rm).ended;
    const noBin = mkMgr(MM); noBin.rcloneBin = () => path.join(tmpRoot, 'no-such-rclone');
    const sf = await noBin.runDirect('s1', ['lsf', 'VS:bucket'], { cwd: tmpRoot });
    o.spawn = { code: sf.code, started: sf.started, busy: noBin.directBusy('s1') };
    o.rel = (await bm.runDirect('s1', ['lsf', 'VS:bucket'], { cwd: 'relative' })).code;
    // r14130 M4 (b): the folder judged BEFORE the spawn as the vault run door judges one (the sweep's block)
    const DOOR = require(path.join(REPO, 'src/mount-door.js'));
    const blockedDir = fs.mkdtempSync(path.join(tmpRoot, 'blocked-'));
    fs.rmSync(LOGF, { force: true });
    DOOR.register({ pathBlocked: (p) => (String(p).startsWith(blockedDir) ? blockedDir : false), parkedAt: () => null });
    try { o.blocked = (await bm.runDirect('s1', ['lsf', 'VS:bucket'], { cwd: path.join(blockedDir, 'sub') })).code; } finally { DOOR.register(null); }
    o.blockedRan = logs().length;
    o.ready = { free: bm.directReadyOf('s1'), gone: (bm.directReadyOf('nope') || {}).code };
    bm._locked = true; o.ready.locked = (bm.directReadyOf('s1') || {}).code; bm._locked = false;
    // r14130 M6: the row's count from the grants store's channel-api rows; a change repaints the list through its own broadcast
    bm._grantsStore = { rowsFor: (door, res) => (door === 'channel-api' && res === 'mount:s1' ? [{ to: [{ tier: 'read' }, { tier: 'none' }, { tier: 'write-ask' }, { windows: [] }] }] : []) };
    let notified = 0; bm._notify = () => { notified++; };
    o.grants = { n: bm._directGrantCount('s1'), other: bm._directGrantCount('g1') };
    bm.directGrantsChanged(); o.grants.notified = notified;
    return o;
  };
  const o = await runs();
  ok(o.bound.ended === 'bound' && o.bound.ok === false && o.cut.truncated === true && o.cut.len === 100 && o.cut.bytes >= 5000 && o.cut.ended === null, 'a run past its bound is ended (said); stdout past its cut is cut and said, its whole count kept, and a command whose stdout is not its result goes on', o);
  ok(o.catCut.ended === 'output-bound', 'r14146 R2 (b): cat (its stdout IS its result) is ENDED at the cut — never runs on for its output', o.catCut);
  ok(o.flood.bytes >= 2000000 && o.flood.scanned < 60000 && o.flood.errLen <= 500, 'r14146 R2: a stand-in writing 2 MB on EACH pipe past the cut — the masker scans no more than the cut and the tail (stdout past it unread, stderr a ring masked once)', o.flood);
  ok(o.n2.kills === 0 && o.n2.ended === null && o.n2.exitCode === 0, 'r14162 N2: after the leader\'s exit (the pipe grace\'s window) a lock and the exit road signal nothing — the group is signalled only while its leader is unreaped', o.n2);
  ok(o.helper.fast && o.helper.exitCode === 0 && o.helper.busy === 0, 'a helper that holds the pipes after rclone exits holds neither the answer nor the slot past the grace', o.helper);
  ok(o.callerGone === 'caller-gone' && o.exitRoad.ended === 'hub-exit' && o.exitRoad.signal === 'SIGKILL' && o.removed === 'storage-removed', 'the caller gone, the hub\'s exit (killNow: at once) and a storage removed each end a run by its handle, said by its code', { callerGone: o.callerGone, exitRoad: o.exitRoad, removed: o.removed });
  ok(o.spawn.code === 'spawn-failed' && o.spawn.started === false && o.spawn.busy === 0 && o.rel === 'cwd_refused', 'a spawn that fails frees its slot and says it did not start; a relative folder is refused by name (never the hub\'s own)', { spawn: o.spawn, rel: o.rel });
  ok(o.blocked === 'storage_blocked' && o.blockedRan === 0, 'r14130 M4 (b): a run whose folder is on a blocked storage is refused storage_blocked BEFORE anything is spawned', { blocked: o.blocked, ran: o.blockedRan });
  ok(o.ready.free === null && o.ready.gone === 'mount-gone' && o.ready.locked === 'vault_locked', 'directReadyOf: the pre-spawn facts by name (what an Approve asks before its mark)', o.ready);
  ok(o.grants.n === 2 && o.grants.other === 0 && o.grants.notified === 1, 'r14130 M6: the row\'s directGrants counts the principals with a tier on mount:<id>; a grant change repaints through the list\'s own broadcast', o.grants);
  // THE NEXT START's SWEEP over a stand-in process table (r14130 M10 / r14146): identity first, the program's name, the mark at a NUL boundary
  const sweep = async (MM = MountManager, hang = false) => {
    const sm = mkMgr(MM);
    const read = [], killed = [];
    const env = { 100: 'A=1\0VS_DIRECT_RUN=555.9.b:aaaaaaaaaaaa\0', 101: 'VS_DIRECT_RUN=777.9.b:bbbbbbbbbbbb\0', 102: 'VS_DIRECT_RUN=555.9.b:cccccccccccc\0', 103: 'VS_DIRECT_RUN=555.9.b:dddddddddddd\0', 104: 'X=fooVS_DIRECT_RUN=555.9.b:eeeeeeeeeeee\0', 106: 'VS_DIRECT_RUN=555.9.b:ffffffffffff\0' };
    const comm = { 100: 'rclone\n', 101: 'rclone\n', 102: 'rclone\n', 103: 'bash\n', 104: 'rclone\n', 105: 'rclone\n', 106: 'rclone\n' };
    const PI = { identityOf: (pid) => (pid === 102 ? null : { pid, starttime: '9', bootId: 'b' }), aliveIdentity: (i) => i.pid === 777, signalIdentity: (t) => { killed.push(t.pid); return { ok: true }; } };
    const readFile = (f) => { read.push(f); const [, pid, what] = /\/(\d+)\/(\w+)$/.exec(f) || []; if (hang && pid === '105' && what === 'environ') return new Promise(() => {}); const v = what === 'comm' ? comm[pid] : env[pid]; return v == null ? Promise.reject(new Error('ENOENT')) : Promise.resolve(v); };
    const names = hang ? ['100', '105', '106'] : ['100', '101', '102', '103', '104', 'self'];
    const n = await sm.sweepDirectOrphans({ procRoot: '/proc-standin', readdir: async () => names, readFile, PI, readMs: 100, self: 1 });
    return { n, killed, read: read.filter((f) => /environ$/.test(f)).map((f) => Number(/\/(\d+)\//.exec(f)[1])) };
  };
  const sw = await sweep(), swHang = await sweep(MountManager, true);
  ok(sw.n === 1 && JSON.stringify(sw.killed) === JSON.stringify([100]) && !sw.read.includes(102) && !sw.read.includes(103),
    'the sweep ends ONLY a marked rclone of a hub provably gone: a live hub\'s mark is left, an unreadable identity is left (its environment never opened), another program is never opened, a mark inside another variable\'s value is no mark', sw);
  ok(JSON.stringify(swHang.killed) === JSON.stringify([100]) && !swHang.read.includes(106), 'a read that hangs is given up at its bound and the sweep stops there (at most one pool thread a start)', swHang);
  // THE CLI: the cut stands only where «rclone» is the word after the credential; the command exits with rclone's own status
  {
    const { rcloneCutAt } = require(path.join(REPO, 'data/bin/vibespace-channels'));
    const V = ['--body', '--header', '--host', '--json', '--out', '--timeout', '--why'];
    const T = 'rclone', cuts = { plain: rcloneCutAt(['api', 'mount:s1', 'rclone', 'ls'], V, T), why: rcloneCutAt(['api', 'mount:s1', '--why', 'rclone', 'rclone', 'ls'], V, T), outOnly: rcloneCutAt(['api', 'mount:s1', '--out', 'rclone', 'ls'], V, T), wait: rcloneCutAt(['api', 'mount:s1', '--wait', 'rclone', 'x'], V, T), docs: rcloneCutAt(['api', 'docs', 'mount:s1'], V, T), other: rcloneCutAt(['list', 'mount:s1', 'rclone'], V, T) };
    ok(JSON.stringify(cuts) === JSON.stringify({ plain: 2, why: 4, outOnly: -1, wait: 3, docs: -1, other: -1 }), 'the CLI cuts at «rclone» only right after the credential and its own flags: a --why or --out VALUE that is that word never cuts', cuts);
    const CLI_SRC = textOf('data/bin/vibespace-channels');
    const MC = MUT.load('data/bin/vibespace-channels', mutate(CLI_SRC, '    if (valued.includes(a)) { i++; continue; }\n', ''), 'rclone-cli-cut');
    ok(MC.rcloneCutAt(['api', 'mount:s1', '--why', 'rclone', 'rclone', 'ls'], V, T) === 3, 'RED (a flag\'s value not skipped, in a copy): «--why rclone» would cut the command at the why');
    const http = require('http');
    const srv = http.createServer((req, res) => { let b = ''; req.on('data', (x) => { b += x; }); req.on('end', () => { const body = JSON.parse(b || '{}'); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: false, road: 'rclone', started: true, command: body.rclone[0], exitCode: 3, stdout: `got ${body.rclone.join(' ')} in ${body.cwd}\n`, stderr: 'a failed transfer\n', bytes: 20, truncated: false, ms: 5, ended: null })); }); });
    await new Promise((rs) => srv.listen(0, '127.0.0.1', rs));
    const env = { ...process.env, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_test' };
    const runCli = (file) => new Promise((resolve) => { const pr = spawn(process.execPath, [file, 'api', 'mount:s1', '--why', 'rclone', 'rclone', 'lsf', 'VS:bucket', '--max-depth', '2', '--dry-run'], { env, cwd: tmpRoot }); let out = '', err = ''; pr.stdout.on('data', (x) => { out += x; }); pr.stderr.on('data', (x) => { err += x; }); pr.on('close', (code) => resolve({ code, out, err })); });
    const cr = await runCli(path.join(REPO, 'data/bin/vibespace-channels'));
    const CUT = "let RCLONE_TAIL = null;\n{ const ri = rcloneCutAt(args, CH_VERB_FLAGS.api.valued, CH_VERB_FLAGS.api.tail); if (ri > 1) { RCLONE_TAIL = args.slice(ri + 1); args.splice(ri + 1); } }\n";
    const below = MUT.write('data/bin/vibespace-channels', mutate(mutate(CLI_SRC, CUT, ''), "const verbSpec = verb === 'watch'", CUT + "const verbSpec = verb === 'watch'"), 'rclone-cli-cut-below-law');
    const crRed = await runCli(below);
    srv.close();
    ok(cr.code === 3 && /got lsf VS:bucket --max-depth 2 --dry-run in /.test(cr.out) && /a failed transfer/.test(cr.err), 'r14162 N1: the CLI hands the command WHOLE, rclone\'s long flags included (the docs\' own example), with its --why value kept out of it and its own folder; prints stdout and the stderr tail, and EXITS WITH RCLONE\'S STATUS', cr);
    ok(crRed.code !== 3 && !/got lsf/.test(crRed.out), 'RED (the cut below the flag law, in a copy): --max-depth is refused as this CLI\'s own flag and nothing is sent', crRed);
  }
  // THE PINS of the wiring (each a line of the tip's own text; their roads are heavy): the lock, the exit, the access ended, the removal, the page
  const WIRE = textOf('src/server/mounts-plugins-wiring.js'), CHW = textOf('src/server/channels-wiring.js'), SRV = textOf('server.js'), MSRC0 = textOf('src/mounts.js'), SBM = textOf('src/lib/sidebar-mounts.js'), ART = textOf('src/agent-routes.js');
  ok(/vault\.onLock\(\(\) => \{ try \{ mounts\.endDirectRuns\('vault-locked'\)/.test(WIRE) && /mounts\.endDirectRuns\('hub-exit'\)/.test(SRV) && /onChange\(\(c\) => \{ if \(c && c\.door === 'channel-api'[^\n]*directAccessChanged\(\)/.test(CHW) && /onChange\(\(c\) => \{ if \(c && c\.door === 'channel-api'[^\n]*directGrantsChanged\(\)/.test(WIRE),
    'the wiring: a vault lock and the hub\'s exit end the runs; a grant change by any writer ends a run whose access ended and repaints the storage rows', null);
  { const at0 = MSRC0.indexOf('This credential still has mount points under it — remove those first.'), atEnd = MSRC0.indexOf("this.endDirectRunsOf(id, 'storage-removed')", at0), atFresh = MSRC0.indexOf('this._freshAfresh(id);', at0);
    ok(at0 > 0 && atEnd > at0 && atFresh > atEnd, 'a storage removed ends its runs — after the removal\'s two refusals (a refused removal ends nothing)', { at0, atEnd, atFresh }); }
  ok((OSRC.match(/directAccessChanged\(\)/g) || []).length === 1 && /endRunningCommandsAtStart\(\); \} catch \(e\) \{ log\.warn\(`\[channel-api\] a running command card was not ended at the lift/.test(OSRC) && /p\.status !== 'pending' && p\.status !== 'running'\)/.test(OSRC), 'r14162: ONE road for a grants change (setTiers calls no hook of its own); a running command card is ended at a lift too; a running card is never pruned');
  ok(/if \(m\.direct === true\)/.test(SBM) && /Number\(m\.directGrants\)/.test(SBM) && !/_askDirectGrants|fetchJson\('\/api\/channels\/api'\)/.test(SBM), 'r14130 M6: the page draws the line by the row\'s own cells and asks the hub nothing at a render');
  ok(['cwd_refused: 400', 'hidden_chars: 400', 'storage_blocked: 503', "'spawn-failed': 503", "'mount-unreadable': 409"].every((x) => ART.includes(x)) && /out\.started === true && typeof out\.command === 'string' && !out\.code/.test(ART), 'the route answers the new refusals by name (never a bare 500), and a run that started with its output', null);
  // THE REDS of the door, each a placed change of the tip's own source
  const MSRC = textOf('src/mounts.js');
  const unsealed = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "    env.RCLONE_CONFIG = MountManager.DIRECT_SEAL;   // sealed: a path the hub's user cannot create (r14130 M3)", '    // (the config not sealed)'), 'rclone-unsealed').MountManager, ['read']);
  ok(unsealed.read.sealed === false, 'RED (the config not sealed, in a copy): the child would read the user\'s own rclone config', unsealed.read);
  const unmasked = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, '      secrets = this._directSecrets(m, env);', '      secrets = [];'), 'rclone-unmasked').MountManager, ['read']);
  ok(unmasked.read.secretOut === true, 'RED (the masker seeded with nothing, in a copy): the storage\'s secret reaches the answer', unmasked.read);
  const plainSeeded = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, '      if (!/Enc$/.test(f) || !cell) continue;', '      if (!cell) continue;'), 'rclone-plain-seeds').MountManager, ['read']);
  ok(plainSeeded.read.plainKept === false, 'RED (a plain field seeded, in a copy): an access key\'s id in a listing comes back with a hole (M5)', plainSeeded.read);
  const reask = "    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran: true }), ...fate, withheld: true };   // the access taken away during the run: «it ran», its output withheld";
  const noRecheck = await door(MUT.load('src/server/channel-api.js', mutate(OSRC, reask, '    // (runRclone\'s re-ask removed)'), 'rclone-no-recheck-approve'), MountManager, ['access']);
  ok(noRecheck.accessCard.leaked === true, 'RED (R5, runRclone\'s re-ask removed, in a copy): on the APPROVE road — its only re-ask — an approved run\'s output reaches a conversation whose access was taken away', noRecheck.accessCard);
  const noRecheck2 = await door(MUT.load('src/server/channel-api.js', mutate(mutate(OSRC, reask, '    // (runRclone\'s re-ask removed)'), "    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran }), ...(ran ? { started: true, ...(r.ended ? { ended: r.ended } : {}), withheld: true } : {}), ...(owed || {}) };", '    // (callRclone\'s re-ask removed)'), 'rclone-no-recheck-both'), MountManager, ['revoke']);
  ok(noRecheck2.revoked !== 'api_not_granted', 'RED (R5, BOTH re-asks removed, in a copy): on the call road the access taken away during the run still answers the output', noRecheck2.revoked);
  const awaited = await door(MUT.load('src/server/channel-api.js', mutate(OSRC, '      runRclone(runCtx, p.cred, runC, req, { card: pid }).then(', '      await runRclone(runCtx, p.cred, runC, req, { card: pid }).then('), 'rclone-press-holds'), MountManager, ['press']);
  ok(awaited.press.runningSeen !== 'running', 'RED (R3, the press awaiting the run, in a copy): an Approve holds its press for the whole run (its answer comes after the card already ran)', awaited.press);
  const noLock = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "  endDirectRuns(why = 'hub-exit') { for (const set of this._directLive().values()) for (const rec of [...set]) { try { if (why === 'hub-exit') rec.killNow(why); else rec.stop(why); } catch { } } }", "  endDirectRuns(why = 'hub-exit') { }"), 'rclone-no-lock-kill').MountManager, ['lock']);
  ok(noLock.lockKill.ended !== 'vault-locked', 'RED (a lock that ends nothing, in a copy): the run goes on with the sign-in after the lock', noLock.lockKill);
  const n2red = await runs(MUT.load('src/mounts.js', mutate(MSRC, '        rec.exited = true; clearTimeout(bound); if (rec.hard) { clearTimeout(rec.hard); rec.hard = null; }', '        clearTimeout(bound);'), 'rclone-signal-after-exit').MountManager, ['n2']);
  ok(n2red.n2.kills > 0, 'RED (N2, the exit not marked, in a copy): a lock inside the pipe grace signals the reaped leader\'s number', n2red.n2);
  const n3a = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "    if (typeof mayStart === 'function') { let no = null; try { no = mayStart(); } catch { no = { code: 'api_not_granted', error: 'the access could not be asked again — nothing ran' }; } if (no) return { ok: false, started: false, ...no }; }", '    // (the tier not asked again after the folder)'), 'rclone-no-mayStart').MountManager, ['n3']);
  ok(n3a.n3access.started === true, 'RED (N3, the tier not asked again after the folder\'s await, in a copy): a child starts for an access taken away', n3a.n3access);
  const n3b = await door(ORCH, MUT.load('src/mounts.js', mutate(MSRC, "    if (signal && signal.aborted) return { ok: false, started: false, code: stopWord(signal), error: 'the run was stopped while its folder was judged — nothing ran' };", '    // (a stop during the folder not read)'), 'rclone-no-abort-read').MountManager, ['n3']);
  ok(n3b.n3gone.started === true, 'RED (N3, a stop during the folder\'s await not read, in a copy): a child starts for a caller that is gone', n3b.n3gone);
  const unbounded = await runs(MUT.load('src/mounts.js', mutate(MSRC, '      if (truncated) return;   // (a) past the cut: unread', "      if (truncated) { try { masker.push('out', dOut.write(b)); } catch { } return; }"), 'rclone-scan-past-cut').MountManager, ['flood']);
  ok(unbounded.flood.scanned > 60000, 'RED (R2, stdout past the cut decoded and masked, in a copy): the loop scans every byte of the run', unbounded.flood);
  const sweepComm = await sweep(MUT.load('src/mounts.js', mutate(MSRC, "      if (comm == null || !programs.has(comm.replace(/\\n$/, ''))) continue;", '      // (any program opened)'), 'rclone-sweep-comm').MountManager);
  ok(sweepComm.read.includes(103), 'RED (the program\'s name not read first, in a copy): another program\'s environment is opened', sweepComm.read);
  const sweepNul = await sweep(MUT.load('src/mounts.js', mutate(MSRC, "      const at = environ.startsWith(needle) ? 0 : (() => { const i = environ.indexOf(`\\0${needle}`); return i < 0 ? -1 : i + 1; })();", '      const at = environ.indexOf(needle);'), 'rclone-sweep-nul').MountManager);
  ok(sweepNul.killed.includes(104), 'RED (the mark matched anywhere, in a copy): a mark inside another variable\'s value would be signalled', sweepNul.killed);
}

console.log('⑪c B-1e09: the real-binary section — only on the box\'s named opt-in (VS_RCLONE_REAL_ROW=1), only the pinned path (data/bin/rclone); a named skip everywhere else, an rclone on PATH included');
{
  const bin = path.join(REPO, 'data', 'bin', 'rclone');
  const optIn = process.env.VS_RCLONE_REAL_ROW === '1';
  const there = (() => { try { fs.accessSync(bin, fs.constants.X_OK); return true; } catch { return false; } })();
  if (!optIn) console.log('  · SKIPPED (named): the real-binary section runs only on the box\'s own row (VS_RCLONE_REAL_ROW=1 — 主开发\'s host-binary row, r14130)');
  else if (!there) ok(false, 'the box\'s row opted in but the pinned rclone is not at data/bin/rclone', bin);
  else {
    const { execFileSync } = require('child_process');
    const dir = fs.mkdtempSync(path.join(tmpRoot, 'local-')); fs.mkdirSync(path.join(dir, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(dir, 'top.txt'), 'x'); fs.writeFileSync(path.join(dir, 'a', 'b', 'deep.txt'), 'y');
    const env = { PATH: '/usr/bin:/bin', HOME: dir, RCLONE_CONFIG: MountManager.DIRECT_SEAL, RCLONE_CONFIG_VS_TYPE: 'local' };
    const run = (argv) => { try { return execFileSync(bin, argv, { env, cwd: dir, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return `ERR ${e.status}`; } };
    const lines = (s) => String(s).trim().split('\n').filter(Boolean).sort();
    const shallow = lines(run(F.rcloneArgv(['ls', `VS:${dir}`], { depthAdded: true })));
    const version = run(['version']);
    const help = run(['help']);
    const listed = commandsOfHelp(help) || [];   // the «Available commands:» block alone (r14189); none ⇒ the census below is RED
    ok(shallow.length === 1 && /top\.txt/.test(shallow[0]) && !fs.existsSync(path.dirname(MountManager.DIRECT_SEAL)), `the pinned rclone with the environment's remote and the sealed config: a first --max-depth=1 lists to depth one (${shallow.join(' | ')}), nothing is created at the seal`, shallow);
    ok(/rclone v1\.69\.3/.test(version), 'the pinned path holds rclone v1.69.3', String(version).split('\n')[0]);
    ok(listed.length > 0 && JSON.stringify([...new Set(listed)].sort()) === JSON.stringify([...F.RCLONE_COMMANDS].sort()), 'THE CENSUS: the table holds exactly the pinned binary\'s own command list (its «Available commands:» block)', { notInTable: listed.filter((c) => !F.RCLONE_COMMANDS.includes(c)), notListed: F.RCLONE_COMMANDS.filter((c) => !listed.includes(c)), listed: listed.length });
  }
}

for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 10, label: '' })) ok(verdictOf(c.pass), c.name, c.detail);
fs.rmSync(tmpRoot, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
