// THE MOUNTS PAGE'S TWO VERDICTS, PURE (B-1754's follow, lane nl-mounts, 主开发 r5954) — the page draws by them and a suite reads
// them as the page does (scripts/test-mount-argv.mjs ⑬b):
//   answerFailed — does the page's api() (src/lib/mounts-dialog.js) read an answer as a FAILURE? Its HTTP status said so, or its
//                  body names `error`. A success never names `error`: an unconfirmed push mount (net use asked, no answer came)
//                  answers 200 with its state under `said`, and the page reads it as the success it is (the dialog closes)
//   pushRowState — a push row's state on its card: 'unconfirmed' (the record's own mark — net use asked, no answer came — across a
//                  restart, whether or not its machine is online now, until Unmount ends it or a re-mount replaces it: no probe
//                  confirms a Windows mount today), 'down' (its machine offline), 'gone' (the machine's own table lost it), 'up'
//   driveFateText — B-dfaf's cure round (主开发 r6092 (b)–(d)): what became of a Windows push row's drive when its mount was removed (an
//                  Unmount, or a re-mount's undo), each fate as it is — kept, another's, not known, failed to go; '' when nothing is to say
//                  (`t` is the page's translator: every sentence has its zh and ja rows)
//                  and of a terminal's programs on a paired machine whose end was not confirmed at its Unpair (B-fb3d)
//   awayTerminalsText — the Unpair dialog's sentence for a machine that is not connected: nobody can ask it, so a terminal's program may
//                  still run there ('' for a connected one: it is asked before its link is cut)
//   terminalsEndText — a paired machine's row (`terminalsEnd` of GET /api/hosts, src/dtach-fact.js rowOf): it cannot keep a terminal's program when
//                  its link drops, and what cures it ('' for one that can, and while that is not known)
//   remountToastText — a re-mount's toast: the new mount's own sentence (or «Mounted») AND the removed mount's drive, never one for the other
export const answerFailed = (res, d) => !res || !res.ok || !!(d && d.error);
export const pushRowState = (m, { down = false } = {}) => (m && m.unconfirmed ? 'unconfirmed' : down ? 'down' : m && m.remoteMounted === false ? 'gone' : 'up');
export const driveFateText = (side, drive, t) => {
  const p = { drive: String(drive || '') };
  return (
    side === 'drive-unknown' ? t('This hub did not know which drive on that machine was the removed mount’s, so a drive it mapped there stays; its link no longer opens anything. Remove it there (net use).')
    : side === 'drive-newer' ? t('Drive {drive} on that machine now belongs to a newer mount of this hub, so nothing was removed there.', p)
    : side === 'drive-other' ? t('Drive {drive} on that machine did not name the removed mount’s address (another mapping holds it, or the answer was in a form this hub does not know), so nothing was removed there. If it is that mount’s, its link no longer opens anything: remove it there (net use {drive} /delete).', p)
    : side === 'drive-shared' ? t('Another mount of this hub on that machine has the same address, so this hub cannot tell whose drive {drive} is; nothing was removed there. If it is the removed mount’s, its link no longer opens anything: remove it there (net use {drive} /delete).', p)
    : side === 'drive-port' ? t('This hub does not hold the removed mount’s tunnel on that machine now, so another mount may use its address; nothing was removed on drive {drive} there. If it is the removed mount’s, its link no longer opens anything: remove it there (net use {drive} /delete).', p)
    : side === 'drive-not-said' ? t('That machine did not say what drive {drive} holds, so nothing was removed there. If it is the removed mount’s, its link no longer opens anything: remove it there (net use {drive} /delete).', p)
    : side === 'drive-left' ? t('Removing drive {drive} on that machine failed, so it stays mapped; its link no longer opens anything. Remove it there (net use {drive} /delete).', p)
    : side === 'terminals-left' ? t('Not every program in a terminal there was confirmed ended: some may still run on that machine.')
    : side === 'not-reached' ? t('That machine did not answer, so the removed mount may still be mounted there; its link no longer opens anything.')
    : '');
};
/** The toast after an Unpair (`gone` = its answer, `fates` = what became of the drives and programs there). Paired again under its name meanwhile: it stays, and is not said to be unpaired */
export const unpairedText = (gone, name, fates, t) => (gone && gone.pairedAgain ? [t('"{name}" was paired again while its old pairing was being removed: the new pairing stays.', { name }), ...fates].join(' ')
  : fates.length ? `${t('Unpaired.')} ${fates.join(' ')}` : t('Unpaired'));
/** …and the words that stand from the press to the answer where it is connected: its programs are asked first, up to 15 s ('' for one that is away: nobody is asked) */
export const askingText = (h, t) => (h && h.online ? t('Asking {name} to end its programs…', { name: h.name }) : '');
export const awayTerminalsText = (h, t) => (h && h.online ? '' : t('This machine is not connected now: a program in a terminal there may still run.'));
export const terminalsEndText = (d, t) => (d && d.state === 'no' ? t('Terminals on this machine end when its connection drops. Once dtach is installed there, new terminals keep running.')
  : d && d.state === 'windows' ? t('Terminals on a Windows machine end when its connection drops.') : '');
/** 主开发 r12770 (d): a re-mount's REFUSAL after its undo (it goes on, or it was lost) says what the undo left on the machine — the old drive's
 *  fate, by the answer's params (undoSide / undoDrive) — as its success toast does; any other refusal is its words alone */
export const remountRefusalText = (err, { t }) => {
  const p = (err && err.body && err.body.params) || {};
  const fate = p.undoSide ? driveFateText(p.undoSide, p.undoDrive, t) : '';
  const words = String((err && err.message) || '');
  return fate ? `${words} ${fate}` : words;
};
export const remountToastText = (r, { t, saidText }) => {
  const fate = r && r.undoSide ? driveFateText(r.undoSide, r.undoDrive, t) : '';
  const now = r && r.said ? saidText(r.said) : fate ? t('Mounted again.') : t('Mounted');
  return fate ? `${now} ${fate}` : now;
};
/** 主开发 r7317 (5) / r8170 (10): A START REFUSED BECAUSE ITS FOLDER's STORAGE IS DOWN, in the reader's language — a job's press and a desktop
 *  application's launch (src/lib/jobs-panel.js, src/lib/desktop-app-launcher.js): `storage` = { why, name } of the hub's refusal; a storage being
 *  connected says so (never «not connected»); `t` = the page's translator (every sentence has its zh and ja rows) */
export const storageRefusalText = (storage, t) => {
  const name = String((storage && storage.name) || '');
  return storage && storage.why === 'vault_locked' ? t('Not started: its folder is on {name}, which opens after the vault is unlocked — start it again then.', { name })
    : storage && storage.why === 'mount_starting' ? t('Not started: its folder is on {name}, which is being connected right now — start it again in a moment.', { name })
      : t('Not started: its folder is on {name}, which is not connected right now — start it again once it is back.', { name });
};
