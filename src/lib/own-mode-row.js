// THE FIRST ROW OF A LIST OF PERMISSION MODES (主开发 r19992). It names none, so the agent program's own setting counts, and the row says which mode that is now: «Claude Code’s own setting (now: Ask every time)». It said «Default», and three readers of
// three asked what that is. Drawn here for the New Session form and for a conversation's own settings; the sentences, and which programs have such a setting to read, stand in the one table of the modes' words (src/harness-settings-words.js OWN_MODE);
// which mode it is the hub says (src/server/permission-rules.js modeNow).
// NEVER A GUESS: another machine's setting, one handed over in the arguments and an answer that did not come are «cannot be read»; while the hub is asked, and where no folder stands yet, the sentence has no brackets.
import { OWN_MODE, OWN_MODE_WORDS as W } from '../harness-settings-words.js';
import { permissionModeWords } from './permission-mode-labels.js';
import { splitExtraArgs } from '../mode-args.js';   // the ONE split of a person's extra arguments
import { fetchJson } from './utils.js';
import { t } from './i18n.js';

const own = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, String(k)) ? o[k] : null);
/** Does a start of this program that names no mode go by a setting that can be told here? `again`: of a conversation that is taken up again, where some go on in its own mode (in a terminal all do) */
export const tellsOwnMode = (backend, { again = false, terminal = false } = {}) => { const row = own(OWN_MODE, backend); return !!row && (!again || (row.again === true && !terminal)); };

/** `now`: undefined = not asked or not answered yet · null = not known · '' = none is picked there · a mode's word → { text, title } */
export function ownModeWords(backend, now, tr = t) {
  const row = own(OWN_MODE, backend), program = row.name;
  if (now === undefined) return { text: permissionModeWords(backend, '', tr), title: '' };
  if (now === null) return { text: tr(W.unread, { program }), title: '' };
  if (now === '') return { text: tr(W.none, { program }), title: tr(W.noneWhy, { program, auto: tr(W.auto) }) };
  const said = own(row.says, now), mode = said ? tr(said) : permissionModeWords(backend, now, tr) || String(now).slice(0, 40);
  return { text: tr(W.now, { program, mode: mode.replace(/\s*[(（][^()（）]*[)）]$/, '') }), title: '' };   // (it stands in brackets itself: a sentence that ends in some leaves them to the list below)
}

/** ONE PLACE'S ASKS: the newest wins, and an answer to an older question is dropped */
export function ownModeAsk({ ask = fetchJson, waitMs = 150 } = {}) {
  let key = '', now, timer = null, drawn = null;
  const drop = () => { clearTimeout(timer); key = ''; now = undefined; drawn = null; };
  /** `at` = { backend, cwd ('' = no folder stands there yet), host, account, args, terminal, again: a conversation that is taken up again }; `draw` is handed the words at once, and again when the hub has answered */
  const show = (at, draw) => {
    const row = own(OWN_MODE, at.backend); if (!row) { drop(); return; }
    const handed = splitExtraArgs(at.args).some((w) => row.handed.some((f) => w === f || w.startsWith(`${f}=`)));
    if (at.host || handed || (row.of === 'folder' && !at.cwd)) { drop(); draw(ownModeWords(at.backend, at.host || handed ? null : undefined)); return; }
    const q = new URLSearchParams({ backend: at.backend, mode: at.terminal ? 'terminal' : 'chat', ...(row.of === 'folder' ? { cwd: at.cwd } : { accountId: at.account || '' }), ...(at.again ? { again: '1' } : {}) }).toString();
    if (q !== key) {
      drop(); key = q;
      timer = setTimeout(async () => {
        const r = await ask(`/api/permission-mode-now?${q}`); if (key !== q) return;
        now = r && typeof r.mode === 'string' ? r.mode : null; drawn?.(ownModeWords(at.backend, now));
      }, waitMs);
    }
    drawn = draw; draw(ownModeWords(at.backend, now));
  };
  return { show, drop };
}
