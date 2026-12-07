// B-2c87 (主开发 r9541 / r9650 / r9706): THE RELAY'S DROPS IN WORDS — src/stream-model.js relayDropsOf's parts → the stream chip's
// title lines, each part its own sentence: the machine's packets toward this viewer, the viewer's packets the machine could not hand
// to its stream, the viewer's packets the hub's gate dropped (which can hold its key-frame requests). '' when nothing was dropped or
// nothing was counted; a count of nought is never said in a parenthesis. A count, never a cause. `t` is the page's own
// (src/lib/i18n.js, handed in by src/lib/stream-stats.js), so scripts/test-stream-stats.mjs §10 reads the sentences with a stand-in.
// Imports nothing.
export function relayDropsText(d, t) {
  if (!d) return '';
  return [
    ...(d.toViewer ? [d.toViewer.full
      ? t('On the relay the machine dropped {n} of its packets to this viewer ({full} because the device link was full)', { n: d.toViewer.n, full: d.toViewer.full })
      : t('On the relay the machine dropped {n} of its packets to this viewer', { n: d.toViewer.n })] : []),
    ...(d.fromViewer ? [t('On the relay the machine dropped {n} of this viewer’s packets before they reached its stream', { n: d.fromViewer.n })] : []),
    ...(d.hub ? [d.hub.stalls
      ? t('On the relay the hub dropped {n} of this viewer’s packets to the machine, which can include its key-frame requests ({k} times the device link was full)', { n: d.hub.stalled, k: d.hub.stalls })
      : t('On the relay the hub dropped {n} of this viewer’s packets to the machine, which can include its key-frame requests', { n: d.hub.stalled })] : []),
  ].join('\n');
}
