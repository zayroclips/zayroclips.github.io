# Zayro Clips — zayroclips.github.io

Static site for the Zayro Clips gaming channel, served at https://zayroclips.github.io/ .
Original neon Vice-City-inspired artwork and CSS. Not affiliated with Rockstar Games.

## Files (site root)
- `index.html` — page structure, sections, video modal, blog reader, comments form.
- `styles.css`, `enhance.css` — visual system, responsive layouts, RTL support.
- `script.js`, `enhance.js` — language switching, filters, YouTube modal, blog reader, theme.
- `config.js` — channel links, clip list, blog articles (all 11 languages), stats.
- `lang.js` — interface strings for the 11 languages.
- `manifest.webmanifest`, `sw.js` — installable app + offline cache (scope `/`).
- `assets/` — logo, favicons, banner, section bands, hero cover, OG image.

## Update clips
Edit `config.js` and add objects to `videos`:
```js
{ title: "Your video title", game: "Fortnite", type: "SHORTS", url: "https://youtube.com/shorts/VIDEO_ID", duration: "SHORT" }
```

## Update the blog
Blog posts live in `config.js` (`blog` / per-language bodies). Each post needs a body for
`ar, en, es, ru, pt, de, hi, id, ja, fr, it`; missing bodies fall back to English.

## Publish
Commit to `main`. GitHub Pages serves the repository root.
Bump the `CACHE` constant in `sw.js` whenever HTML, CSS or JS changes, so returning
visitors are not served a stale copy.

## Notes
- `backup/root-before-v3` branch holds the previous (pre-multilingual) root site.
- `/v3/` now redirects to `/`; the site itself lives only at the root.
