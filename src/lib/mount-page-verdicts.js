// THE MOUNTS PAGE'S TWO VERDICTS, PURE (B-1754's follow, lane nl-mounts, 主开发 r5954) — the page draws by them and a suite reads
// them as the page does (scripts/test-mount-argv.mjs ⑬b):
//   answerFailed — does the page's api() (src/lib/mounts-dialog.js) read an answer as a FAILURE? Its HTTP status said so, or its
//                  body names `error`. A success never names `error`: an unconfirmed push mount (net use asked, no answer came)
//                  answers 200 with its state under `said`, and the page reads it as the success it is (the dialog closes)
//   pushRowState — a push row's state on its card: 'unconfirmed' (the record's own mark — net use asked, no answer came — across a
//                  restart, whether or not its machine is online now, until Unmount ends it or a re-mount replaces it: no probe
//                  confirms a Windows mount today), 'down' (its machine offline), 'gone' (the machine's own table lost it), 'up'
export const answerFailed = (res, d) => !res || !res.ok || !!(d && d.error);
export const pushRowState = (m, { down = false } = {}) => (m && m.unconfirmed ? 'unconfirmed' : down ? 'down' : m && m.remoteMounted === false ? 'gone' : 'up');
