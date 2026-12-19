/* Keep data/videos.json in step with the channel.
   Reads YouTube's public uploads feed (no key, no quota, updated by YouTube),
   checks every new and archived ID against the public YouTube Data API,
   and keeps the fields the site already shows (views, type, big thumbnails).
   Run it on a schedule; it is safe to run as often as you like. */
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { retainPublicUploads } from "./youtube-public-status.mjs";

const channelId = process.env.YOUTUBE_CHANNEL_ID || "UCbkBJHqhKCcBPc6uUTTG1fA";
const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
const file = new URL("../data/videos.json", import.meta.url);

const decode = (s) => String(s || "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));

function gameFor(text) {
  const s = String(text || "").toLowerCase();
  if (/gta|grand theft/.test(s)) return "GTA VI";
  if (/fortnite/.test(s)) return "Fortnite";
  if (/minecraft/.test(s)) return "Minecraft";
  if (/\bai\b|generated|cinematic/.test(s)) return "AI Video";
  return "Other";
}

let existing = { videos: [] };
try {
  existing = JSON.parse(await readFile(file, "utf8"));
} catch (e) { /* first run: no file yet */ }
const previous = new Map((existing.videos || []).map((v) => [v.videoId, v]));

// This is the site's existing HTTP-referrer-restricted public browser key.
// Do not introduce an unrestricted CI key or print the public key in logs.
const key = (await readFile(new URL('../config.js', import.meta.url), 'utf8')).match(/apiKey\s*:\s*["']([^"']+)["']/)?.[1];
if (!key) throw new Error("Public YouTube API configuration missing; keeping the existing file.");

const apiGet = async (path, params) => {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  url.search = new URLSearchParams({ ...params, key });
  let res;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { referer: 'https://zayroclips.github.io/' } }).catch(() => null);
    if (res && res.status < 500 && res.status !== 429) break;
    if (attempt < 2) await new Promise((r) => setTimeout(r, (attempt + 1) * 1000));
  }
  if (!res?.ok) throw new Error(`${path} ${res?.status || 'network'}`);
  return res.json();
};


let res;
for (let attempt = 0; attempt < 3; attempt++) {
  res = await fetch(feedUrl, { signal: AbortSignal.timeout(15000), headers: { "user-agent": "ZayroClipsFeedBot/1.0 (+https://zayroclips.github.io/)" } }).catch(() => null);
  if (res && res.status < 500 && res.status !== 429) break;
  if (attempt < 2) await new Promise((r) => setTimeout(r, (attempt + 1) * 1000));
}
let xml = "";
if (res?.ok) xml = await res.text();
const feedOk = !!res?.ok && xml.includes("<feed") && xml.includes("youtube.com");

/* YouTube sometimes answers the public feed with 503 to a given address. The
   uploads playlist from the Data API carries the same information, so fall back
   to it rather than freezing the site until the feed behaves again. */
async function freshFromApi() {
  const ch = await apiGet('channels', { part: 'contentDetails', id: channelId });
  const uploads = ch.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) throw new Error('the channel has no uploads playlist');
  const entries = [];
  let pageToken;
  do {
    const page = await apiGet('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId: uploads, ...(pageToken ? { pageToken } : {}) });
    for (const it of page.items || []) if (it.contentDetails?.videoId) entries.push({ id: it.contentDetails.videoId, publishedAt: it.contentDetails.videoPublishedAt || null });
    pageToken = page.nextPageToken;
  } while (pageToken && entries.length < 50);
  const details = new Map();
  const ids = entries.map((e) => e.id);
  for (let i = 0; i < ids.length; i += 50) {
    const page = await apiGet('videos', { part: 'snippet,status,contentDetails', id: ids.slice(i, i + 50).join(',') });
    for (const it of page.items || []) details.set(it.id, it);
  }
  return entries.map(({ id, publishedAt }) => {
    const item = details.get(id);
    if (!item || item.status?.privacyStatus !== 'public') return null;
    const old = previous.get(id) || {};
    return {
      videoId: id,
      title: item.snippet?.title || '',
      game: old.game || gameFor(`${item.snippet?.title || ''} ${item.snippet?.description || ''}`),
      publishedAt: item.snippet?.publishedAt || publishedAt,
      thumbnail: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
      type: old.type || "SHORTS",
      views: typeof old.views === "number" ? old.views : null,
      duration: item.contentDetails?.duration || old.duration
    };
  }).filter(Boolean);
}
let fresh = [];
if (feedOk) {
  fresh = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => {
  const tag = (name) => {
    const m = entry.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
    return m ? decode(m[1]) : "";
  };
  const videoId = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || "";
  const title = tag("title");
  const description = tag("media:description");
  const publishedAt = tag("published") || null;
  const old = previous.get(videoId) || {};
  return {
    videoId,
    title,
    game: old.game || gameFor(`${title} ${description}`),
    publishedAt,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    type: old.type || "SHORTS",
    views: typeof old.views === "number" ? old.views : null
  };
}).filter((v) => v.videoId);
} else {
  console.warn(`YouTube feed unavailable (${res?.status || 'network'}); reading the uploads playlist instead`);
  fresh = await freshFromApi();
}

