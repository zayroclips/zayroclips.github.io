/* Keep data/videos.json in step with the channel.
   Reads YouTube's public uploads feed (no key, no quota, updated by YouTube),
   checks every new and archived ID against the public YouTube Data API,
   and keeps the fields the site already shows (views, type, big thumbnails).
   Run it on a schedule; it is safe to run as often as you like. */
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

let res;
for (let attempt = 0; attempt < 3; attempt++) {
  res = await fetch(feedUrl, { signal: AbortSignal.timeout(15000), headers: { "user-agent": "ZayroClipsFeedBot/1.0 (+https://zayroclips.github.io/)" } }).catch(() => null);
  if (res && res.status < 500 && res.status !== 429) break;
  if (attempt < 2) await new Promise((r) => setTimeout(r, (attempt + 1) * 1000));
}
if (!res) throw new Error("YouTube RSS was unreachable; keeping the existing file.");
const xml = await res.text();
if (!res.ok || !xml.includes("<feed") || !xml.includes("youtube.com")) {
  throw new Error(`YouTube feed was not valid (status ${res.status}); keeping the existing file.`);
}

const fresh = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => {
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

if (!fresh.length) throw new Error("The feed parsed but held no videos; keeping the existing file.");

const candidates = [...fresh];
for (const old of existing.videos || []) {
  if (!candidates.some((v) => v.videoId === old.videoId)) candidates.push(old);
}
// This is the site's existing HTTP-referrer-restricted public browser key.
// Do not introduce an unrestricted CI key or print the public key in logs.
const key = (await readFile(new URL('../config.js', import.meta.url), 'utf8')).match(/apiKey\s*:\s*["']([^"']+)["']/)?.[1];
if (!key) throw new Error("Public YouTube API configuration missing; keeping the existing file.");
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

const before = JSON.stringify(existing.videos || []);
const after = JSON.stringify(merged);
if (before === after && existing.updatedAt && existing.source === "youtube-rss+public-status") {
  console.log(`No change: ${merged.length} videos already current.`);
  process.exit(0);
}

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(file, JSON.stringify({
  updatedAt: new Date().toISOString(),
  source: "youtube-rss+public-status",
  channelId,
  videos: merged
}, null, 1) + "\n");
console.log(`Synced ${merged.length} videos (${fresh.length} in RSS, ${candidates.length - merged.length} no longer public) for ${channelId}`);

// The hosted workflow commits the staged files. Its checkout is shallow and
// does not use the local publish hook, so stage the sitemap here as well.
if (process.env.GITHUB_ACTIONS === 'true') {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--unshallow', 'origin');
  git('add', '--', 'data/videos.json');
  execFileSync(process.execPath, ['scripts/update-sitemap.mjs', '--staged'], { cwd, stdio: 'inherit' });
  git('add', '--', 'sitemap.xml');
}
