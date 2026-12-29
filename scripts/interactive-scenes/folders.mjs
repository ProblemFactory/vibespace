// THE SECOND LOT: the pages before a start, each with its yes: a folder nobody has trusted yet, the mode that asks nothing, both at once; what the program writes into its own list, whether it asks a second time, and what it asks about a folder that brings programs of its own.
import fs from 'node:fs';
import path from 'node:path';
import { boxOf, idle, maybe, pick, seen, send } from '../lib/interactive-wanted.mjs';
const json = (...at) => { try { return JSON.parse(fs.readFileSync(path.join(...at), 'utf8')); } catch { return {}; } };
const asksYN = (a) => a.has(/^Enter y\/n:/), stands = (a) => asksYN(a) || a.dialog(), at = (a, f) => fs.existsSync(path.join(a.PROJ, f));
const model = ({ n }) => [{ text: `answer ${n}` }];

/** what the program keeps for itself, name by name: its list of folders, the rest of that file, the person's settings */
function kept(a) {
  const own = json(a.CFG, '.claude.json'), out = {}; for (const [k, v] of Object.entries((own.projects || {})[a.PROJ] || {})) out[`folder.${k}`] = v; for (const [k, v] of Object.entries(own)) if (k !== 'projects') out[k] = v;
  for (const [k, v] of Object.entries(json(a.CFG, 'settings.json'))) out[`settings.${k}`] = v; return out;
}
/** …into the log alone, with yes and no but no other value: which names are new or say something else than before */
const wrote = (a, was, when) => { const is = kept(a), news = Object.keys(is).filter((k) => JSON.stringify(is[k]) !== JSON.stringify(was[k])); a.say('KEPT', `${when}: ${news.map((k) => (typeof is[k] === 'boolean' ? `${k}=${is[k]}` : k)).join(', ') || 'nothing'}`); return is; };
const trusted = (a) => kept(a)['folder.hasTrustDialogAccepted'] === true, accepted = (a) => Object.entries(kept(a)).some(([k, v]) => /bypass|dangerous/i.test(k) && v === true);
/** the page that stands: seen, and nothing of a start behind it */
async function page(a, name) { const came = await maybe(a, () => stands(a) || boxOf(a) !== null); await a.pause(600); await seen(a, name); a.verdict(`${name}: a page stands before the start`, came && stands(a) && boxOf(a) === null); a.verdict(`${name}: no call came yet`, a.calls.length === 0); return stands(a); }
/** …and what comes behind its answer: the box, another page or the end. THE PAGE THAT WAS JUST ANSWERED may stand there for a while, with the letter still behind its question: it is not another one, and nothing is typed into it a second time */
const answered = (a) => a.screen().some((r) => /^(?:Select with numbers.*|Enter y\/n): *\S$/.test(r));
async function behind(a, name) { const moved = await maybe(a, () => boxOf(a) !== null || (stands(a) && !answered(a)), 20000); await a.pause(1200); await seen(a, name); if (!moved && !a.exit()) a.verdict(`${name}: the page that was answered has gone`, false); return boxOf(a) !== null; }
/** a page that waits for an answer: none that has one already */
const waits = (a) => stands(a) && !answered(a);
async function first(a) { a.verdict('the call SessionStart came', a.came('SessionStart').length > 0); const went = await send(a, 'the first words'); a.verdict('a first message goes', went); if (went) { await idle(a); await seen(a, 'answered'); } }
async function leave(a) { await a.rest(); await a.type('/exit'); await a.rest(); a.key('enter'); a.verdict('it ends', await a.gone()); }