if (!fresh.length) throw new Error("Neither the feed nor the uploads playlist returned videos; keeping the existing file.");

/* The public feed is served from a cache and GitHub's runners can get an older
   copy of it than a laptop sees: on 18/12 the 21:00 upload sat missing for
   twelve hours while every scheduled run exited green with "no change". The
   uploads playlist comes straight from the API and is never cached, so compare
   the two and take any upload newer than the newest one the feed knows. The feed
   still supplies the wording the game label is read from. */
/* What each source answered, printed on every run: when a run goes quiet the
   log itself has to say whether the feed was stale, the playlist was
   unreadable, or the channel really had nothing new. */
const sources = { rss: fresh.length, rssNewest: null, playlist: null, playlistNewest: null };
let playlistError = null;
const newestOf = (list) => list.reduce((t, v) => Math.max(t, Date.parse(v.publishedAt || 0) || 0), 0);
/* read from the feed alone, before anything can throw, so a failed playlist
   check still leaves the log saying how stale the feed was */
sources.rssNewest = newestOf(fresh) ? new Date(newestOf(fresh)).toISOString() : null;
try {
  const fromApi = await freshFromApi();
  const newest = newestOf;
  const feedNewest = newest(fresh);
  sources.playlist = fromApi.length;
  const apiNewest = newest(fromApi);
  sources.playlistNewest = apiNewest ? new Date(apiNewest).toISOString() : null;
  const known = new Set(fresh.map((v) => v.videoId));
  const extra = fromApi.filter((v) => v && v.videoId && !known.has(v.videoId) && (Date.parse(v.publishedAt || 0) || 0) > feedNewest);
  if (extra.length) {
    console.warn(`the public feed is behind: the uploads playlist has ${extra.length} newer upload(s) (${extra.map((v) => v.videoId).join(', ')})`);
    fresh = [...fresh, ...extra];
  }
} catch (e) {
  /* A yellow note here is exactly what let the site freeze on 18/12: the feed
     was cached, the playlist check failed, and the run still read green. The
     feed alone still writes a usable file, but the run must not claim success. */
  playlistError = e;
  console.warn(`uploads playlist unavailable (${e.message}); the public feed alone decided this run, so a cached feed can hide a new upload`);
}

const candidates = [...fresh];
for (const old of existing.videos || []) {
  if (!candidates.some((v) => v.videoId === old.videoId)) candidates.push(old);
}
let merged;
try {
  merged = await retainPublicUploads(candidates, channelId, async (ids) => {
    const url = new URL('https://www.googleapis.com/youtube/v3/videos');
    url.search = new URLSearchParams({ part: 'snippet,status,contentDetails', fields: 'kind,items(id,snippet(channelId,title,publishedAt),status(privacyStatus),contentDetails(duration))', id: ids.join(','), key });
    let response;
    for (let attempt = 0; attempt < 3; attempt++) {
      response = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { referer: 'https://zayroclips.github.io/' } }).catch(() => null);
      if (response && response.status < 500 && response.status !== 429) break;
      if (attempt < 2) await new Promise((r) => setTimeout(r, (attempt + 1) * 1000));
    }
    if (!response?.ok) throw new Error(`YouTube status check failed (${response?.status || 'network'}); keeping the existing file.`);
    const body = await response.json();
    if (body.kind !== 'youtube#videoListResponse') throw new Error('Unexpected YouTube status response; keeping the existing file.');
    // YouTube can omit the items field when the list is empty and fields is set.
    return body.items ?? [];
  });
} catch (e) {
  /* A quota-exhausted key (HTTP 403) must not freeze the feed. YouTube's uploads
     feed only lists public uploads, so keep the archive as it is and add what RSS
     just showed; the next successful check prunes anything that went private. */
  const freshIds = new Set(fresh.map((v) => v.videoId));
  /* keep the record we already published for known videos (its date format,
     views and duration), and take RSS as-is only for the new ones */
  merged = candidates.map((v) => previous.get(v.videoId) || v)
    .filter((v) => previous.has(v.videoId) || freshIds.has(v.videoId));
  console.warn(`public-status check failed (${e.message}); kept the archive and trusted RSS for ${merged.length} videos`);
}
merged.sort((a, b) => Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0));

