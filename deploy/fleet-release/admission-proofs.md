# The fence's proofs — `fleet-release-only` (row B-079b, unit K4; the design memo of round 3, «theSecondFence»)

Made-up names throughout: the users' namespace `fleet-users`, the service's namespace `rollout-system`, its account `releaser`.
The standing files in this folder are YAML's JSON form ON PURPOSE: the suites read them with the runtime's own JSON parser,
and no YAML reader is written or added.

None of these expressions was run on a cluster. Several things cannot be confirmed from documents:
- the type checker's view of the map form (validation 3);
- the cost of comparing a whole pod template (over budget is an error, and with `failurePolicy: Fail` an error refuses: fail
  closed);
- that a real token carries the namespace's account group (the match's second arm).

So the proofs are a GATE AT EVERY OPEN. The owner's command makes them, as the service's identity (impersonation), with
server-side dry runs on one release still staged and held. A dry run passes the same authorization, so the binding exists
during the proofs, with the service at replicas 0:

Each patch hands its Deployment over on standard input, four fields and no more (`kubectl patch -f -`). Named among the arguments,
the client would first READ the Deployment, which the service may not do, and the proof would answer «cannot get resource». So no
proof needs a right beyond the one it proves.

- **P1** the pure flip (the three-operation patch) is ADMITTED.
- **P2** the flip plus one changed template byte is REFUSED. This also catches a SKIPPED policy: RBAC alone would admit it.
- **P3** the flip plus one added Deployment annotation is REFUSED.
- **P4** the flip plus `replicas: 2` is REFUSED.
- **P5** the same flip on a Deployment outside the Role's names answers 403.
- **P6** the can-i list as that identity shows exactly the one rule beyond the platform's defaults (one row for each name
  the rule holds).
- **P7** (informing, not blocking) a patch with no operation on a held Deployment is REFUSED. If it is admitted, the README
  says the identity can read each named Deployment at any time while a target is open.

If any of P1 to P6 is wrong: the binding and the Role are removed again, the service is not started, the target is not set,
and the staged releases are released by the owner's hand. ONCE, at the acceptance, the same proofs are repeated with a real
short-lived token of the service's account made by the owner, so the impersonated view and the real one are shown equal.

If the real server refuses the map form (validation 3), it becomes one clause a field (replicas, selector, template,
strategy, minReadySeconds, revisionHistoryLimit, progressDeadlineSeconds). The list is then re-read at each server upgrade.

A RENAMED NAMESPACE makes both match arms false, and the policy is SKIPPED in silence (back to the RBAC width): P2 catches it.

EVEN PROVEN, the fence bounds WHAT a release is, never WHEN. «Every staged pod, once, with no yes» stays possible by rule for
as long as the binding stands. Until the proofs have held once on the real server, the honest sentence is the wide one: the
named Deployments of one namespace, whole.
