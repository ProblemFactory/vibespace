'use strict';
// IS THIS THE JOB A PERSON WAS SHOWN? (主开发 r17078 / r17082, lane bl-storage.) A job runs outside the sandbox its conversation's program runs its own commands in, so where nobody was asked it is not
// made (src/mode-reach.js jobDoor), and a person's yes counts for the very job whose words they saw: `vibespace-job run "…" --name …`, word for word, never for another one made while that command runs.
// So the words are read here AS THE TOOL READS THEM (data/bin/vibespace-job: its flags, then the body it sends), and what comes out is held against the body that came. Everything the two hold must be
// the same: the command, the name, the folder, the times, and what gives a job more than its command does (kept up, published, a port, the jobs it may read, its memory, …). A field the tool never
// sends, a flag it does not know: not that job. LEFT_OUT stands by name: words for the agent or the person, which give the job nothing.
// PURE. The tool stays a program of its own (a paired machine holds a copy), so its reading stands twice; scripts/test-jobs-cli-body.mjs holds this one to what the real tool sends, flag by flag
const path = require('node:path');
const { parseVault, familyOf, ownerOf, cardShowsAll } = require('./vault-job.js');

const BOOL_FLAGS = Object.freeze(['stdin-open', 'notify-user', 'notify-ok', 'keep-up', 'publish', 'urgent']);
/** the flags `run` knows (its RUN_FLAGS) */
const FLAGS = Object.freeze(['name', 'note', 'context', 'cwd', 'until', 'timeout', 'stdin-open', 'notify', 'notify-user', 'notify-ok', 'memory',
  'keep-up', 'restart', 'port', 'publish', 'view', 'control', 'every', 'jitter', 'cron', 'at', 'text', 'urgency', 'urgent', 'vault', 'propose-wake', 'may-read']);
/** what of a body is not compared: notes for later, whom its end tells (a person or this conversation, which may always be told), a wake that a person is asked about by itself; and what is no part of the job */
const LEFT_OUT = Object.freeze(['note', 'context', 'notify', 'notifyUser', 'notifyOk', 'urgent', 'proposeWake', 'token', 'stopWithOwner']);
/** how far a time written «+5m» may lie from the one that came: the tool counts from its own start, this from the call's arrival */
const AT_SLACK_MS = 120000;

/** the call helper's own flag is no word of the job: it goes first, as the tool takes it out (src/cli-call.js takeTimeout) */
function withoutWait(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) { if (words[i] === '--') return [...out, ...words.slice(i)]; if (words[i] === '--call-timeout') i++; else if (!words[i].startsWith('--call-timeout=')) out.push(words[i]); }
  return out;
}
/** a call's words behind the tool's name → { flags, pos } as the tool reads them, or null where one is no flag of a run */
function flagsOf(words) {
  const flags = Object.create(null), pos = [];
  for (let i = 0; i < words.length; i++) {
    const a = words[i], more = i + 1 < words.length && !words[i + 1].startsWith('--');
    if (!a.startsWith('--')) { pos.push(a); continue; }
    const k = a.slice(2);
    if (!FLAGS.includes(k)) return null;
    if (k === 'vault') { if (more) (flags.vault = Array.isArray(flags.vault) ? flags.vault : []).push(words[++i]); else flags.vault = true; }
    else flags[k] = !BOOL_FLAGS.includes(k) && more ? words[++i] : true;
  }
  return { flags, pos };
}
function dur(v) {
  const m = /^(\d+(?:\.\d+)?)(s|m|h|d)?$/.exec(String(v || ''));
  return m ? Math.round(+m[1] * ({ s: 1e3, m: 60e3, h: 3600e3, d: 86400e3 }[m[2] || 'm'])) : null;
}
/** a time as it was written → { at, about }: `about` = counted from now, so it is only nearly the one that came */
function timeOf(s, now) {
  if (/^\d+$/.test(s)) return { at: Number(s), about: false };
  const rel = /^\+\s*((\d+)\s*h)?\s*((\d+)\s*m)?\s*((\d+)\s*s)?$/.exec(s.replace(/\s+/g, ''));
  if (rel && (rel[2] || rel[4] || rel[6])) return { at: now + (Number(rel[2] || 0) * 3600 + Number(rel[4] || 0) * 60 + Number(rel[6] || 0)) * 1000, about: true };
  return { at: new Date(s).getTime(), about: false };
}

/** one call's words → { body, about, cwd }: the body the tool makes of them, its folder aside; `cwd` = the one they name, null where it is the folder the command stands in. null: they are no `run` of one command */
function bodyOfWords(words, now) {
  const read = flagsOf(withoutWait(words)); if (!read) return null;
  const { flags, pos } = read;
  if (pos[0] !== 'run' || pos.length !== 2 || !pos[1]) return null;
  if (flags.at !== undefined && typeof flags.at !== 'string') return null;
  const when = !flags.every && !flags.cron && flags.at ? timeOf(flags.at, now) : null;
  if (flags.at && !(when && when.at)) return null;   // a time the tool cannot read, or one beside a schedule: it sends nothing
  const schedule = flags.every ? { everyMs: dur(flags.every), jitterPct: Number(flags.jitter) || 20 } : flags.cron ? { cron: flags.cron } : when ? { at: when.at } : null;
  const task = {
    cmd: { argv: ['sh', '-c', pos[1]] }, untilOutput: flags.until || null, timeoutMs: flags.timeout ? dur(flags.timeout) : null, stdinOpen: !!flags['stdin-open'],
    memoryMb: typeof flags.memory === 'string' ? flags.memory : undefined, restart: flags.restart || 'on-failure', ports: [flags.port].filter(Boolean).map(Number), publish: !!flags.publish,
    ...(flags.vault ? { vault: flags.vault === true ? [''] : flags.vault } : {}),
  };
  const body = { kind: schedule ? 'cron' : flags['keep-up'] ? 'service' : 'task', name: flags.name, schedule, access: { view: flags.view || 'group', control: flags.control || 'session' },
    ...(flags['may-read'] !== undefined ? { mayRead: flags['may-read'] === true ? '' : flags['may-read'] } : {}), ...(schedule ? {} : task) };
  if (schedule) body.action = { type: 'spawn-task', task };   // (spelled as the tool spells it: a schedule's task, never a For-you item's action)
  return { body, about: !!(when && when.about), cwd: typeof flags.cwd === 'string' && flags.cwd ? flags.cwd : null };
}