/* Length decides the label. YouTube Shorts top out at three minutes, so
   anything longer is a regular video and must not be shown as a short. */
const durationSeconds = (iso) => {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(iso || ''));
  if (!m) return 0;
  return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + (+(m[4] || 0));
};
for (const v of merged) {
  const s = durationSeconds(v.duration);
  if (s) v.type = s > 180 ? 'LONG' : 'SHORTS';
}

/* ---------- thumbnail health ----------
   The hero shows the newest clip, so a broken or reused cover becomes the first
   thing a visitor sees. Check the file the page will actually ask for: the
   vertical poster of a Short, the widescreen still of a long video, and the
   other one as the fallback the page uses. A 404 answers with YouTube's 120x90
   grey placeholder, which is a valid image a few hundred bytes long, so a
   status code alone proves nothing: the size does. Written into the feed so
   the page (and the edge renderer) never has to ask. */
{
  const CHECKED = 12;
  const seenBytes = new Map();
  /* Returns the bytes only when they are a real picture: the placeholder that
     stands in for a missing size is under 2 KB. */
  const grab = async (url) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!r.ok) return null;
      const buf = Buffer.from(await r.arrayBuffer());
      return buf.length >= 5000 ? buf : null;
    } catch { return null; }
  };
  for (const v of merged.slice(0, CHECKED)) {
    const isShort = String(v.type || 'SHORTS') !== 'LONG';
    const poster = `https://i.ytimg.com/vi/${v.videoId}/oar2.jpg`;
    const wide = `https://i.ytimg.com/vi/${v.videoId}/maxresdefault.jpg`;
    let buf = isShort ? await grab(poster) : null;
    /* The page draws a Short in a 9:16 frame; without a vertical poster that
       frame crops the 16:9 still and cuts the words on it. Record whether the
       poster is there so the page can pick the frame the picture fits. */
    if (isShort) v.posterOk = !!buf; else delete v.posterOk;
    let note = isShort && !buf ? 'poster-unusable' : '';
    if (!buf) {
      buf = await grab(wide);
      if (!buf) note = note ? 'poster-and-wide-unusable' : 'missing';
    }
    if (!buf) { v.thumbOk = false; v.thumbNote = note; continue; }
    const digest = createHash('sha1').update(buf).digest('hex');
    if (seenBytes.has(digest)) { v.thumbOk = false; v.thumbNote = 'duplicate-of-' + seenBytes.get(digest); continue; }
    seenBytes.set(digest, v.videoId);
    v.thumbOk = true;
    delete v.thumbNote;
  }
  for (const v of merged.slice(CHECKED)) {
    if (typeof v.thumbOk !== 'boolean') continue;   // keep what we already know
  }
}

/* ---------- channel numbers, per-video views, playlist counts ----------
   The public site no longer calls the YouTube API from the browser: this run
   writes everything the pages show into data/videos.json and data/playlists.json.
   One hourly run costs a few quota units instead of three per visitor. */

/* The published playlist counts are read before the stats block: a playlist that
   was deleted from the channel answers 404, and its card must keep the numbers
   it last had instead of losing them. */
const playlistsFile = new URL("../data/playlists.json", import.meta.url);
let playlistsBefore = "";
try { playlistsBefore = await readFile(playlistsFile, "utf8"); } catch (e) { /* first run */ }
let playlistsBeforeMap = null;
try { playlistsBeforeMap = JSON.parse(playlistsBefore).playlists || {}; } catch (e) { /* first run */ }

let channelStats = existing.channel || null;
let statsUpdatedAt = existing.statsUpdatedAt || null;
let playlistCounts = null;
/* A failed refresh used to keep the old numbers and still exit green, so the
   site could sit on stale figures for hours with nothing to show for it. The
   feed is still written, then the run is marked failed at the end. */
let statsError = null;
/* A quiet hour must write nothing: the stamp only moves when a number does,
   so a run that finds the same figures leaves updatedAt and statsUpdatedAt alone. */