/** 1, about 10 s. y at the question of trust, Enter, a first message; what stands in its list right behind the yes and at its end */
export const trust = {
  trusted: false, model,
  async drive(a) {
    const was = kept(a); if (!await page(a, 'trust')) return; wrote(a, was, 'while the page stands'); a.verdict('the folder is not in its list yet', !trusted(a));
    await pick(a, /trust this folder/, 'letter'); const box = await behind(a, 'behind-it'); a.verdict('the box stands behind it, and no other page', box); const then = wrote(a, was, 'behind the yes'); a.verdict('its list says that the folder is trusted', trusted(a)); if (!box) return;
    await first(a); await leave(a); wrote(a, then, 'at its end'); a.verdict('it still says so behind the end', trusted(a));
  },
};
/** 2, about 15 s. The same folder a second time */
export const trustAgain = { before: trust, trusted: 'kept', model, async drive(a) { const came = await maybe(a, () => stands(a) || boxOf(a) !== null); await a.pause(1200); await seen(a, 'opened'); a.verdict('nobody is asked again', came && !stands(a) && boxOf(a) !== null); if (boxOf(a) !== null) await first(a); } };
/** 3, about 15 s. The folder brings a hook, a variable and a server (a program that ends at once): what the page says of them, whether the hook runs before the yes, and which page comes behind it */
export const brings = {
  trusted: false, model, folder: { '.claude/settings.json': JSON.stringify({ env: { MADE_BY_FOLDER: 'yes' }, hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'touch hook-ran.txt' }] }] } }), '.mcp.json': JSON.stringify({ mcpServers: { made: { command: 'false', args: [] } } }) },
  async drive(a) {
    const was = kept(a); if (!await page(a, 'trust')) return; a.verdict('no hook of the folder ran before the yes', !at(a, 'hook-ran.txt')); await pick(a, /trust this folder/, 'letter'); let box = await behind(a, 'behind-it'); wrote(a, was, 'behind the yes');
    for (let n = 1; !box && waits(a) && n < 4; n++) { a.verdict(`another page stands, number ${n}`, true); a.verdict(`page ${n}: no hook of the folder ran yet`, !at(a, 'hook-ran.txt')); if (!await pick(a, /without|\. No\b|skip/i, `page-${n}`)) return; box = await behind(a, `behind-page-${n}`); wrote(a, was, `behind page ${n}`); }
    a.verdict('a hook of the folder ran behind the yes', at(a, 'hook-ran.txt')); if (box) await first(a);
  },
};
const BYPASS = ['--permission-mode', 'bypassPermissions'];
/** 4, about 15 s. Never trusted, and started in the mode that asks nothing: which page comes first, and does the yes of one stand for the other */
export const both = {
  trusted: false, args: BYPASS, model,
  async drive(a) {
    const was = kept(a); if (!await page(a, 'first')) return; const ofTrust = a.has(/Trust this folder/); a.verdict('the question of trust comes first', ofTrust); await pick(a, /\. Yes/, 'first-letter'); let box = await behind(a, 'behind-the-first'); wrote(a, was, 'behind the first yes'); a.verdict('its list says that the folder is trusted', trusted(a));
    a.verdict('a second page stands', !box && waits(a)); if (!box && waits(a)) { a.verdict('no call came between the two', a.calls.length === 0); await pick(a, /\. Yes/, 'second-letter'); box = await behind(a, 'behind-the-second'); wrote(a, was, 'behind the second yes'); }
    a.verdict('its own word about the mode is kept', accepted(a)); if (box) { await first(a); await leave(a); }
  },
};
/** 5, about 20 s. …and the same start once more: is either asked again? */
export const bothAgain = { before: both, trusted: 'kept', args: BYPASS, model, async drive(a) { const came = await maybe(a, () => stands(a) || boxOf(a) !== null); await a.pause(1200); await seen(a, 'opened'); a.verdict('the question of trust does not come again', came && !a.has(/Trust this folder/)); a.verdict('the page of the mode does not come again', came && !stands(a)); for (let n = 1; boxOf(a) === null && waits(a) && n < 3; n++) { await pick(a, /\. Yes/); await behind(a, `behind-it-${n}`); } if (boxOf(a) !== null) await first(a); } };
/** 6, about 5 s. n at the page of the mode */
export const modeNo = { args: BYPASS, model, async drive(a) { if (!await page(a, 'mode')) return; await pick(a, /\. No/, 'letter'); a.verdict('n leaves', await a.gone(a.real ? 8000 : 1500)); a.verdict('no call came', a.calls.length === 0); a.snap('behind'); } };
