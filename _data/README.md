# Zayro Clips — zayroclips.pages.dev

Static site for the Zayro Clips gaming channel, served at https://zayroclips.pages.dev/ (zayroclips.github.io forwards to it).
Original neon Vice-City-inspired artwork and CSS. Not affiliated with Rockstar Games.

## Pages
Twelve pages plus three legal ones. The committed HTML is the source of truth (see the generator note below):

| Page | File |
| --- | --- |
| Home (hero, featured, clips, blog, games, community, socials) | `index.html` |
| Clips library (search, filters, sort, in-site player) | `videos.html` |
| Playlists | `playlists.html` |
| Games (one section per world, its own colour) | `games.html` |
| Blog (eleven languages, reads in the page) | `blog.html` |
| Community (vote, weekly poll, best clip, rating, ideas, comments) | `community.html` |
| Socials (YouTube, TikTok, Instagram) | `socials.html` |
| About | `about.html` |
| Contact | `contact.html` |
| Privacy / Terms / Copyright | `privacy.html`, `terms.html`, `copyright.html` |
| Cairo Taxi 4.0 landing page (noindex until launch) | `cairo-taxi-game.html` |

**Tests:** run `./test.sh` from the repo root (not `npm test`). `package.json` lives in `_data/` so Cloudflare Pages never starts its own build; `npm test` inside `_data/` also works.

**الحي هو المصدر، المولّد متأخر — متشغلوش بـ`--force`.** The pages committed here are the source of truth; the generator is behind them and refuses to overwrite them by default.

`build/pages.mjs` writes every page, `sitemap.xml` and `robots.txt` from one shell,
so the header, footer, social strip and meta never drift apart. Run it after editing
a page:

```bash
node build/pages.mjs
```

## Files
- `config.js` — channel, social accounts, games, community endpoint, the clip list and
  the blog articles in all eleven languages. This is the content file.
- `lang.js` — interface strings for the eleven languages (home page vocabulary).
- `lang-pages.js` — interface strings for the eight pages, same eleven languages.
- `app.js` — one runtime for every page: language, theme, sound, feed, player, community.
- `styles.css`, `enhance.css` — the v3 visual system (unchanged).
- `pages.css` — the additive layer for the new pages.
- `data/videos.json` — uploads synced from the channel RSS feed by GitHub Actions.
- `sw.js` — service worker: network-first for pages, scripts and data, cache-first for images.
- `scripts/sync-youtube.mjs` — the RSS sync script.
- `build/sync-youtube.workflow.yml` — the six-hourly GitHub Actions workflow. Move it to
  `.github/workflows/sync-youtube.yml` to switch the sync on: pushing it needs a token with
  the `workflow` scope, which the current one does not have.
- `tests/smoke.test.mjs` — `npm test`.

## Content
Clips live in `config.js` (`videos`) and are refreshed automatically from
`data/videos.json`. Blog articles live in `config.js` (`posts`) with a body per
language: `ar, en, es, pt, de, fr, hi, id, it, ja, ru`. A missing body falls back to
English, so a new article can ship before every translation is written.

## Publish
Commit to `main`. GitHub Pages serves the repository root. Bump `VERSION` in `sw.js`
when HTML, CSS or JS changes, so returning visitors pick the new files up.

## Notes
- `backup/root-before-v4` holds the previous root site before the eight-page build.
- `/v3/` redirects to `/`; the site itself lives only at the root.
