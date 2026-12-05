# Zayro Clips 2.0

A responsive, static gaming creator website designed for GitHub Pages. The visual direction uses an original neon Vice-City-inspired palette and cinematic city artwork drawn with CSS. It is not affiliated with Rockstar Games.

## Files
- `index.html` — page structure, metadata, sections, video modal.
- `styles.css` — responsive visual system, desktop/tablet/mobile layouts, RTL support.
- `script.js` — language switching, video filtering/search, YouTube modal, stats.
- `config.js` — channel links, real clip list, and optional channel statistics.
- `assets/favicon.svg` — site icon.

## Update clips
Edit `config.js` and add objects to `videos`:
```js
{ title: "Your video title", game: "Fortnite", type: "SHORTS", url: "https://youtube.com/shorts/VIDEO_ID", duration: "SHORT" }
```
Supported game filters: `GTA VI`, `Fortnite`, and any other value (shown under Other Games). YouTube thumbnails are loaded automatically from the video ID. You may set a custom `thumbnail` URL if needed.

## Update statistics
Set verified values only:
```js
stats: { subscribers: 1200, views: 45000, clips: 38 }
```
Leave a value as `null` to display an em dash. No fake counters are prefilled.

## Change languages
The language selector supports English, Arabic, Spanish and Portuguese. Translation strings are in `script.js`. Arabic automatically switches the page to RTL.

## Publish on GitHub Pages
1. Download and extract `zayro-clips-2.zip`.
2. Open the repository: https://github.com/Ownershehata2030m/zayroclips-links
3. Choose **Add file → Upload files**.
4. Upload the contents of the extracted folder to the repository root (not the enclosing folder). Replace `index.html`, `styles.css`, `script.js`, and `config.js`; upload the `assets` folder.
5. Scroll down and commit to the `main` branch.
6. In **Settings → Pages**, confirm **Deploy from a branch**, branch `main`, folder `/(root)`.
7. Wait for the Pages deployment, then hard-refresh the live site (Ctrl+F5).

## Notes
- This is a static website; no server or paid hosting is required.
- The YouTube player opens in a privacy-enhanced embed when a video card is clicked.
- For accurate thumbnails, keep video URLs valid and public.
- The subscriber/view counts are not fetched live. GitHub Pages cannot safely access YouTube private API credentials; update them manually or connect a suitable public data service later.
- The GTA VI-inspired visual mood is original CSS artwork, not official game artwork or logos.
