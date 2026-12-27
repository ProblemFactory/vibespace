#!/usr/bin/env node
// ONE CALL OF AN INTERACTIVE CLAUDE CODE TO OUR DOOR AND BACK (row B-1c52: the third mode, Chat (interactive)). The program starts it
// as a hook command: the call's JSON comes on stdin, goes to the wrapper's loopback door, the door's answer goes to stdout.
//   interactive-call.mjs <event>
//     VIBESPACE_INTERACTIVE_DOOR    http://127.0.0.1:<port>, nothing but loopback is taken
//     VIBESPACE_INTERACTIVE_TOKEN   this start's own token: in the environment, never on the command line
// Used for SessionStart, which the program calls by command alone, and for every call where the person's own settings limit calls over
// http. A held question keeps this process waiting: no time limit of its own. The program ends it, or the door closes the call.
// Whatever goes wrong here prints NOTHING and ends with 0: the program then goes on as if no answer was given, and asks in its own
// terminal. A word on stdout would be an answer.
import http from 'node:http';

const MAX = 16 * 1024 * 1024;   // a plan or a file as large as this is no call of ours
const event = process.argv[2] || '', door = process.env.VIBESPACE_INTERACTIVE_DOOR || '', token = process.env.VIBESPACE_INTERACTIVE_TOKEN || '';
const quiet = () => process.exit(0);
process.on('uncaughtException', quiet); process.on('unhandledRejection', quiet);
for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, quiet);
if (!/^\w+$/.test(event) || !/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(door) || !/^[\w.-]+$/.test(token)) quiet();
const agent = new http.Agent({ keepAlive: false });   // our own: the shared one may be told by the environment to go through a proxy, and the token with it

const chunks = []; let size = 0;
process.stdin.on('error', quiet);
process.stdin.on('data', (c) => { size += c.length; if (size > MAX) quiet(); chunks.push(c); });
process.stdin.on('end', () => {
  const body = Buffer.concat(chunks);
  const req = http.request(`${door}/call/${event}`, { method: 'POST', agent, headers: { 'content-type': 'application/json', 'content-length': body.length, authorization: `Bearer ${token}` } }, (res) => {
    const back = []; let got = 0;
    res.on('error', quiet); res.on('aborted', quiet);
    res.on('data', (c) => { got += c.length; if (got > MAX) quiet(); back.push(c); });
    res.on('end', () => { if (res.statusCode !== 200 || !got) quiet(); process.stdout.write(Buffer.concat(back), quiet); });
  });
  req.on('error', quiet); req.end(body);
});
