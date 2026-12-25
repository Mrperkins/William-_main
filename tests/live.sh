#!/bin/sh
# Real cards must stay off until the owner approves the terms, and call answering must stay off until he ticks it.
# Run from the repository with nothing else on port 8788. Uses a stand-in live key; never a real one.
set -e
cp .dev.vars /tmp/devvars.keep; cp .dev.vars.example .dev.vars
sed -i 's/^STRIPE_SECRET_KEY=.*/STRIPE_SECRET_KEY=sk_live_standin/' .dev.vars
setsid node tests/fake.mjs >/dev/null 2>&1 & F=$!
setsid npx wrangler dev --port 8788 --local >/tmp/live.log 2>&1 & W=$!
trap 'cp /tmp/devvars.keep .dev.vars; kill -- -$F -$W 2>/dev/null' EXIT
D() { npx wrangler d1 execute william-and-main --local --command "$1" >/dev/null 2>&1; }
P() { curl -s -X POST -H 'content-type: application/json' -H 'origin: http://localhost:8788' localhost:8788/api/checkout -d "{\"svc\":$1,\"biz\":\"A\",\"owner\":\"B\",\"phone\":\"1\",\"mail\":\"a@b.co\",\"agree\":true}"; }
want() { case "$3" in *"$2"*) echo "ok  $1";; *) echo "BAD $1: $3"; exit 1;; esac; }
for i in $(seq 40); do curl -s -o /dev/null localhost:8788/api/open && break; sleep 1; done
D "DELETE FROM docs; DELETE FROM hits"
want "no terms, no payment" "open yet" "$(P '["site","google"]')"
D "INSERT INTO docs(coll,id,json,at) VALUES('settings','main','{\"termsOk\":\"2026-12-30\"}',1)"
want "terms approved, payment opens" "clientSecret" "$(P '["site","google"]')"
want "calls refused until tested" "open soon" "$(P '["site","google","booking","calls","follow"]')"
D "DELETE FROM docs; DELETE FROM hits"
