// ROW B-8b15 (主开发 r8212 (b)): THE COVER MATRIX, GENERATED — one table for the box suite's real driver (test-browser-x-picture ⑩) and
// the fast twin (test-browser-cover ⑤). Dimensions:
//   tree:  light · open (a component's open root) · closed (a closed root) · nested (a root inside a root)
//   words: text · slotText (slotted text) · slotEl (a slotted element) · twoSlots (through two slots)
//   deco:  none · childIcon · pseudoTarget (a pseudo on the target) · pseudoChild (on a child) · pseudoHost (on the host) · label (a wrapping label)
//   cover: none · sibling (an element over its centre) · fixed (a fixed dialog) · backdrop (an ancestor's pseudo backdrop) · inRoot (a cover in the same root)
// Every deco × cover pair once (30 scenes), the tree × words shapes cycled through them; a pair a shape cannot carry is moved to its
// nearest (a light tree has no host and no root: pseudoHost → childIcon, inRoot → sibling; slotted words need a root). The inner
// button REPORTS ITS OWN CLICK from inside its root (a closed one too) — the ground truth of «the press landed on the target».
export const TREES = ['light', 'open', 'closed', 'nested'];
export const WORDS = ['text', 'slotText', 'slotEl', 'twoSlots'];
export const DECOS = ['none', 'childIcon', 'pseudoTarget', 'pseudoChild', 'pseudoHost', 'label'];
export const COVERS = ['none', 'sibling', 'fixed', 'backdrop', 'inRoot'];
const SHAPES = TREES.flatMap((tree) => (tree === 'light' ? [{ tree, words: 'text' }] : WORDS.map((words) => ({ tree, words }))));
export function coverScenes() {
  const out = [];
  for (let i = 0; i < DECOS.length * COVERS.length; i++) {
    const sh = SHAPES[i % SHAPES.length];
    let deco = DECOS[i % DECOS.length], cover = COVERS[Math.floor(i / DECOS.length) % COVERS.length];
    if (sh.tree === 'light' && deco === 'pseudoHost') deco = 'childIcon';
    if (sh.tree === 'light' && cover === 'inRoot') cover = 'sibling';
    out.push({ name: `m${String(i).padStart(2, '0')}-${sh.tree}-${sh.words}-${deco}-${cover}`, ...sh, deco, cover });
  }
  return out;
}
/** The page of a scene. `report(id, ev)` = the JS expression text that reports an event (the suite's collector). */
export function coverMatrixPage(sc, { collector = '/covhit' } = {}) {
  const n = sc.name;
  const rep = `const R=(ev,id)=>fetch('${collector}?n=${n}&ev='+ev+'&id='+encodeURIComponent(id),{cache:'no-store'}).catch(()=>{});`;
  const docRep = `['pointerdown','mousedown','click'].forEach((k)=>document.addEventListener(k,(e)=>{const x=e.target;R(k,(x&&(x.id||x.tagName))||'');},true));`;
  const btnStyle = 'position:relative;width:120px;height:50px;font-size:16px';
  const pseudoCss = 'content:"";position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;background:#888;z-index:2';
  const icon = sc.deco === 'childIcon' ? '<i id=ic style="display:inline-block;width:16px;height:16px;background:#888;vertical-align:middle"></i>' : '';
  const pchild = sc.deco === 'pseudoChild' ? '<span id=pc class=pc style="position:absolute;left:0;top:0;right:0;bottom:0"></span>' : '';
  const innerCss = `${sc.deco === 'pseudoTarget' ? `#t::before{${pseudoCss}}` : ''}${sc.deco === 'pseudoChild' ? `.pc::after{${pseudoCss}}` : ''}${sc.cover === 'inRoot' ? '#rc{position:absolute;left:40px;top:0;width:40px;height:50px;background:#fff;z-index:5}' : ''}`;
  // the button reports its OWN click (from inside its root): the ground truth
  const own = (inRoot) => `${inRoot ? 'r' : 'document'}.getElementById('t').addEventListener('click',()=>R('click','t'));`;
  let body = '', defs = '';
  const words = sc.words === 'text' ? 'Target' : '<slot></slot>';
  const light = sc.words === 'slotEl' ? '<span id=lw>Target</span>' : 'Target';
  if (sc.tree === 'light') {
    body = `<style>${innerCss}</style><button id=t style="${btnStyle}">${icon}${pchild}Target</button>`;
    defs = own(false);
  } else {
    const mode = sc.tree === 'closed' ? 'closed' : 'open';
    const inner = `<style>${innerCss}</style><div style="position:relative;display:inline-block"><button id=t style="${btnStyle}">${icon}${pchild}${words}</button>${sc.cover === 'inRoot' ? '<div id=rc></div>' : ''}</div>`;
    defs += `customElements.define('x-btn',class extends HTMLElement{constructor(){super();const r=this.attachShadow({mode:'${mode}'});r.innerHTML=${JSON.stringify(inner)};${own(true)}}});`;
    if (sc.tree === 'nested' || sc.words === 'twoSlots') {
      // a root inside a root: <x-wrap> holds <x-btn> in its own root; the words pass its slot, then x-btn's (two slots)
      defs += `customElements.define('x-wrap',class extends HTMLElement{constructor(){super();const r=this.attachShadow({mode:'${mode}'});r.innerHTML=${JSON.stringify(`<x-btn id=xb>${sc.words === 'text' ? '' : '<slot></slot>'}</x-btn>`)};}});`;
      body = `<x-wrap id=xw>${sc.words === 'text' ? '' : light}</x-wrap>`;
    } else body = `<x-btn id=xb>${sc.words === 'text' ? '' : light}</x-btn>`;
  }
  const hostPseudo = sc.deco === 'pseudoHost' ? `x-btn{position:relative;display:inline-block}x-btn::before{${pseudoCss}}` : '';
  const backdrop = sc.cover === 'backdrop' ? 'body.modal::after{content:"";position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.4);z-index:10}' : '';
  const wrapped = sc.deco === 'label' ? `<label id=lb style="display:inline-block">${body}</label>` : body;
  const cov = sc.cover === 'sibling' ? '<div id=cov style="position:absolute;left:140px;top:100px;width:40px;height:50px;background:#fff;z-index:10"></div>' : sc.cover === 'fixed' ? '<div id=cov role=dialog aria-modal=true style="position:fixed;left:0;top:0;right:0;bottom:0;background:#fff;z-index:10">Consent</div>' : '';
  return `<!doctype html><title>cov ${n}</title><style>${hostPseudo}${backdrop}</style><body${sc.cover === 'backdrop' ? ' class=modal' : ''} style="margin:0;background:#fff"><div style="position:absolute;left:100px;top:100px">${wrapped}</div>${cov}<script>${rep}${defs}${docRep}${sc.tree === 'light' ? '' : ''}R('load','-');</` + 'script>';
}
