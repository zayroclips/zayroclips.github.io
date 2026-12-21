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
# A string English has and a language does not falls back to English on the page,
# and nothing caught it: nine languages showed "LEAVE A COMMENT" in English.
node scripts/check-i18n-coverage.mjs || exit 1
# The English visitor reads the markup itself, so the heads baked into it
# have to carry the same words the page shows after the scripts run.
node scripts/check-page-heads.mjs || exit 1
# A cache stamp that walks backwards hands out a ?v= link that can open an older
# cached copy, so the build fails if it is not newer than the committed one.
node scripts/check-stamp.mjs || exit 1

# The office page shows counters baked into the encrypted data, so a todos
# snapshot newer than that data means the export was skipped.
node scripts/check-office-fresh.mjs || exit 1

# Images and videos are replaced under the same filename, and Pages serves them
# with max-age=600: an unstamped one shows the old picture to visitors for ten
# minutes after a publish.
node scripts/check-images.mjs || exit 1

exec node scripts/test-run.mjs
