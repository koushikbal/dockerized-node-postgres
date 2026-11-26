#!/usr/bin/env bash
# Runs against the real stack started by docker compose.
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"

echo "Waiting for the API to report healthy..."
for i in $(seq 1 30); do
  if curl -fs "$BASE_URL/health" > /dev/null; then break; fi
  if [ "$i" -eq 30 ]; then echo "API never became healthy"; exit 1; fi
  sleep 2
done

echo "Creating a note..."
id=$(curl -fs -X POST "$BASE_URL/notes" \
  -H 'Content-Type: application/json' \
  -d '{"title":"integration","body":"written to postgres"}' | sed -E 's/.*"id":([0-9]+).*/\1/')
echo "Created note $id"

echo "Reading it back..."
curl -fs "$BASE_URL/notes/$id" | grep -q '"title":"integration"'

echo "Deleting it..."
status=$(curl -s -o /dev/null -w '%{http_code}' -X DELETE "$BASE_URL/notes/$id")
[ "$status" = "204" ]

echo "All integration checks passed"