const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** a value as one text: its keys in order, what is not there (or undefined) left away */
const textOf = (v) => (Array.isArray(v) ? `[${v.map(textOf).join()}]` : plain(v) ? `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${textOf(v[k])}`).join()}}` : JSON.stringify(v === undefined ? null : v));
const less = (o, names) => Object.fromEntries(Object.entries(o).filter(([k]) => !names.includes(k)));
/** the task a body starts: its own fields, or a schedule's */
const taskOf = (b) => (plain(b) && plain(b.action) && plain(b.action.task) ? b.action.task : b);
/** what of a body is compared (its folder aside) */
function heldOf(b) {
  const cmd = (t) => (plain(t.cmd) ? { ...t, cmd: less(t.cmd, ['cwd']) } : t), top = cmd(less(b, LEFT_OUT));
  return plain(top.action) && plain(top.action.task) ? { ...top, action: { ...top.action, task: cmd(less(top.action.task, LEFT_OUT)) } } : top;
}

/** THE JOB THAT CAME (a create's body, as it came) → { is(words): are these its own words, its folder aside · from({ words, cwd }): does the folder they name, or stand in, be its folder } (src/mode-reach.js behindYes asks both).
 *  A folder is compared as it is written: one reached through a link is written out with --cwd. One that is not written plainly («/p/link/../x», which the system may read as another place than its words) is no match: the tool sends none */
function jobShown(came, { now = Date.now() } = {}) {
  const b = plain(came) ? came : {}, held = heldOf(b), cmd = taskOf(b).cmd, folder = plain(cmd) && typeof cmd.cwd === 'string' ? cmd.cwd : null;
  return {
    is(words) {
      const w = bodyOfWords(words, now); if (!w) return false;
      if (w.about && plain(b.schedule) && Math.abs(Number(b.schedule.at) - w.body.schedule.at) <= AT_SLACK_MS) w.body.schedule.at = b.schedule.at;
      return textOf(heldOf(w.body)) === textOf(held);
    },
    from({ words, cwd }) {
      const w = bodyOfWords(words, now), at = w && w.cwd !== null ? (w.cwd[0] === '/' ? w.cwd : cwd && path.posix.resolve(cwd, w.cwd)) : cwd;
      return !!folder && !!at && path.posix.resolve(at) === folder;
    },
  };
}

/** the run the ENGINE makes of a create (src/jobs.js create): a schedule's task, else the job itself. A task that stands in any other shape of body is none, and so are the values it names */
const runOf = (b) => (b.kind !== 'cron' ? b : plain(b.action) && b.action.type === 'spawn-task' && plain(b.action.task) ? { ...b.action.task, vault: b.action.task.vault === undefined ? b.vault : b.action.task.vault } : {});
/** what a job may have where the vault's card is its ask (src/vault-job.js askCardOf). That card tells its kind, its name, its command and its folder, and THAT it runs on a schedule. It does NOT say when (the schedule's times), nor --until, --timeout and
 *  --stdin-open: with those it stands as the ask all the same (主开发 r17136). And what a job is where nobody asked for more */
const CARD_TELLS = Object.freeze(['kind', 'name', 'cmd', 'restart', 'schedule', 'untilOutput', 'timeoutMs', 'stdinOpen', 'vault', 'action', 'owner', ...LEFT_OUT]), PLAIN_JOB = Object.freeze({ ports: [], publish: false, access: { view: 'group', control: 'session' } });
const onItsCard = (o) => Object.keys(o).every((k) => CARD_TELLS.includes(k) || o[k] === undefined || o[k] === null || textOf(o[k]) === textOf(PLAIN_JOB[k]))
  && (o.cmd === undefined || o.cmd === null || (plain(o.cmd) && Object.keys(o.cmd).every((k) => k === 'argv' || k === 'cwd') && cardShowsAll([].concat(o.cmd.argv)) && cardShowsAll([o.cmd.cwd || ''])));
/** WILL THE VAULT's CARD ASK THE PERSON ABOUT THIS JOB? It names a key its person stored, and each such use of it by a new job is asked by its own card, which shows the command and the folder (src/vault-job.js verdictOf):
 *  that card is the ask where the command and the folder stand on it to their end, and where the job has nothing more. One whose command the card cuts or masks a part of, one that is published, takes a port, reads other jobs, or has more memory, another
 *  access or an environment of its own is asked about in the program, where its whole line stands. CARD_TELLS says what goes past untold.
 *  `spec` = the create's (its owner in it) */
function vaultAsks(spec) {
  const run = runOf(spec), v = parseVault(run.vault), owner = ownerOf(spec);
  return v.ok && v.refs.some((r) => { const f = familyOf(r.ref, owner); return f.ok && f.family === 'free'; }) && onItsCard(spec) && onItsCard(run);
}

module.exports = { jobShown, vaultAsks, FLAGS, BOOL_FLAGS, LEFT_OUT, AT_SLACK_MS };
