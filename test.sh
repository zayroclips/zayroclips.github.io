#!/bin/sh
# Runs the site's tests from the repo root.
# npm is not used here on purpose: a package.json at the root makes Cloudflare
# Pages start its own build, so package.json lives in _data/ and this script
# points at the tests explicitly.
set -e
cd "$(dirname "$0")"
node scripts/split-lang.mjs --check || exit 1
exec node scripts/test-run.mjs
