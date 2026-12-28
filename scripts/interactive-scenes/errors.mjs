// THE SECOND LOT: a model that answers with a fault: twice 500 and then well, a 401, a message behind a wall.
import { idle, maybe, seen, send } from '../lib/interactive-wanted.mjs';
const fault = (status, type, message, headers = {}) => ({ status, headers, body: { type: 'error', error: { type, message } } });
const good = [{ text: 'a good answer' }];

export const server = {
  model: ({ n }) => (n <= 2 ? fault(500, 'api_error', 'made fault') : good),
  async drive(a) {
    await a.ready(); await send(a, 'go'); await a.pause(300); await a.rest(); a.snap('first'); a.verdict('it asks again by itself', await maybe(a, () => a.asked().length > 1, 20000)); await a.pause(300); await a.rest(); a.snap('second');
    await maybe(a, () => a.asked().length > 2, 30000); await idle(a); await a.pause(500); await seen(a, 'end'); a.verdict('the turn ended well', a.came('Stop').length === 1 && !a.came('StopFailure').length);
  },
};
export const signIn = {
  model: ({ state }) => (state.good ? good : fault(401, 'authentication_error', 'made refusal')),
  async drive(a) {
    await a.ready(); await send(a, 'go'); a.verdict('the turn ends with a call StopFailure', await maybe(a, () => a.came('StopFailure').length, 40000)); await idle(a); await a.pause(500); await seen(a, 'refused'); a.verdict('the model was asked once', a.asked().length === 1);
    a.state.good = true; await send(a, 'and now'); await idle(a); await a.pause(500); await seen(a, 'end'); a.verdict('the next message is answered', a.came('Stop').length === 1);
  },
};
export const behindTheWall = {
  model: ({ state }) => (state.good ? good : fault(429, 'rate_limit_error', 'made limit', { 'retry-after': '3600' })),
  async drive(a) {
    await a.ready(); await send(a, 'go'); await maybe(a, () => a.came('StopFailure').length, 15000); await idle(a); await seen(a, 'wall'); a.state.good = true; await send(a, 'and now'); await idle(a); await a.pause(500); await seen(a, 'end'); a.verdict('the next message is answered', a.came('Stop').length === 1);
  },
};
