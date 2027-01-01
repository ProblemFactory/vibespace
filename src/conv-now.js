'use strict';
// WHAT A CONVERSATION DOES NOW: ONE WORD, READ FROM THE CONVERSATION ITSELF (the owner, 2026-12-31: «有个真正的状态展示，可以采集对应对话的真正的状态，而不是依赖agent写的那个状态»). PURE (CJS). The one table of the states and the one verdict; the page draws it (src/lib/conv-now.js), the hub reads what only it can see (src/server/conv-now.js).
//   writes · thinks · runs a command · works: any other step · helpers: waits for the ones it started, in its turn or after it · on: its turn runs, and which step it is nobody has said yet
//   you: something waits for the person, a permission or a question of the program's own; or an open one in For you, and its turn is over (one that asked and works on says what it does, with `asks`) · queue: it is held back, by its lead or by a limit, till `until` (`limit`: by a limit; `latest`: at the latest then, for its account may be another one before)
//   lead: its turn is over, and a question of its lies with whoever leads its team, since then; or its program stands still in its turn until that one has answered (the hub says so, src/server/team-approvals.js stands) · rests: its turn is over · stopped: it does not run · terminal: it runs where nobody can say more · away: VibeSpace does not reach it: the link to its machine is down or held back, or what it runs by could not be read here (`notReached`)
// What an agent writes of itself is no state: it is a remark (`remarkOf`), and stands beside the state, never in its place.
const BUSY = Object.freeze(['writes', 'thinks', 'runs', 'works', 'helpers', 'on']), STATES = Object.freeze([...BUSY, 'you', 'lead', 'queue', 'rests', 'stopped', 'terminal', 'away']), busy = (does) => BUSY.includes(does);

/** the facts of one row → { does, at: since when, until?, latest?, asks?: it works, and a question of its stands open }. `status`: 'live' | 'tmux' | 'external' | 'stopped' · `terminal`: it is drawn as a terminal · `says`: that terminal's own word ({ is, kind }, src/terminal-says.js) · `turn`: the hub's word of a chat's turn · `hub`: what the hub read out of its end ({ does, at }) · `hold`: its team's hold on it ({ at, until }, src/team-record.js heldOf) · `limit`: what stopped it (the row's `stoppedBy`) · `asks`: its open questions in For you, `askedAt`: since when · `lead`: a question of its lies with its lead, { at } · `away`: its machine is not reached · `endedAt` */
function doesOf({ status = 'stopped', terminal = false, says = null, turn = '', hub = null, hold = null, limit = null, asks = 0, askedAt = null, lead = null, away = false, endedAt = null } = {}) {
  const runs = (status === 'live' || status === 'tmux') && !away && (terminal ? !!says && says.is === 'working' : turn === 'running'); if (asks > 0 && !runs) return { does: 'you', at: askedAt };
  if (away) return { does: 'away', at: null }; if (status === 'external') return { does: 'terminal', at: null }; if (status !== 'live' && status !== 'tmux') return { does: 'stopped', at: endedAt };
  // WHAT HOLDS IT BACK counts once its turn is over: its team's hold, whoever set it; a limit, where it goes on by itself (`waiting`: at that hour, or before it where its account serves again). One that does not is at rest, and its card says what stopped it
  const back = hold ? { does: 'queue', at: hold.at || null, ...(hold.until ? { until: hold.until } : {}) } : limit && limit.kind === 'quota' && limit.waiting ? { does: 'queue', limit: true, at: limit.at || null, ...(limit.resetsAt ? { until: limit.resetsAt, latest: true } : {}) } : null;
  const open = asks > 0 ? { asks: true } : {}, led = lead ? { does: 'lead', at: lead.at || null } : null;   // (what it waits for stands before what holds it back: the answer ends that wait, and it is no rest)
  if (terminal) return !says || (says.is === 'waiting' && (!says.kind || says.kind === 'dialog')) ? { does: 'terminal', at: null } : says.is === 'idle' && led ? led : says.is === 'idle' && back ? back : { does: { working: 'on', waiting: 'you', idle: 'rests' }[says.is] || 'terminal', at: says.at || null, ...open };   // (`dialog`: a menu that the person opened there waits for nobody)
  const is = hub && STATES.includes(hub.does) ? { does: hub.does, at: hub.at || null, ...(hub.left ? { left: true } : {}) } : null, goesOn = is && is.does === 'rests' && hub.next ? { until: hub.next } : {};   // (it set itself an hour to go on at, and the hub has that from its job)
  if (turn === 'waiting') return is && is.does === 'you' ? is : { does: 'you', at: is ? is.at : null }; if (turn === 'running') return { ...(is && (busy(is.does) || is.does === 'you' || is.does === 'lead') ? is : { does: 'on', at: null }), ...open };
  if (is && is.does === 'you' && is.left) return is;   // (`left`: what its turn left out for the person's yes, now that this turn is over; the hub's older word of a question in the turn gives way)
  return (is && is.does === 'helpers' ? null : led) || back || (is && (!busy(is.does) || is.does === 'helpers') && is.does !== 'you' ? { ...is, ...goesOn } : { does: 'rests', at: is && !busy(is.does) ? is.at : null, ...goesOn });
}

/** THE WORD OF THE LINK TO IT on its row (`remoteState`: src/server/input-road.js linkDownWord, and what a start of the hub could not read): is it not reached then? */
const notReached = (word) => !!word && word !== 'connected';

/** WHAT ITS AGENT SAYS OF ITSELF (`vibespace-status`) → { sign: 'stuck' | 'asks' | 'look' | 'done' | null, words, at } | null. `working` is none: whether it works is seen. `now`: doesOf's; a «done» goes as soon as it works again. Any of them is over once a turn began and ended behind it, which the hub writes into the record (`past`, src/session-status.js turnOver). `by`: who said it, the agent of itself or the person ('user') */
const SIGNS = Object.freeze({ blocked: 'stuck', 'needs-input': 'asks', review: 'look', done: 'done' });
function remarkOf(status, now) {
  if (!status || status.past || (status.lies && status.lies.with === 'lead')) return null; const at = Number(status.at) || 0, sign = SIGNS[status.state] || null; if (sign === 'done' && now && busy(now.does)) return null;
  const words = String(status.reason || '').trim(); return sign || words ? { sign, words, at, ...(status.setBy === 'user' ? { by: 'user' } : {}) } : null;
}
/** does something of it wait for the person: it stands still for them, or works on and has a question of its open */
const waits = (n) => !!n && (n.does === 'you' || n.asks === true);
module.exports = { STATES, BUSY, busy, waits, notReached, doesOf, remarkOf };
