#!/usr/bin/env bash
# THE OWNER's READ OF THE SERVICE's RIGHTS (row B-079b K5's runners, part R1; lane bl-jobs; memo-3 «ownerOneTimeSteps» 2).
# READ-ONLY, the owner's own rights: what the service's account may do, in kinds, verbs and names only (a can-i list as that
# identity works before the account exists). Anything beyond the platform's defaults and, while a target is open, the one rule
# of the access rule (patch on the named Deployments) is SURPLUS, to settle first. Made-up names by default.
set -euo pipefail
NS=fleet-users SVC_NS=rollout-system ACCOUNT=releaser
while [ "$#" -gt 0 ]; do
  case "$1" in
    --namespace) NS="${2:-}"; shift 2 ;;
    --service-namespace) SVC_NS="${2:-}"; shift 2 ;;
    --account) ACCOUNT="${2:-}"; shift 2 ;;
    *) echo "usage: check-rights.sh [--namespace <users' ns>] [--service-namespace <ns>] [--account <name>]   (read-only)"; exit 2 ;;
  esac
done
LABEL='^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$'
for n in "$NS" "$SVC_NS" "$ACCOUNT"; do [[ "$n" =~ $LABEL ]] || { echo "not a name: refused"; exit 2; }; done
WHO="system:serviceaccount:${SVC_NS}:${ACCOUNT}"
for n in "$NS" "$SVC_NS"; do
  echo "== what ${WHO} may do in ${n} (kinds, verbs, names):"
  kubectl auth can-i --list --as="$WHO" -n "$n"
done