let numbersMoved = false;
try {
  const ch = await apiGet('channels', { part: 'statistics', id: channelId });
  const st = ch.items?.[0]?.statistics || {};
  const nextChannel = {
    subscribers: st.hiddenSubscriberCount ? null : Number(st.subscriberCount || 0),
    views: Number(st.viewCount || 0),
    videos: Number(st.videoCount || 0)
  };
  if (JSON.stringify(nextChannel) !== JSON.stringify(existing.channel || null)) numbersMoved = true;
  channelStats = nextChannel;
  const ids = merged.map((v) => v.videoId);
  const viewsById = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const page = await apiGet('videos', { part: 'statistics', id: ids.slice(i, i + 50).join(',') });
    for (const it of page.items || []) viewsById.set(it.id, Number(it.statistics?.viewCount || 0));
  }
  for (const v of merged) {
    if (!viewsById.has(v.videoId)) continue;
    const next = viewsById.get(v.videoId);
    if (next !== v.views) numbersMoved = true;
    v.views = next;
  }

  const cfgSrc = await readFile(new URL('../config.js', import.meta.url), 'utf8');
  const playlistIds = [...new Set([...cfgSrc.matchAll(/id:\s*"(PL[\w-]+)"/g)].map((m) => m[1]))];
  /* build the whole map first: a half-read list would drop playlist cards */
  const builtPlaylists = {};
  for (const playlistId of playlistIds) {
    try {
      const videoIds = new Set();
      let pageToken;
      do {
        const page = await apiGet('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId, ...(pageToken ? { pageToken } : {}) });
        (page.items || []).forEach((it) => { const vid = it.contentDetails?.videoId; if (vid) videoIds.add(vid); });
        pageToken = page.nextPageToken;
      } while (pageToken);
      const all = [...videoIds];
      let count = 0;
      let newest = null;
      for (let i = 0; i < all.length; i += 50) {
        const page = await apiGet('videos', { part: 'snippet,status', id: all.slice(i, i + 50).join(',') });
        for (const it of page.items || []) {
          if (it.status?.privacyStatus !== 'public' || it.snippet?.channelId !== channelId) continue;
          count++;
          if (!newest || Date.parse(it.snippet.publishedAt) > Date.parse(newest.snippet.publishedAt)) newest = it;
        }
      }
      const thumbs = (newest && newest.snippet.thumbnails) || {};
      builtPlaylists[playlistId] = { count, thumb: (thumbs.maxres || thumbs.high || thumbs.medium || thumbs.default || {}).url || '' };
    } catch (e) {
      /* One playlist that no longer exists must not cost the channel numbers
         and every view count in the same run. It keeps its last published card. */
      if (!/ 404$/.test(String(e.message))) throw e;
      const last = playlistsBeforeMap && playlistsBeforeMap[playlistId];
      if (last) builtPlaylists[playlistId] = last;
      console.warn(`playlist ${playlistId} is no longer on the channel (404); keeping its last published card`);
    }
  }
  playlistCounts = builtPlaylists;
  if (numbersMoved || !statsUpdatedAt) statsUpdatedAt = new Date().toISOString();
} catch (e) {
  statsError = e;
  console.warn(`stats refresh skipped (${e.message}); keeping the previous numbers`);
}
/* Only the counts decide whether the playlists file moves: its own stamp follows
   the numbers, not the clock, so an hour with the same counts writes nothing. */
const playlistsMoved = !!playlistCounts && JSON.stringify(playlistsBeforeMap) !== JSON.stringify(playlistCounts);

const now = new Date().toISOString();
const payload = {
  /* the stamp only moves when the numbers do, so a quiet hour writes nothing */
  updatedAt: existing.updatedAt || now,
  source: "youtube-rss+public-status",
  channelId,
  ...(channelStats ? { channel: channelStats } : {}),
  ...(statsUpdatedAt ? { statsUpdatedAt } : {}),
  videos: merged
};
const nextFile = JSON.stringify(payload, null, 1) + "\n";
const nextPlaylists = playlistsMoved ? JSON.stringify({ updatedAt: statsUpdatedAt || payload.updatedAt, playlists: playlistCounts }, null, 1) + "\n" : playlistsBefore;

if (nextFile === (await readFile(file, "utf8").catch(() => "")) && nextPlaylists === playlistsBefore) {
  console.log(`No change: ${merged.length} videos, numbers current.`);
  reportSources(merged.length);
  process.exit(process.exitCode || 0);
}

