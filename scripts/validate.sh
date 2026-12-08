#!/usr/bin/env bash
set -euo pipefail

npm test
npm run check
npm run build
smoke_output=/tmp/skill-evidence-trail-smoke.md
rm -f "$smoke_output"
npm run smoke
npm run package:check
test -s "$smoke_output"

echo "validate: skill-evidence-trail passed"
