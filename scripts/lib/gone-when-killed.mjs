// scripts/lib/gone-when-killed.mjs — A SUITE THAT IS KILLED TAKES ITS FOLDERS AWAY FIRST (主开发 r20231). scratch.mjs removes them as the process exits, and a signal ends a process without that:
// three runs of one suite that had been given a hundred seconds each left two gigabytes in the temporary folder, which a release then could not write to. Imported for its effect, by the suites that write much.
// (A suite that holds the loop goes at its next turn: who gives it a time gives it some seconds more before the hard end, `timeout -k`.)
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(s, () => process.exit(1));