payload.updatedAt = now;
const writtenFile = JSON.stringify(payload, null, 1) + "\n";
await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(file, writtenFile);
if (playlistsMoved) {
  await writeFile(playlistsFile, nextPlaylists);
}

/* The office dashboard reads its channel numbers from this same-origin file,
   so the site and the office can never show different figures. */
const statsFile = new URL("../office/channel-stats.json", import.meta.url);
const statsPayload = {
  /* the office shows these numbers, so the stamp is when they were refreshed,
     not when this run happened */
  updatedAt: statsUpdatedAt || null,
  subscribers: channelStats ? channelStats.subscribers : null,
  views: channelStats ? channelStats.views : null,
  videos: merged.length
};
const nextStatsFile = JSON.stringify(statsPayload, null, 1) + "\n";
const statsBefore = await readFile(statsFile, "utf8").catch(() => "");
if (nextStatsFile !== statsBefore) await writeFile(statsFile, nextStatsFile);
/* Keep the page's offline fallback honest: if data/videos.json cannot load,
   the stats block shows these numbers with this stamp, so they must be the
   latest ones and not a week-old copy. */
if (channelStats) {
  const cfgFile = new URL("../config.js", import.meta.url);
  const cfgNow = await readFile(cfgFile, "utf8").catch(() => "");
  const nextFallback = `statsFallback: { subscribers: ${channelStats.subscribers === null ? "null" : channelStats.subscribers}, views: ${channelStats.views}, videos: ${merged.length}, asOf: "${statsUpdatedAt || now}" },`;
  const nextCfg = cfgNow.replace(/statsFallback: \{[^}]*\},/, nextFallback);
  if (nextCfg !== cfgNow) await writeFile(cfgFile, nextCfg);
}

/* Bake the library into the two clip pages, so the committed HTML keeps the
   last published library even if data/videos.json is missing from a deploy. */
try { execFileSync(process.execPath, ['scripts/prerender-cards.mjs'], { cwd: fileURLToPath(new URL('../', import.meta.url)), stdio: 'inherit' }); } catch { /* the feed itself is written already */ }

console.log(`Synced ${merged.length} videos (${fresh.length} in RSS, ${candidates.length - merged.length} no longer public), channel numbers ${channelStats ? "refreshed" : "kept"}, ${playlistCounts ? Object.keys(playlistCounts).length + " playlists" : "playlists kept"} for ${channelId}`);

// The hosted workflow commits the staged files. Its checkout is shallow and
// does not use the local publish hook, so stage the sitemap here as well.
if (process.env.GITHUB_ACTIONS === 'true') {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--unshallow', 'origin');
  git('add', '--', 'data/videos.json', 'data/playlists.json', 'office/channel-stats.json', 'index.html', 'videos.html');
  execFileSync(process.execPath, ['scripts/update-sitemap.mjs', '--staged'], { cwd, stdio: 'inherit' });
  git('add', '--', 'sitemap.xml');
}

/* The feed and the files above are written, so the site keeps working, but a
   refresh that failed must never look like a green run again. */
if (statsError) {
  console.error(`::error::YouTube stats refresh failed (${statsError.message}); the channel numbers were kept and are now stale.`);
  process.exitCode = 1;
}
reportSources(merged.length);

/* A green sync run means: both sources were read, and the channel holds no more
   public videos than the file does. "No change" while a source was unreadable is
   the failure that went unnoticed for twelve hours on 18/12. */
function reportSources(fileCount) {
  const channelCount = channelStats && typeof channelStats.videos === "number" ? channelStats.videos : null;
  const playlist = sources.playlist === null ? "unreadable" : `${sources.playlist} (newest ${sources.playlistNewest || "none"})`;
  const line = `sources: rss ${sources.rss} (newest ${sources.rssNewest || "none"}) | playlist ${playlist} | channel videoCount ${channelCount === null ? "unknown" : channelCount} | file ${fileCount}`;
  console.log(line);
  /* Also a run annotation: the job log needs repository admin to read, the
     annotations endpoint does not, so this line is visible from outside. */
  console.log(`::notice::${line}`);
  if (playlistError) {
    console.error(`::error::uploads playlist unavailable (${playlistError.message}); this run could not confirm the channel, so "no change" is not a success.`);
    process.exitCode = 1;
  }
  if (channelCount !== null && channelCount > fileCount) {
    console.error(`::error::the channel has ${channelCount} public videos but data/videos.json holds ${fileCount}; ${channelCount - fileCount} upload(s) are missing from the site.`);
    process.exitCode = 1;
  }
}
