#!/bin/sh
# Runs the site's tests from the repo root.
# npm is not used here on purpose: a package.json at the root makes Cloudflare
# Pages start its own build, so package.json lives in _data/ and this script
# points at the tests explicitly.
set -e
cd "$(dirname "$0")"
node scripts/split-lang.mjs --check || exit 1
# The edge renders every page from assets/i18n-pages.json, so a language file
# edited without rebuilding that bundle never reaches the live page.
node scripts/build-page-languages.mjs --check || exit 1
exec node scripts/test-run.mjs
