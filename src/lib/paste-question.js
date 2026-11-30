// B-e0df (lane bl-scratch, 主开发 r6340 (9)): which words the paste's «Overwrite?» says on each road — the page's ONE choice, pure (no import,
// no DOM), so a behaviour leg holds it (scripts/test-folder-copy-merge.mjs ⑲). A Cut on THIS machine REPLACES a standing folder (the worker's
// moveOver: set aside, renamed in, removed); every other road that asks MERGES (this machine's copy: the worker's merge; every paste across
// machines: one counted merge).
export function overwriteSays({ op, sameHost, destHost }) {
  return op === 'cut' && sameHost && !destHost ? 'replaced' : 'merged';
}
