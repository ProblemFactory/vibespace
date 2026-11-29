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
    : side === 'not-reached' ? t('That machine did not answer, so the removed mount may still be mounted there; its link no longer opens anything.')
    : '');
};
export const remountToastText = (r, { t, saidText }) => {
  const fate = r && r.undoSide ? driveFateText(r.undoSide, r.undoDrive, t) : '';
  const now = r && r.said ? saidText(r.said) : fate ? t('Mounted again.') : t('Mounted');
  return fate ? `${now} ${fate}` : now;
};
