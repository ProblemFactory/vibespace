#!/usr/bin/env bash
# THE OWNER's READ OF THE SERVICE's RIGHTS (row B-079b K5's runners, part R1; lane bl-jobs; memo-3 «ownerOneTimeSteps» 2).
# READ-ONLY, the owner's own rights: what the service's account may do, in kinds, verbs and names only (a can-i list as that
# identity works before the account exists). Anything beyond the platform's defaults and, while a target is open, the one rule
# of the access rule (patch on the named Deployments) is SURPLUS, to settle first. Made-up names by default.
# 主开发 r7313 S6: each ask has its own time limit; a flag without its value is said by name; kubectl absent, or an ask the
# cluster refuses (your rights may not impersonate the account) or never answers, ends in ONE plain line.
set -euo pipefail
NS=fleet-users SVC_NS=rollout-system ACCOUNT=releaser
USAGE="usage: check-rights.sh [--namespace <users' ns>] [--service-namespace <ns>] [--account <name>]   (read-only)"
while [ "$#" -gt 0 ]; do
  case "$1" in
    --namespace|--service-namespace|--account)
      if [ "$#" -lt 2 ] || [ -z "$2" ]; then echo "$1 needs a value"; echo "$USAGE"; exit 2; fi
      case "$1" in --namespace) NS="$2" ;; --service-namespace) SVC_NS="$2" ;; --account) ACCOUNT="$2" ;; esac
      shift 2 ;;
    *) echo "$USAGE"; exit 2 ;;
  esac
done
LABEL='^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$'
for n in "$NS" "$SVC_NS" "$ACCOUNT"; do [[ "$n" =~ $LABEL ]] || { echo "not a name: refused"; exit 2; }; done
command -v kubectl >/dev/null 2>&1 || { echo "kubectl is not on PATH: the rights could not be read (nothing was asked)"; exit 1; }
WHO="system:serviceaccount:${SVC_NS}:${ACCOUNT}"
for n in "$NS" "$SVC_NS"; do
  echo "== what ${WHO} may do in ${n} (kinds, verbs, names):"
  if ! said=$(kubectl auth can-i --list --as="$WHO" -n "$n" --request-timeout=30s 2>&1); then
    first=${said%%$'\n'*}; first=${first//[^[:print:]]/}; first=${first:0:160}   # bash's own: the first line, printable, 160 at most
    echo "could not ask what ${WHO} may do in ${n}: refused (your rights may not impersonate that account), no answer in 30 s, or no cluster — kubectl: ${first}"
    exit 1
  fi
  printf '%s\n' "$said"
done
