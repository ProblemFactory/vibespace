'use strict';
// THE ADDRESS THAT ANOTHER COMPUTER OPENS (row B-bc56) — PURE, over the addresses that src/dial-facts.js names for a machine that dials in. A module of its own: that one is carried by the device agent, and nothing of this is.
const { dialAddressCandidates, isLoopbackBase } = require('./dial-facts.js');

/** WHAT A PERSON TYPES INTO ANOTHER COMPUTER'S BROWSER (row B-bc56) — the same candidates, without the networks of containers and virtual machines on this computer, which nobody else is in: the address this page was opened by, or the one
 *  published, where another computer can open it too; else the one of this house's network and the one of the tailnet; else the machine's name → at most two { kind, base } */
const INNER_NET = /^(?:docker|br-|veth|virbr|vmnet|vboxnet|cni|flannel|cali|kube|podman|lxc|lxd)/i;
function openAddresses({ interfaces = {}, ...rest } = {}) {
  const own = Object.fromEntries(Object.entries(interfaces && typeof interfaces === 'object' ? interfaces : {}).filter(([n]) => !INNER_NET.test(n)));
  const rows = dialAddressCandidates({ ...rest, interfaces: own, deviceId: 'x' }).filter((r) => !isLoopbackBase(r.base)), of = (k) => rows.find((r) => r.kind === k);
  const pick = of('origin') || of('relay') ? [of('origin') || of('relay')] : [of('lan'), of('tailscale')].filter(Boolean);
  return (pick.length ? pick : [of('public') || of('hostname')].filter(Boolean)).map(({ kind, base }) => ({ kind, base }));
}
module.exports = { openAddresses, INNER_NET };
