'use strict';
/**
 * WHO BEGAN THE TURN THAT A PROGRAM ASKS ABOUT (主开发 r19946: a command in the background ended, or an alarm that the agent set itself rang, and the hub took that turn for the person's).
 *
 * The hub stamps what it writes into a conversation itself: the person's words (`_userInputAt`), and what goes in with nobody typing (`_machineInputAt`). Claude Code begins turns that pass by both: a job of its own ended, its scheduler fires. So its prompt hook names the words that it was asked about
 * (data/bin/vibespace-hook.mjs, the header X-VibeSpace-Prompt-Is: how long they are, their digest, and whether they are the program's own notice of a job; never the words), and here it is said whose they are:
 *   'person'  they typed it. Also where nothing tells it: one line too many is asked of nobody for that
 *   'again'   VibeSpace's own «continue» behind a limit: the turn that was cut goes on, whoever began it
 *   'hub'     VibeSpace handed it over: a message of another conversation, a job's notice …
 *   'own'     the program began it. In a chat every word of the person's goes through the hub, so there this is whatever it was not given to send (src/sent-provenance.js has the digests of that), with nothing typed and nothing handed over since the last turn was asked about. In a terminal it is the program's notice alone
 * WORDS THAT WERE TYPED BEGIN ONE TURN (`taken`): a program that says the person's very words again at each hour of a schedule says them by itself from the second time on.
 * THE DIGEST IS ASKED FIRST, the two stamps where it finds nothing, and a stamp counts only until a turn was asked about behind it: a lead is woken by its members all day, so what the hub wrote last is nearly always newer than what the person typed, and by that alone every alarm of its own would be another conversation's.
 * TWO ASK IT: the line that reminds an agent how to speak to the person (src/agent-routes.js), and the talk (src/talk-said.js), for what such a turn says last answers nobody: where the chat's live list has the words of the program's scheduler as if they had been typed, `listOf` says whose they are. In the program's own file they bear its mark.
 */
const SP = require('../sent-provenance.js');

const SETTLES_MS = 10e3;   // ONE DELIVERY IS STAMPED TWICE, before it is posted and once its post has answered, and the program's hook asks in between (src/server/conversation-deliver.js armTurn): the second stamp lies behind that ask, and was asked about all the same. So long a post may take here. A message that comes within it is called the program's own: it is reminded as it would be, and its card says whose it is
const OWN_MAX = 200, TAKEN_MAX = 200, NEAR_MS = 10 * 60e3;   // the program's own prompts that are remembered of a chat (one every ten minutes, for more than a day) · …and the person's words that a turn was asked about · how far the card of one may stand from its ask
const HEAD = 'x-vibespace-prompt-is', HEAD_RE = /^(\d{1,9}):([0-9a-f]{16})(:own)?$/, asked = new WeakMap();

/** the hook's word of its prompt → { n, h, own? } | null: another program's ask, or a hook from before this */
const promptOf = (req) => { const m = HEAD_RE.exec(String((req && req.headers && req.headers[HEAD]) || '')); return m ? { n: Number(m[1]), h: m[2], ...(m[3] ? { own: true } : {}) } : null; };
const num = (x) => Number(x) || 0;

/** `s`: the session · `req`: its ask, judged once however often its route is entered · `conv`: the conversation, by which VibeSpace keeps what it sent */
function whoBegan(s, req = null, { conv = null, now = Date.now(), rowsOf = SP.rowsOf } = {}) {
  if (req && asked.has(req)) return asked.get(req); const p = promptOf(req), u = num(s && s._userInputAt), m = num(s && s._machineInputAt), was = s && s._prompted; let by = 'person';
  const row = p && !p.own && conv ? (rowsOf(conv) || []).filter((r) => r && r.n === p.n && r.h === p.h && now - r.at < SP.LATE_MS && !(r.k === 'typed' && was && (was.taken || []).includes(`${r.at}:${r.h}`))).pop() : null, chat = !!p && !!s && s.mode === 'chat', at = num(was && was.at);
  if (p && p.own) by = 'own'; else if (row) by = row.k === 'typed' ? 'person' : row.k === 'auto-resume' ? 'again' : 'hub';
  else if (m > u && (!chat || m > at + SETTLES_MS || !at)) by = 'hub'; else if (chat && !(u > at)) by = 'own';
  if (req) asked.set(req, by); if (s && p) s._prompted = { at: now, ...(row && row.k === 'typed' ? { taken: [...((was && was.taken) || []), `${row.at}:${row.h}`].slice(-TAKEN_MAX) } : was && was.taken ? { taken: was.taken } : {}), own: [...((was && was.own) || []), ...(by === 'own' && !p.own ? [{ at: now, n: p.n, h: p.h }] : [])].slice(-OWN_MAX) };
  return by;
}

/** DO THESE WORDS GO INTO A TURN THAT RUNS? Claude Code asks for such words too, and no turn begins with them (src/server/session-brain.js has its turn's init and its result) */
const intoTurn = (s) => !!(s && s._turnOpen && s._turnOpen.live === true);

/** A CHAT'S LIST, with the prompts of its program's own as what they are. The very list where there is none */
function listOf(s) {
  const list = s && s._normalizer && s._normalizer.messages, own = s && s._prompted && s._prompted.own; if (!Array.isArray(list) || !own || !own.length) return list || null;
  let out = null; for (let i = list.length - 1; i >= 0 && !(num(list[i] && list[i].ts) < own[0].at - NEAR_MS); i--) { const c = cardOf(s, list[i]); if (c !== list[i]) (out = out || list.slice())[i] = c; } return out || list;
}
/** …one card of it */
function cardOf(s, c) {
  const own = s && s._prompted && s._prompted.own; if (!own || !own.length || !c || c.role !== 'user' || c.typed === true || c.originKind || !Array.isArray(c.content)) return c;
  const text = SP.fold(c.content.map((b) => (b && b.type === 'text' && typeof b.text === 'string' ? b.text : '')).join('')), near = own.filter((x) => x.n === text.length && Math.abs(x.at - num(c.ts)) < NEAR_MS);
  return near.length && near.some((x) => x.h === SP.digestOf(text)) ? { ...c, originKind: 'wakeup' } : c;
}

module.exports = { HEAD, SETTLES_MS, promptOf, whoBegan, intoTurn, listOf, cardOf };
