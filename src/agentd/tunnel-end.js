'use strict';
// src/agentd/tunnel-end.js — ONE SOCKET OF A TUNNEL AND ITS CHANNEL, the same at both ends of the link (主开发 r15990 A, lane
// bl-tests-chrome). DEVICE, beside the frame code it asks (mux.js), and the hub's client loads both: the agent's two doors (a service it dialed, a
// program that came to a listener of the hub's) and the hub's one (its own door to such a program). It keeps nothing past its socket.
//
// A channel may have one window (256 KiB) on the way before the far end grants more; what does not fit waits in the Mux's queue. That the
// channel ENDED is told on the control line, or by a CLOSE, and neither waits for a grant. So:
//  · AN ORDERLY END IS TOLD AFTER THE CHANNEL'S OWN BYTES: when the queue is out. An abort (a reset, an error) is told at once and what
//    was queued goes. An error after the socket's FIN was read is a fault of writing back to it, never a cut of what it sent.
//  · A SOCKET THAT HAS ENDED TAKES NOTHING MORE, AND GRANTS IT. The far side may go on sending while the end waits, and no 'drain' comes
//    any more: without the grant two ends that each wait for the other's would stand for good. One window of such bytes; past it the
//    end is told as an abort (nobody reads there, and TCP answers that with a reset).
//  · THE FAR SIDE'S END IS NO RESET: what came before it is given to our socket whole, then the socket ends. It is read on meanwhile (a
//    socket closed with bytes unread is a reset, which takes with it what was still to be written); those bytes have no channel any more,
//    and past one window of them the socket is ended where it stands. The rest needs no link: a link that ends meanwhile cuts nothing.
// WHAT ENDS A WAIT: the queue is out; the far side's own end; the link's death; the bound above. A rest ends when our socket has given it all
// to the machine, or closes. NEITHER ENDS BY TIME: who takes nothing for an hour is a paused download, ordinary on a forward (主开发 r15625).
const { INITIAL_WINDOW } = require('./mux.js');

const sentWhole = (sock, bad) => !bad || sock.readableEnded;
const takesNoMore = (sock) => sock.destroyed || sock.writableEnded;
const pastOneWindow = (bytes) => bytes > INITIAL_WINDOW;
const giveTheRest = (sock) => { sock.resume(); sock.destroySoon(); };
const noMore = (mux, chan) => mux.forget(chan);

/** `tell()` ends the channel at this side, once: its entry goes, and the far side is told as this end tells it; a far side that ended first is
 *  told when our socket is through with the rest.
 *  → { take, writable, left } — bytes from the far side · the channel's queue is out · the channel is over at the far side (`rest`: in order,
 *  and what came before it is still ours to give; else the socket ends at once) */
function tunnelEnd(mux, chan, sock, tell) {
  let waits = false, over = false, left = false, owed = 0, dropped = 0;   // owed: taken from the channel, not yet by the socket
  // dropped: ONE count for two directions that never both run on these sockets (none is made half-open). take() drops only when our socket has ended or
  // is destroyed, and no 'data' comes from it then; 'data' drops only after left(), when the channel's entry is gone and take() is asked no more. A half-open
  // socket could do both: it needs a count for each.
  const grant = (n) => { if (n > 0) { try { mux.credit(chan, n); } catch { } } };
  const settle = () => { const n = owed; owed = 0; grant(n); };
  const end = () => { if (over) return; over = true; tell(); noMore(mux, chan); };
  sock.on('drain', settle);
  sock.on('data', (d) => {
    if (over) return;
    if (left) { dropped += d.length; if (pastOneWindow(dropped)) sock.destroy(); return; }
    try { if (!mux.data(chan, d)) sock.pause(); } catch { }
  });
  sock.on('close', (bad) => {
    if (!left && sentWhole(sock, bad) && mux.queued(chan) > 0) { waits = true; settle(); return; }
    end();
  });
  return {
    take(b) {
      if (takesNoMore(sock)) {
        dropped += b.length;
        if (pastOneWindow(dropped)) { sock.destroy(); end(); } else grant(b.length);
        return;
      }
      let ok = false; try { ok = sock.write(b); } catch { }   // granted as the socket truly drains: a fast far side never piles a whole transfer up here
      if (ok) grant(b.length); else owed += b.length;
    },
    writable() { if (waits) end(); else { try { sock.resume(); } catch { } } },
    left(rest) { left = true; if (waits) { end(); return; } try { if (rest) giveTheRest(sock); else sock.destroy(); } catch { } },
  };
}
module.exports = { tunnelEnd };
